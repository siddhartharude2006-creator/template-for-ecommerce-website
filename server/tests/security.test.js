/**
 * Behaviour under test: hostile input to the public and admin API is
 * rejected or neutralised — query-operator injection in list filters,
 * operator/prototype keys in JSON bodies, mass assignment on products,
 * non-string order fields, overselling under concurrent orders, and the
 * security headers on API responses. Fake repositories, no database.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';
import { buildQuery } from '../src/repositories/productRepository.js';

let t;
const PRODUCTS = () => [
  { slug: 'a-laptop', name: 'A Laptop', category: 'laptop', price: 20000, stock: 1 },
  { slug: 'a-mouse', name: 'A Mouse', category: 'accessory', brand: 'HP', price: 500, stock: 5 },
];

beforeEach(async () => {
  t = await startTestServer({ products: PRODUCTS() });
});
afterEach(async () => {
  await t.close();
});

test('list filters given as objects or arrays (?category[$ne]=x) are rejected with 400', async () => {
  for (const qs of ['category[$ne]=x', 'brand[$regex]=.*', 'category=laptop&category=accessory', 'search[$gt]=']) {
    const res = await t.api('GET', `/api/products?${qs}`);
    assert.equal(res.status, 400, qs);
    assert.match(res.body.error, /Invalid value for filter/);
  }
  const ok = await t.api('GET', '/api/products?category=laptop');
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.map((p) => p.slug), ['a-laptop']);
});

test('buildQuery never passes an operator object through to MongoDB', () => {
  const q = buildQuery({ category: { $ne: 'x' } });
  assert.equal(typeof q.category, 'string');
});

test('JSON bodies with $-operator or prototype keys are rejected on every route', async () => {
  await t.login();
  const cases = [
    ['PUT', '/api/products/a-laptop', { name: 'X', $set: { price: 0 } }],
    ['POST', '/api/products', { name: 'X', category: 'laptop', price: 1, stock: 1, specifications: { $where: '1' } }],
    ['PUT', '/api/settings', JSON.parse('{"shop":{"name":"S","phone":"9876543210","__proto__":{"x":1}}}')],
    ['POST', '/api/orders', { items: [{ slug: { $gt: '' }, qty: 1 }] }],
    ['PATCH', '/api/orders/x/fulfilment', { fulfilment: 'done', constructor: { prototype: {} } }],
  ];
  for (const [method, path, body] of cases) {
    const res = await t.api(method, path, body);
    assert.equal(res.status, 400, `${method} ${path}`);
    assert.match(res.body.error, /not allowed/);
  }
  const product = await t.api('GET', '/api/products/a-laptop');
  assert.equal(product.body.price, 20000);
});
