/**
 * The database query for a search picks the same products as the website's own
 * rule. No database here: the few operators buildQuery uses are applied to the
 * sample products in memory.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildQuery } from '../src/repositories/productRepository.js';
import { matchesSearch, parseQuery } from '../src/search.js';

const dir = new URL('../../product-data/', import.meta.url);
const catalog = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')));

const valueAt = (doc, path) => path.split('.').reduce((value, key) => value?.[key], doc);
function matches(doc, query) {
  return Object.entries(query).every(([key, wanted]) => {
    if (key === '$and') return wanted.every((q) => matches(doc, q));
    if (key === '$or') return wanted.some((q) => matches(doc, q));
    const values = [valueAt(doc, key)].flat();
    if (wanted instanceof RegExp) return values.some((v) => typeof v === 'string' && wanted.test(v));
    if (typeof wanted === 'object') {
      return Object.entries(wanted).every(([op, n]) => (op === '$gte' ? values[0] >= n : op === '$lte' ? values[0] <= n : assert.fail(op)));
    }
    return values.includes(wanted);
  });
}

test('the database query finds what the website finds', () => {
  for (const search of ['dell i5', 'hp laptop', '16 gb', '512gb ssd', 'laptop under 30k', 'above 40000', 'windows 11', 'lenovo i9']) {
    const inDatabase = catalog.filter((p) => matches(p, buildQuery({ search }))).map((p) => p.slug);
    const onSite = catalog.filter((p) => matchesSearch(p, parseQuery(search))).map((p) => p.slug);
    assert.deepEqual(inDatabase, onSite, search);
  }
});

test('a price in the search never widens a price filter', () => {
  assert.deepEqual(buildQuery({ search: 'under 50000', maxPrice: '30000' }).price, { $lte: 30000 });
});
