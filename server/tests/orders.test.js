/**
 * Behaviour under test: the public checkout endpoint (server re-prices the
 * cart, checks stock and delivery PIN, takes stock out, ignores duplicate
 * submits) and the admin-only order history (list, filter, mark done/reopen).
 * Modules: src/routes/orders.js, src/app.js. Fake repositories, no database.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

let t;
const PRODUCTS = () => [
  { slug: 'a-laptop', name: 'A Laptop', category: 'laptop', price: 20000, stock: 3 },
  { slug: 'a-mouse', name: 'A Mouse', category: 'accessory', price: 500, stock: 1 },
  { slug: 'a-repair', name: 'A Repair', category: 'service', price: 800 },
];
const SETTINGS = { delivery: { enabled: true, pinCodes: ['411001'], charge: 99, freeDeliveryThreshold: 50000, highValueThreshold: 40000 } };
const ORDER = (over = {}) => ({
  customer: { name: 'Asha', phone: '+91 98765 43210', email: 'Asha@Example.com' },
  deliveryMethod: 'pickup',
  paymentMethod: 'contact-owner',
  items: [{ slug: 'a-laptop', qty: 1 }],
  idempotencyKey: 'key-1',
  ...over,
});

beforeEach(async () => {
  t = await startTestServer({ products: PRODUCTS(), settings: SETTINGS });
});
afterEach(async () => {
  await t.close();
});

test('anyone can place an order; the server sets prices, ignoring what the browser sends', async () => {
  const res = await t.api('POST', '/api/orders', ORDER({ items: [{ slug: 'a-laptop', qty: 2, price: 1 }], total: 1 }));
  assert.equal(res.status, 201);
  assert.match(res.body.id, /^ORD-\d{8}-[0-9A-F]{6}$/);
  assert.equal(res.body.subtotal, 40000);
  assert.equal(res.body.total, 40000);
  assert.equal(res.body.fulfilment, 'open');
  assert.equal(res.body.customer.email, 'asha@example.com');
  assert.equal(res.body.highValueConfirmation, true);
});

test('placing an order takes the units out of stock, and a sold-out item is refused', async () => {
  await t.api('POST', '/api/orders', ORDER({ items: [{ slug: 'a-mouse', qty: 1 }] }));
  const product = await t.api('GET', '/api/products/a-mouse');
  assert.equal(product.body.stock, 0);
  const again = await t.api('POST', '/api/orders', ORDER({ items: [{ slug: 'a-mouse', qty: 1 }], idempotencyKey: 'key-2' }));
  assert.equal(again.status, 409);
  assert.match(again.body.error, /out of stock/);
});

test('services have no stock limit', async () => {
  const res = await t.api('POST', '/api/orders', ORDER({ items: [{ slug: 'a-repair', qty: 5 }] }));
  assert.equal(res.status, 201);
});

test('sending the same idempotency key twice returns the first order, not a second one', async () => {
  const first = await t.api('POST', '/api/orders', ORDER());
  const second = await t.api('POST', '/api/orders', ORDER());
  assert.equal(second.status, 200);
  assert.equal(second.body.id, first.body.id);
  await t.login();
  const list = await t.api('GET', '/api/orders');
  assert.equal(list.body.length, 1);
  assert.equal((await t.api('GET', '/api/products/a-laptop')).body.stock, 2, 'stock taken only once');
});

test('delivery needs a PIN on the admin list, and adds the delivery charge below the free threshold', async () => {
  const ok = await t.api('POST', '/api/orders', ORDER({
    deliveryMethod: 'delivery',
    address: { pinCode: '411001', city: 'Pune', street: '1 Main Rd' },
  }));
  assert.equal(ok.status, 201);
  assert.equal(ok.body.deliveryCharge, 99);
  assert.equal(ok.body.total, 20099);
  const bad = await t.api('POST', '/api/orders', ORDER({
    deliveryMethod: 'delivery',
    address: { pinCode: '999999', city: 'Elsewhere', street: 'x' },
    idempotencyKey: 'key-3',
  }));
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /do not deliver/);
});

test('bad input is rejected with a readable message', async () => {
  for (const [bad, pattern] of [
    [ORDER({ customer: { name: '', phone: '1', email: 'x' } }), /name/i],
    [ORDER({ items: [] }), /empty/i],
    [ORDER({ items: [{ slug: 'a-laptop', qty: 99 }] }), /quantity/i],
    [ORDER({ items: [{ slug: 'ghost', qty: 1 }] }), /no longer available/],
    [ORDER({ deliveryMethod: 'teleport' }), /pickup or delivery/i],
  ]) {
    const res = await t.api('POST', '/api/orders', bad);
    assert.equal(res.status, 400, JSON.stringify(res.body));
    assert.match(res.body.error, pattern);
  }
});

test('order history and status changes need the admin login', async () => {
  const placed = await t.api('POST', '/api/orders', ORDER());
  assert.equal((await t.api('GET', '/api/orders')).status, 401);
  assert.equal((await t.api('PATCH', `/api/orders/${placed.body.id}/fulfilment`, { fulfilment: 'done' })).status, 401);
});

test('admin sees orders newest first, can filter, mark done, and reopen', async () => {
  const a = await t.api('POST', '/api/orders', ORDER({ idempotencyKey: 'a' }));
  const b = await t.api('POST', '/api/orders', ORDER({ idempotencyKey: 'b' }));
  await t.login();
  const all = await t.api('GET', '/api/orders');
  assert.deepEqual(all.body.map((o) => o.id), [b.body.id, a.body.id]);

  const done = await t.api('PATCH', `/api/orders/${a.body.id}/fulfilment`, { fulfilment: 'done' });
  assert.equal(done.status, 200);
  assert.equal(done.body.fulfilment, 'done');
  assert.ok(done.body.completedAt);

  assert.deepEqual((await t.api('GET', '/api/orders?fulfilment=open')).body.map((o) => o.id), [b.body.id]);
  assert.deepEqual((await t.api('GET', '/api/orders?fulfilment=done')).body.map((o) => o.id), [a.body.id]);

  const reopened = await t.api('PATCH', `/api/orders/${a.body.id}/fulfilment`, { fulfilment: 'open' });
  assert.equal(reopened.body.completedAt, null);
  assert.equal((await t.api('PATCH', '/api/orders/nope/fulfilment', { fulfilment: 'done' })).status, 404);
  assert.equal((await t.api('PATCH', `/api/orders/${a.body.id}/fulfilment`, { fulfilment: 'banana' })).status, 400);
});
