/**
 * Behaviour under test: warranty and discount wording follows the laptops in
 * stock and never promises more than they give, and the fixed text of the
 * pages names no number of its own.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import { claimTexts, discountPercent, stockClaims } from '../../services/claims.js';

const laptop = (warrantyMonths, stock = 1, more = {}) => ({ price: 100, stock, warrantyMonths, ...more });
const texts = (...laptops) => claimTexts(stockClaims(laptops));

test('every laptop has the same warranty: the number is said plainly', () => {
  const t = texts(laptop(6), laptop(6));
  assert.equal(t.warranty, 'a 6-month shop warranty on every laptop');
  assert.equal(t['warranty-title'], '6-Month Warranty');
  assert.equal(t['warranty-label'], null, 'keeps "Shop warranty"');
});

test('different warranties, or one laptop without any: "up to"', () => {
  for (const other of [3, 0, undefined]) {
    const t = texts(laptop(6), laptop(other));
    assert.equal(t.warranty, 'a shop warranty of up to 6 months, shown on each laptop');
    assert.equal(t['warranty-title'], 'Up to 6 Months Warranty');
    assert.equal(t['warranty-label'], 'Longest shop warranty');
  }
});

test('sold-out laptops do not count', () => {
  const t = texts(laptop(3), laptop(12, 0, { originalPrice: 1000 }));
  assert.equal(t['warranty-title'], '3-Month Warranty');
  assert.equal(t.discount, null);
});

test('nothing in stock, or no warranty at all: the neutral text of the page stays', () => {
  for (const t of [texts(), texts(laptop(0))]) assert.ok(Object.values(t).every((v) => v === null));
});

test('the discount is the largest one a customer can buy now', () => {
  assert.equal(texts(laptop(6, 1, { originalPrice: 200 }), laptop(6, 1, { originalPrice: 125 })).discount, 'up to 50% off original prices');
  assert.equal(discountPercent({ price: 100, originalPrice: 90 }), 0);
  assert.equal(discountPercent({ price: 0, originalPrice: 90 }), 0, 'price on request is not 100% off');
  assert.equal(discountPercent({ price: 100 }), 0);
});

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

test('no page or marketing text states a fixed warranty or discount', () => {
  // The warranty policy is binding text that only the owner changes.
  const files = globSync(['pages/*.html', 'content/*.md', 'services/*.js'], { ignore: 'pages/policy-warranty.html' });
  assert.ok(files.length > 20);
  for (const file of files) {
    assert.doesNotMatch(read(file), /\b\d+[- ]months?\b[^<\n]{0,20}warranty|\d+% off/i, file);
  }
});

test('every data-claim in the pages has a text', () => {
  const known = Object.keys(claimTexts({ months: 6, same: true, discount: 5 }));
  const used = globSync('pages/*.html').flatMap((f) => [...read(f).matchAll(/data-claim="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(used.length >= 8);
  for (const key of used) assert.ok(known.includes(key), key);
});
