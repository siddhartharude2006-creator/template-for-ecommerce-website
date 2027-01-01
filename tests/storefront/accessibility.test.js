/**
 * Behaviour under test: keyboard, screen-reader and contrast-theme users can
 * use the storefront. Focus is kept, names say which product, moving things can
 * be stopped.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

/** A stand-in element: records listeners, attributes and focus. */
function element(props = {}) {
  const listeners = {};
  const attrs = {};
  const classes = new Set();
  return {
    dataset: {},
    style: { setProperty() {} },
    hidden: false,
    textContent: '',
    listeners,
    attrs,
    focused: 0,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, on = !classes.has(c)) => (on ? classes.add(c) : classes.delete(c)),
    },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    setAttribute: (k, v) => { attrs[k] = v; },
    getAttribute: (k) => attrs[k],
    hasAttribute: (k) => k in attrs,
    focus() { this.focused += 1; },
    querySelector: () => null,
    querySelectorAll: () => [],
    ...props,
  };
}

test('the mobile menu is a modal dialog that closes when the screen gets wide', async () => {
  const media = element();
  const toggle = element();
  const close = element();
  const menu = element({
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; this.listeners.close(); },
    querySelector: () => close,
  });
  const logo = element();
  const header = element({
    querySelector: (s) =>
      ({ '.c-header__logo': logo, '[data-component="mobile-menu-toggle"]': toggle, '.c-header__mobile-menu': menu, '[data-component="mobile-menu-close"]': close })[s] || null,
  });
  const body = { style: {}, appendChild() {} };
  globalThis.window = { matchMedia: () => media, addEventListener() {}, location: { pathname: '/' } };
  globalThis.localStorage = { getItem: () => null };
  globalThis.NodeFilter = { SHOW_TEXT: 4 };
  globalThis.document = {
    readyState: 'loading',
    body,
    addEventListener() {},
    createElement: () => element(),
    createTreeWalker: () => ({ nextNode: () => false }),
  };
  const { initHeader } = await import('../../components/header/header.js');
  initHeader({ querySelector: () => header });

  toggle.listeners.click();
  assert.equal(menu.open, true, 'showModal makes the page behind it inert');
  assert.equal(body.style.overflow, 'hidden');
  media.listeners.change({ matches: true });
  assert.equal(menu.open, false);
  assert.equal(body.style.overflow, '', 'the page scrolls again after rotating');
  assert.equal(toggle.attrs['aria-expanded'], 'false');
  assert.equal(logo.focused, 1, 'focus lands on something still visible');

  const markup = read('components/header/header.html');
  assert.match(markup, /<dialog id="mobile-menu"/);
  assert.doesNotMatch(markup, /role="(menubar|menuitem|none)"/);
});

test('the slides and ticker can be paused for the visit, and picking a slide stops autoplay', async () => {
  const timers = new Set();
  let next = 0;
  const store = new Map();
  const pause = element({ hidden: true });
  const slides = [element(), element()];
  const dots = [element(), element()];
  const html = element();
  const root = element({
    querySelector: (s) => (s === '[data-iso-pause]' ? pause : null),
    querySelectorAll: (s) => ({ '[data-iso-slide]': slides, '[data-iso-dot]': dots })[s] || [],
    contains: () => false,
  });
  globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  globalThis.window = {
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    setInterval: () => { timers.add(++next); return next; },
    clearInterval: (id) => timers.delete(id),
  };
  globalThis.document = { hidden: false, documentElement: html, addEventListener() {}, querySelectorAll: () => [] };
  globalThis.IntersectionObserver = class { observe() {} };
  globalThis.requestAnimationFrame = () => 1;
  const { initIsoHero } = await import('../../components/iso-hero/iso-hero.js');
  initIsoHero(root);
  assert.equal(pause.hidden, false);

  root.listeners.mouseleave();
  assert.equal(timers.size, 1, 'autoplay runs');
  pause.listeners.click();
  assert.equal(timers.size, 0);
  assert.equal(pause.textContent, 'Play');
  assert.ok(html.classList.contains('is-motion-paused'));
  assert.deepEqual([...store.values()], ['1']);
  root.listeners.mouseleave();
  assert.equal(timers.size, 0, 'stays paused');

  pause.listeners.click();
  assert.equal(timers.size, 1);
  dots[1].listeners.click();
  root.listeners.mouseleave();
  assert.equal(timers.size, 0, 'a chosen slide stays');

  assert.match(read('components/iso-hero/iso-hero.css'), /\.is-motion-paused \.c-ticker__track[\s\S]{0,80}animation-play-state: paused/);
  const home = read('pages/index.html');
  assert.equal(home.match(/<h1\b/g).length, 1);
  assert.match(home, /<h1 class="visually-hidden">/, 'the h1 is not inside a slide that gets hidden');
  assert.match(home, /class="c-iso-hero__pause" data-iso-pause/);
});

