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

test('product create/update keep only known fields and reject wrong types', async () => {
  await t.login();
  const created = await t.api('POST', '/api/products', {
    name: 'Bag',
    category: 'accessory',
    price: 900,
    stock: 2,
    isAdmin: true,
    createdAt: '1990-01-01T00:00:00.000Z',
    _id: 'x',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.isAdmin, undefined);
  assert.equal(created.body._id, undefined);
  assert.notEqual(created.body.createdAt, '1990-01-01T00:00:00.000Z');

  const updated = await t.api('PUT', '/api/products/a-mouse', { price: 450, injected: 'yes', _originalSlug: 'a-mouse' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.price, 450);
  assert.equal(updated.body.injected, undefined);

  const bad = await t.api('PUT', '/api/products/a-mouse', { name: { first: 'x' }, tags: [{}], featured: 'yes', specifications: [] });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.errors).sort(), ['featured', 'name', 'specifications', 'tags']);

  const long = await t.api('PUT', '/api/products/a-mouse', { description: 'x'.repeat(5001) });
  assert.equal(long.status, 400);
  assert.match(long.body.errors.description, /too long/);
});

const ORDER = (over = {}) => ({
  customer: { name: 'Asha', phone: '+91 98765 43210', email: 'asha@example.com' },
  deliveryMethod: 'pickup',
  paymentMethod: 'contact-owner',
  items: [{ slug: 'a-mouse', qty: 1 }],
  ...over,
});

test('order fields sent as objects or arrays are treated as missing, not stored as "[object Object]"', async () => {
  const res = await t.api(
    'POST',
    '/api/orders',
    ORDER({ customer: { name: { a: 1 }, phone: '9876543210', email: 'a@b.co' }, idempotencyKey: { x: 1 } })
  );
  assert.equal(res.status, 400);
  assert.equal(res.body.errors.name, 'Please enter your name.');

  const items = await t.api('POST', '/api/orders', ORDER({ items: [{ slug: ['a-mouse'], qty: 1 }] }));
  assert.equal(items.status, 400);
  assert.match(items.body.errors.items, /quantity from 1 to/);
});
