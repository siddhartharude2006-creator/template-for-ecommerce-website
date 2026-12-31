/**
 * Behaviour under test: the storefront follows the phone's light/dark setting
 * with a remembered override, paints the right theme first time, and its
 * colour pairs stay readable in both themes. The admin panel stays light.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { globSync } from 'glob';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

/* ---------- Contrast of the token pairs ---------- */

const declarations = (block) =>
  Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const lightTokens = () => declarations(/\n:root \{([\s\S]*?)\n\}/.exec(read('assets/css/global.css'))[1]);
const darkTokens = () => ({
  ...lightTokens(),
  ...declarations(/:root\[data-theme='dark'\] \{([\s\S]*?)\n {2}\}/.exec(read('components/theme/theme.css'))[1]),
});

function hex(tokens, name) {
  let value = name.startsWith('#') ? name : tokens[`--color-${name}`];
  for (let ref; (ref = /^var\((--[\w-]+)\)$/.exec(value || '')); ) value = tokens[ref[1]];
  assert.match(value || '', /^#[0-9a-f]{6}$/i, `${name} is not a colour`);
  return value;
}

function ratio(tokens, a, b) {
  const [hi, lo] = [a, b]
    .map((name) => {
      const n = parseInt(hex(tokens, name).slice(1), 16);
      const lin = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
    })
    .sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const HUES = ['coral', 'aqua', 'marigold', 'pink'];
const PAGE = ['bg', 'surface'];
const TINTS = HUES.map((h) => `${h}-soft`);

/** [foreground, backgrounds, needed] — the pairs the stylesheets put together. */
const TEXT = [
  ...['ink', 'neutral-600', 'neutral-700', 'danger-ink', 'accent-ink'].map((f) => [f, [...PAGE, ...TINTS], 4.5]),
  ...['accent-ink-hover', 'success-ink', 'warning-ink', 'error-ink', 'wa-ink', 'neutral-500'].map((f) => [f, PAGE, 4.5]),
  ...HUES.map((h) => [`${h}-ink`, [...PAGE, `${h}-soft`], 4.5]),
  ['primary', HUES, 4.5], // glyphs and words on the bright keys
  ['white', HUES.map((h) => `${h}-deep`), 4.5],
  ['white', ['fill', 'fill-hover', 'accent', 'accent-hover', 'success', 'warning', 'error', 'info', 'grade-excellent', 'grade-good'], 4.5],
  ['primary', ['grade-fair'], 4.5],
  ['ink', ['neutral-50', 'neutral-100'], 4.5],
  ['warn-text', ['warn-bg'], 4.5],
  ['alert-text', ['alert-bg'], 4.5],
  ['ok-text', ['ok-bg'], 4.5],
  ['wa-text', ['wa-bg'], 4.5],
];

/** Outlines of controls and the focus ring. */
const EDGES = [
  ['ink', [...PAGE, ...TINTS], 3],
  ['accent-ink', [...PAGE, ...TINTS], 3],
  ['neutral-500', PAGE, 3], // theme switch in the phone menu
  ['#94A3B8', ['primary'], 3], // theme switch in the footer
  ['#FFC533', ['primary'], 3], // its focus ring there
];

function failures(tokens, pairs) {
  return pairs.flatMap(([fg, grounds, need]) =>
    grounds.filter((bg) => ratio(tokens, fg, bg) < need).map((bg) => `${fg} on ${bg}: ${ratio(tokens, fg, bg).toFixed(2)}`)
  );
}

for (const [theme, tokens] of [['light', lightTokens], ['dark', darkTokens]]) {
  test(`${theme} theme: text is at least 4.5:1 and control edges 3:1, for every hue`, () => {
    assert.deepEqual(failures(tokens(), [...TEXT, ...EDGES]), []);
  });
}

test('dark theme: form field edges are at least 3:1', () => {
  // The light field edge is the long-standing pale grey and is not checked here.
  assert.deepEqual(failures(darkTokens(), [['control-edge', PAGE, 3]]), []);
});

test('the header search placeholder is readable on the field', () => {
  assert.match(read('components/header/header.css'), /\.c-header__search-input::placeholder \{ color: var\(--color-neutral-500\)/);
});

test('storefront surfaces take their colour from the theme, not a fixed white', () => {
  for (const file of ['surface', 'product-card', 'keycap', 'cart-drawer', 'button'].map((n) => `components/${n}/${n}.css`)) {
    assert.doesNotMatch(read(file), /background(-color)?:\s*(#fff\b|#ffffff\b|var\(--color-(white|secondary)\))/i, file);
  }
});

test('dark colours apply to the screen only, so receipts print light', () => {
  const css = read('components/theme/theme.css');
  assert.ok(css.indexOf('@media screen {') > -1 && css.indexOf('@media screen {') < css.indexOf(":root[data-theme='dark']"));
});

/* ---------- Wiring ---------- */

test('every storefront page runs the theme script in <head> before any stylesheet; admin pages do not', () => {
  for (const page of globSync('pages/*.html', { cwd: root })) {
    const head = read(page).split('</head>')[0];
    const at = head.indexOf('<script src="/theme.js"></script>');
    assert.ok(at > -1, `${page} lacks the theme script`);
    const css = head.search(/<link rel="stylesheet"|<style/);
    assert.ok(css === -1 || at < css, `${page}: theme script comes first`);
  }
  for (const page of globSync('pages/admin/*.html', { cwd: root })) assert.doesNotMatch(read(page), /theme\.js/, page);
  assert.match(read('main.js'), /components\/theme\/theme\.css/);
});

test('the header menu and footer offer the three choices', () => {
  for (const part of ['header', 'footer']) {
    const html = read(`components/${part}/${part}.html`);
    assert.match(html, /<legend[^>]*>Colour theme<\/legend>/, part);
    for (const value of ['system', 'light', 'dark']) assert.match(html, new RegExp(`type="radio" name="theme-\\w+" value="${value}" data-theme-choice`), part);
  }
  assert.match(read('services/components.js'), /shopTheme\?\.sync\(\)/);
});

/* ---------- public/theme.js, run as the browser would ---------- */

function browser({ phoneDark = false, saved = null, blocked = false, readOnly = false } = {}) {
  const on = {};
  const listen = (where) => (type, fn) => { on[`${where}:${type}`] = fn; };
  const store = new Map(saved ? [['laptop-shop-theme', saved]] : []);
  const metas = {};
  const attrs = {};
  const inputs = ['system', 'light', 'dark'].map((value) => ({ value, checked: false, matches: () => true }));
  const media = { matches: phoneDark, addEventListener: listen('media') };
  const refuse = () => { throw new Error('SecurityError'); };
  const context = {
    window: { matchMedia: () => media, addEventListener: listen('window') },
    localStorage: {
      getItem: blocked ? refuse : (k) => store.get(k) ?? null,
      setItem: blocked || readOnly ? refuse : (k, v) => store.set(k, v),
      removeItem: blocked || readOnly ? refuse : (k) => store.delete(k),
    },
    document: {
      documentElement: { setAttribute: (k, v) => { attrs[k] = v; } },
      head: { appendChild: (el) => { metas[el.name] = el; } },
      createElement: () => ({}),
      querySelector: (s) => metas[/name="([\w-]+)"/.exec(s)[1]] || null,
      querySelectorAll: () => inputs,
      addEventListener: listen('document'),
    },
  };
  vm.runInNewContext(read('public/theme.js'), context);
  return {
    theme: () => attrs['data-theme'],
    ticked: () => inputs.filter((i) => i.checked).map((i) => i.value).join(),
    meta: (name) => metas[name]?.content,
    store,
    media,
    choose: (value) => on['document:change']({ target: inputs.find((i) => i.value === value) }),
    phone: (dark) => { media.matches = dark; on['media:change'](); },
    otherTab: (value) => {
      if (value) store.set('laptop-shop-theme', value); else store.delete('laptop-shop-theme');
      on['window:storage']({ key: 'laptop-shop-theme' });
    },
    back: () => on['window:pageshow']({ persisted: true }),
  };
}

test('with nothing saved the page follows the phone, also while it is open', () => {
  const page = browser({ phoneDark: true });
  assert.equal(page.theme(), 'dark');
  assert.equal(page.ticked(), 'system');
  assert.equal(page.meta('color-scheme'), 'dark');
  assert.equal(page.meta('theme-color'), '#131C31');
  page.phone(false);
  assert.equal(page.theme(), 'light');
  assert.equal(page.meta('theme-color'), '#FFFFFF');
});

test('a choice beats the phone, is remembered, and Phone setting forgets it', () => {
  assert.equal(browser({ phoneDark: true, saved: 'light' }).theme(), 'light');
  const page = browser();
  page.choose('dark');
  assert.equal(page.theme(), 'dark');
  assert.equal(page.store.get('laptop-shop-theme'), 'dark');
  page.phone(false);
  assert.equal(page.theme(), 'dark');
  page.choose('system');
  assert.equal(page.theme(), 'light');
  assert.equal(page.store.has('laptop-shop-theme'), false);
});

test('a change in another tab, or met on coming Back, is applied', () => {
  const page = browser();
  page.otherTab('dark');
  assert.deepEqual([page.theme(), page.ticked()], ['dark', 'dark']);
  page.otherTab(null);
  assert.equal(page.theme(), 'light');
  page.store.set('laptop-shop-theme', 'dark');
  page.back();
  assert.equal(page.theme(), 'dark');
});

test('blocked or full storage does not crash, and the choice holds on the page', () => {
  for (const options of [{ blocked: true }, { readOnly: true }]) {
    const page = browser(options);
    assert.equal(page.theme(), 'light');
    page.choose('dark');
    page.back();
    assert.deepEqual([page.theme(), page.ticked()], ['dark', 'dark'], JSON.stringify(options));
  }
});