test('cart rows say which product, keep the focus, and announce the new total', () => {
  const src = read('components/cart-drawer/cart-drawer.js');
  for (const label of ['Decrease quantity of', 'Quantity of', 'Increase quantity of']) assert.match(src, new RegExp(`aria-label="${label} \\$\\{name\\}"`));
  assert.match(src, /li\.setAttribute\('role', 'listitem'\)/);
  assert.match(src, /const focused = focusedControl\(\)[\s\S]*restoreFocus\(focused\);\s*\}/);
  assert.match(src, /items in cart|'items'\} in cart/);
  assert.match(read('components/cart-drawer/cart-drawer.html'), /role="status" data-cart-status/);
});

test('both PIN messages are live regions that are never hidden', () => {
  assert.match(read('pages/checkout.html'), /id="co-pin-status"[^>]*role="status"><\/p>/);
  assert.doesNotMatch(read('pages/checkout.html'), /pinStatus\.hidden/);
  assert.match(read('components/cart-drawer/cart-drawer.html'), /data-pin-message role="status"><\/p>/);
  assert.doesNotMatch(read('components/cart-drawer/cart-drawer.js'), /pinMessageEl\.hidden/);
});

test('a product card has one link in the tab order for the photo and name, and named buttons', () => {
  const src = read('services/catalog.js');
  assert.match(src, /c-product-card__image-link" tabindex="-1" aria-hidden="true"/);
  assert.match(src, /aria-label="\$\{isWishlisted \? 'Saved' : 'Save'\} \$\{escapeHtml\(product\.name\)\}" aria-pressed="\$\{isWishlisted\}"/);
  assert.match(src, /'Add to Cart'\}: \$\{escapeHtml\(product\.name\)\}"/);
  assert.match(src, /aria-label="WhatsApp about \$\{escapeHtml\(product\.name\)\}"/);
  const css = read('components/product-card/product-card.css');
  assert.match(css, /\.c-product-card__title-link::after \{[^}]*inset: 0/);
  assert.match(css, /\.c-product-card__title-link:focus-visible::after \{ outline:/);
  assert.match(css, /\.c-product-card__actions \{ position: relative; z-index: 1; \}/);
  assert.doesNotMatch(css, /\.c-product-card:hover \.c-product-card__content/, 'a 3D context would shrink the cover');
});

test('accessory results are announced, and focus is not lost when a control goes away', () => {
  const src = read('services/catalog.js');
  assert.match(src, /id="accessory-count-status" class="visually-hidden" role="status"/);
  assert.match(src, /const resetFilters = [\s\S]{0,400}heading\?\.focus\(\)/);
  assert.match(read('pages/wishlist.html'), /restoreFocus\(\);/);
  // Remove hides itself and goes to Undo; Undo hides itself and goes to the heading.
  assert.match(read('pages/account.html'), /undoBtn\.focus\(\);[\s\S]*querySelector\('h1'\)\.focus\(\)/);
});

test('focus is not left under the WhatsApp button, off screen or clipped', () => {
  assert.match(read('components/whatsapp-fab/whatsapp-fab.css'), /:root:has\(\.c-whatsapp-fab\) \{ scroll-padding-bottom/);
  assert.match(read('assets/css/global.css'), /\.skip-link \{\s*position: fixed/);
  assert.match(read('components/cart-drawer/cart-drawer.css'), /\.c-cart-drawer__item-qty :focus-visible \{[^}]*outline-offset: -3px/);
});

test('contrast themes still show focus, button edges and what is selected', () => {
  for (const file of ['assets/css/global.css', 'components/cart-drawer/cart-drawer.css', 'components/admin/admin-layout.css']) {
    assert.doesNotMatch(read(file), /outline: none;[^}]*box-shadow/, `${file} has a shadow-only focus`);
  }
  const forced = read('assets/css/global.css').match(/@media \(forced-colors: active\) \{[\s\S]*?\n\}/)[0];
  for (const part of ['.btn,', '.c-cart-drawer__qty-btn', "[aria-current='page']", "[aria-selected='true']", "[aria-pressed='true']", '.c-whatsapp-fab__icon']) {
    assert.ok(forced.includes(part), part);
  }
});

test('the skip link never prints, and the saved button is named as it reads', () => {
  const css = read('assets/css/global.css');
  assert.match(css, /@media print \{\s*\.no-print, \.skip-link \{ display: none/);
  assert.match(read('main.js'), /label\.replace\(\/\^Saved\? \/, added \? 'Saved ' : 'Save '\)/);
  assert.match(read('components/iso-hero/iso-hero.css'), /\.c-iso-hero__dot, \.c-iso-hero__pause \{ scroll-margin-bottom: -6rem/);
});
