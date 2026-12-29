/**
 * Regression guards for things customers saw go wrong in the design. The
 * effects themselves are checked in a browser; these keep the causes away.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

test('the cart names no fixed delivery price: it comes from the shop settings', () => {
  assert.match(read('components/cart-drawer/cart-drawer.html'), /<span data-delivery-charge><\/span>/);
  assert.match(read('components/cart-drawer/cart-drawer.js'), /chargeEl\.textContent = .*config\.delivery\.enabled/);
});

test('product pages contain no sample product that shows when loading fails', () => {
  for (const page of ['laptop-detail', 'accessory-detail']) {
    const html = read(`pages/${page}.html`);
    assert.doesNotMatch(html, /15s-eq2144au|Ryzen|15.inch|backpack|data-add-to-cart/i, page);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${page} repeats an id`);
    for (const id of ['detail-header', 'detail-buy', 'specs-table']) assert.ok(ids.includes(id), `${page} needs #${id}`);
    assert.ok(html.indexOf('id="detail-buy"') < html.indexOf('id="specs-table"'), `${page}: buy buttons come before the specs`);
  }
});

test('the review section shows only when there are reviews; the buy bar only while the buttons are away', () => {
  const src = read('services/catalog.js');
  assert.match(src, /if \(!reviews\.length\) return;[\s\S]{0,120}section\.hidden = false/);
  assert.match(src, /bar\.hidden = entry\.isIntersecting/);
});

test('the button ripple stops clipping the button when it ends', () => {
  assert.match(read('services/motion.js'), /classList\.remove\('fx-has-ripple'\)/);
});

test('the header stays on one row, without a public Admin button in the bar', () => {
  assert.match(read('components/header/header.css'), /\.c-header__main-content \{[^}]*flex-wrap: nowrap/);
  assert.doesNotMatch(read('components/header/header.html'), /c-header__admin-link/);
  assert.match(read('components/footer/footer.html'), /\/admin\/index\.html/, 'the owner still finds the login');
});

test('drawings shown for missing photos are the ones in the brand kit', () => {
  for (const name of ['laptop', 'accessory']) {
    assert.equal(read(`assets/images/placeholder-${name}.svg`), read(`brand-kit/placeholders/placeholder-${name}.svg`));
  }
});
