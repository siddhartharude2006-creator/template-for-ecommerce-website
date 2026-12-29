/**
 * Behaviour under test: what the owner keeps on an order (serial numbers, a
 * private note, the promised warranty), finding orders again page by page,
 * and removing a customer's details on request.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

const KEY = `IDEM-${'a1'.repeat(16)}`;
let t;
beforeEach(async () => {
  t = await startTestServer({
    products: [
      { slug: 'a-laptop', name: 'A Laptop', category: 'laptop', price: 20000, stock: 9, warrantyMonths: 3 },
      { slug: 'a-repair', name: 'A Repair', category: 'service', price: 800, stock: 999, warrantyMonths: 6 },
    ],
    settings: { delivery: { enabled: true, pinCodes: ['411001'], charge: 99, freeDeliveryThreshold: 50000 } },
  });
  await t.login();
});
afterEach(() => t.close());

const place = async (over = {}) =>
  (
    await t.api('POST', '/api/orders', {
      customer: { name: 'Asha', phone: '9876543210', email: 'asha@example.com' },
      deliveryMethod: 'delivery',
      address: { pinCode: '411001', city: 'Pune', street: '1 Main Rd' },
      paymentMethod: 'contact-owner',
      items: [{ slug: 'a-laptop', qty: 2 }, { slug: 'a-repair', qty: 1 }],
      ...over,
    })
  ).body;
const details = (id, body) => t.api('PATCH', `/api/orders/${id}/details`, body);
const erase = (id) => t.api('POST', `/api/orders/${id}/erase-customer`);
const page = async (query = '') => (await t.api('GET', `/api/orders?limit=2${query}`)).body;

test('an order remembers the warranty promised that day, whatever the product says later', async () => {
  const { id } = await place();
  await t.api('PUT', '/api/products/a-laptop', { warrantyMonths: 12 });
  const [saved] = (await page()).orders;
  assert.equal(saved.id, id);
  assert.deepEqual(saved.items.map((i) => i.warrantyMonths), [3, undefined]);
});

test('serial numbers and a note are kept; impossible ones are refused', async () => {
  const { id } = await place();
  const saved = await details(id, { note: ' Paid by UPI ', serials: { 'a-laptop': [' 5CD123 ', ''] } });
  assert.deepEqual([saved.body.note, saved.body.items[0].serials], ['Paid by UPI', ['5CD123']]);
  assert.equal((await details(id, { serials: {} })).body.note, 'Paid by UPI', 'what is not sent stays');
  for (const bad of [
    { serials: { 'a-laptop': ['1', '2', '3'] } },
    { serials: { 'a-laptop': 'x' } },
    { serials: { 'a-laptop': [{}] } },
    { serials: { 'a-laptop': ['x'.repeat(61)] } },
    { serials: { ghost: ['1'] } },
    { serials: [] },
    { note: {} },
    { note: 'x'.repeat(1001) },
  ]) assert.equal((await details(id, bad)).status, 400, JSON.stringify(bad).slice(0, 60));
  assert.equal((await details('nope', {})).status, 404);
});

test("the customer never sees the owner's note, however they ask for their order", async () => {
  const { id } = await place({ idempotencyKey: KEY });
  await details(id, { note: 'Argued about the price', serials: {} });
  const asked = (await t.api('POST', '/api/orders/check', { idempotencyKey: KEY })).body.order;
  const repeated = await place({ idempotencyKey: KEY });
  for (const answer of [asked, repeated]) {
    assert.equal(answer.id, id);
    assert.ok(!('note' in answer));
  }
});

test('pages follow each other without gaps; counts and phones cover every order', async () => {
  const ids = [];
  for (let i = 0; i < 4; i += 1) ids.push((await place({ items: [{ slug: 'a-laptop', qty: 1 }] })).id);
  await t.api('PATCH', `/api/orders/${ids[0]}/fulfilment`, { fulfilment: 'done' });
  const first = await page();
  const second = await page(`&cursor=${encodeURIComponent(first.next)}`);
  assert.deepEqual([...first.orders, ...second.orders].map((o) => o.id), [...ids].reverse());
  assert.equal(second.next, null);
  assert.deepEqual(first.counts, { open: 3, done: 1, cancelled: 0 });
  assert.equal(first.openContacts.length, 3);
  assert.deepEqual((await page('&fulfilment=done')).orders.map((o) => o.id), [ids[0]]);
  assert.deepEqual((await page(`&search=${ids[1]}`)).orders.map((o) => o.id), [ids[1]]);
  assert.ok(Array.isArray((await t.api('GET', '/api/orders')).body), 'an admin page opened before this still works');
});

test("removing a customer's details keeps the sale, is refused while open, and is final", async () => {
  const placed = await place({ idempotencyKey: KEY });
  await details(placed.id, { note: 'Asha, lives next door', serials: { 'a-laptop': ['5CD123'] } });
  assert.equal((await erase(placed.id)).status, 409);
  await t.api('PATCH', `/api/orders/${placed.id}/fulfilment`, { fulfilment: 'done' });
  assert.equal((await t.api('POST', `/api/orders/${placed.id}/erase-customer`, undefined, { token: 'x' })).status, 401);

  const { status, body } = await erase(placed.id);
  assert.equal(status, 200);
  assert.ok(body.erasedAt);
  assert.deepEqual([body.total, body.items[0].qty, body.items[0].serials], [placed.total, 2, ['5CD123']]);
  const everything = JSON.stringify([
    (await t.api('GET', '/api/orders')).body,
    (await t.api('POST', '/api/orders/check', { idempotencyKey: KEY })).body,
  ]);
  for (const personal of ['Asha', '9876543210', 'asha@example.com', '1 Main Rd']) assert.ok(!everything.includes(personal), personal);

  assert.equal((await erase(placed.id)).status, 409);
  assert.equal((await erase('nope')).status, 404);
  const reopened = await t.api('PATCH', `/api/orders/${placed.id}/fulfilment`, { fulfilment: 'open' });
  assert.equal(reopened.status, 409);
  assert.match(reopened.body.error, /details of this order were removed/);
});

test('a dialog opened before the details were removed cannot bring them back', async () => {
  const { id } = await place();
  await t.api('PATCH', `/api/orders/${id}/fulfilment`, { fulfilment: 'done' });
  await erase(id);
  assert.equal((await details(id, { note: 'Asha 9876543210', serials: {} })).status, 409);
  const saved = await details(id, { serials: { 'a-laptop': ['5CD1'] } });
  assert.deepEqual([saved.status, saved.body.note, saved.body.items[0].serials], [200, '', ['5CD1']]);
});

test('marking an order as done twice does not restart its warranty', async () => {
  const { id } = await place();
  const done = () => t.api('PATCH', `/api/orders/${id}/fulfilment`, { fulfilment: 'done' });
  const first = await done();
  await new Promise((resolve) => setTimeout(resolve, 5));
  const second = await done();
  assert.equal(second.status, 200);
  assert.equal(second.body.completedAt, first.body.completedAt);
});

test('a warranty must be a sensible number of whole months', async () => {
  const save = async (warrantyMonths) => (await t.api('PUT', '/api/products/a-laptop', { warrantyMonths })).status;
  assert.deepEqual([await save(99999999), await save(0.5), await save(-1), await save(0), await save(36)], [400, 400, 400, 200, 200]);
});
