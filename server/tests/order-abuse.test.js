/**
 * Behaviour under test: a visitor cannot empty the shop's stock with fake
 * orders (limits per visitor and phone, quantity limit across repeated
 * lines), and cannot label an order as already paid.
 * Module: src/routes/orders.js.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryRateLimiter } from '../src/rateLimit.js';
import { startTestServer } from './helpers.js';

let t;
const PRODUCTS = [
  { slug: 'a-mouse', name: 'A Mouse', category: 'accessory', price: 500, stock: 100 },
  { slug: 'last-one', name: 'Last One', category: 'laptop', price: 20000, stock: 1 },
];
const start = (options = {}) =>
  startTestServer({ products: PRODUCTS, settings: { shop: { name: 'S', phone: '+91 99999 88888' }, delivery: {} }, ...options });
const phone = (n) => `98765${String(n).padStart(5, '0')}`;
const order = (over = {}) =>
  t.api('POST', '/api/orders', {
    customer: { name: 'Asha', phone: phone(1), email: 'asha@example.com', ...over.customer },
    deliveryMethod: 'pickup',
    paymentMethod: 'contact-owner',
    items: [{ slug: 'a-mouse', qty: 1 }],
    ...over,
    ...(over.phone ? { customer: { name: 'Asha', phone: over.phone, email: 'asha@example.com' } } : {}),
  });
const stock = async (slug = 'a-mouse') => (await t.api('GET', `/api/products/${slug}`)).body.stock;

beforeEach(async () => {
  t = await start();
});
afterEach(() => t.close());

test('the eleventh order in an hour from one visitor is refused and takes no stock', async () => {
  for (let i = 0; i < 10; i += 1) assert.equal((await order({ phone: phone(i) })).status, 201);
  const res = await order({ phone: phone(50) });
  assert.equal(res.status, 429);
  assert.match(res.body.error, /contact the shop on \+91 99999 88888/);
  assert.ok(Number(res.headers.get('retry-after')) > 0);
  assert.equal(await stock(), 90);
});

test('many orders sent at once cannot slip past the limit together', async () => {
  const results = await Promise.all(Array.from({ length: 30 }, (_, i) => order({ phone: phone(i) })));
  assert.equal(results.filter((r) => r.status === 201).length, 10);
  assert.equal(await stock(), 90);
});

test('one phone number can place five orders a day, however it is written', async () => {
  const written = [phone(1), `+91 ${phone(1)}`, `0${phone(1)}`, `+91 (0) ${phone(1).slice(0, 5)} - ${phone(1).slice(5)}`, `0091 ${phone(1)}`];
  for (const p of written) assert.equal((await order({ phone: p })).status, 201, p);
  assert.equal((await order({ phone: phone(1) })).status, 429);
  assert.equal((await order({ phone: phone(2) })).status, 201, 'another customer on the same network');
});

test('repeating the same order, or failing to order, does not use up the limit', async () => {
  for (let i = 0; i < 12; i += 1) {
    assert.ok((await order({ idempotencyKey: 'same' })).status < 300);
    assert.equal((await order({ customer: { name: '' } })).status, 400);
  }
  await t.close();
  t = await start({ wrapProductRepository: (repo) => ({ ...repo, decrementStock: async (slug, n) => (slug === 'last-one' ? null : repo.decrementStock(slug, n)) }) });
  for (let i = 0; i < 12; i += 1) assert.equal((await order({ items: [{ slug: 'last-one', qty: 1 }] })).status, 409);
  assert.equal((await order()).status, 201);
});

test('repeating a product on several lines does not get around the quantity limit', async () => {
  const twice = (qty) => order({ items: [{ slug: 'a-mouse', qty }, { slug: 'a-mouse', qty }] });
  assert.equal((await twice(10)).status, 400);
  assert.equal((await order({ items: [{ slug: 'a-mouse', qty: 5 }, { slug: 'a-mouse', qty: -4 }] })).status, 400);
  assert.equal(await stock(), 100);
  const ok = await twice(2);
  assert.deepEqual(ok.body.items.map((i) => i.qty), [4]);
  assert.equal(await stock(), 96);
});

test('on the server, IPv6 visitors are counted by /64 block and a refused order is not counted again', async () => {
  const hits = [];
  const memory = createMemoryRateLimiter();
  await t.close();
  t = await start({
    limiter: { ...memory, hit: async (key, o) => (hits.push(key), memory.hit(key, o)) },
    prepareApp: (app) => Object.defineProperty(app.request, 'ip', { value: '2001:db8:0:1::5' }),
  });
  for (let i = 0; i < 6; i += 1) await order();
  assert.ok(hits.includes('order-ip:2001:db8:0:1::/64'), hits[0]);
  // Five accepted orders, the sixth refused for its phone: 5 more visitors' orders still fit.
  for (let i = 10; i < 15; i += 1) assert.equal((await order({ phone: phone(i) })).status, 201);
  assert.equal((await order({ phone: phone(20) })).status, 429);
});

test('an order can never arrive marked as paid', async () => {
  for (const paymentMethod of ['upi', 'card', 'netbanking', 'paid']) {
    assert.equal((await order({ paymentMethod })).status, 400, paymentMethod);
  }
  for (const paymentMethod of ['contact-owner', 'cod', 'pickup']) {
    const res = await order({ paymentMethod, status: 'Paid & Confirmed' });
    assert.equal(res.body.status, 'Confirmed (Pay on Delivery/Pickup)');
  }
});

test('phone numbers that cannot be real Indian mobiles are refused', async () => {
  for (const p of ['0000000000', '1234567890', '98765', '98765432101234']) assert.equal((await order({ phone: p })).status, 400, p);
});
