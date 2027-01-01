/**
 * Behaviour under test: a customer can follow an order with its number and
 * phone and learns nothing else; the owner can mark it ready, is told about new
 * orders, and can undo a cancellation or a reopening without losing stock or
 * warranty dates.
 */
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

let t;
afterEach(async () => {
  await t?.close();
  t = null;
});
const PRODUCTS = () => [
  { slug: 'a-laptop', name: 'A Laptop', category: 'laptop', price: 20000, stock: 1, warrantyMonths: 6 },
  { slug: 'a-mouse', name: 'A Mouse', category: 'accessory', price: 500, stock: 5 },
  { slug: 'a-repair', name: 'A Repair', category: 'service', price: 800, stock: 999 },
];
const start = async (options = {}) => {
  t = await startTestServer({ products: PRODUCTS(), settings: { delivery: { enabled: true, pinCodes: ['411001'], charge: 99, freeDeliveryThreshold: 50000 } }, ...options });
};
const order = async (over = {}) =>
  (
    await t.api('POST', '/api/orders', {
      customer: { name: 'Asha Private', phone: '+91 98765 43210', email: 'asha@example.com' },
      deliveryMethod: 'delivery',
      address: { pinCode: '411001', city: 'Secret City', street: '1 Hidden Road' },
      paymentMethod: 'contact-owner',
      items: [{ slug: 'a-laptop', qty: 1 }],
      ...over,
    })
  ).body;
const track = (id, phone) => t.api('POST', '/api/orders/track', { id, phone }, { token: null });
const stock = async (slug) => (await t.api('GET', `/api/products/${slug}`)).body.stock;
const set = (id, fulfilment, more = {}) => t.api('PATCH', `/api/orders/${id}/fulfilment`, { fulfilment, ...more });
const ready = (id, value) => t.api('PATCH', `/api/orders/${id}/ready`, { ready: value });
const uncancel = (id) => t.api('POST', `/api/orders/${id}/uncancel`);

test('the order number and phone, however written, show where the order is and nothing personal', async () => {
  await start();
  const { id } = await order();
  await t.login();
  await t.api('PATCH', `/api/orders/${id}/details`, { note: 'owner secret', serials: { 'a-laptop': ['5CD123'] } });
  for (const [number, phone] of [[id, '9876543210'], [` #${id.toLowerCase()} `, '098765-43210']]) {
    const res = await track(number, phone);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(Object.keys(res.body).sort(), ['cancelledAt', 'completedAt', 'createdAt', 'deliveryCharge', 'deliveryMethod', 'fulfilment', 'id', 'items', 'readyAt', 'subtotal', 'total']);
    assert.deepEqual(res.body.items, [{ name: 'A Laptop', qty: 1, price: 20000, warrantyMonths: 6 }]);
    assert.doesNotMatch(JSON.stringify(res.body), /Asha|asha|98765|Hidden|Secret|411001|owner secret|5CD123/);
  }
});

test('a wrong number, a wrong phone and a removed customer all get the same answer', async () => {
  await start();
  const { id } = await order();
  const wrongPhone = await track(id, '9876543211');
  const wrongId = await track('ORD-20270102-ABCDEF', '9876543210');
  assert.equal(wrongPhone.status, 404);
  assert.deepEqual(wrongPhone.body, wrongId.body);
  for (const [a, b] of [[id, ''], [id, '43210'], ['', '9876543210'], [{ $ne: '' }, '9876543210'], [id, null]]) assert.equal((await track(a, b)).status, 400, JSON.stringify([a, b]));
  await t.login();
  await set(id, 'done');
  await t.api('POST', `/api/orders/${id}/erase-customer`);
  assert.deepEqual((await track(id, '9876543210')).body, wrongId.body);
});

test('guessing is limited, also when sent at once; right answers are not counted', async () => {
  await start();
  const { id } = await order();
  for (let i = 0; i < 25; i += 1) assert.equal((await track(id, '9876543210')).status, 200);
  const guesses = await Promise.all(Array.from({ length: 30 }, (_, i) => track(id, `98765432${String(i + 11)}`)));
  assert.equal(guesses.filter((r) => r.status === 404).length, 20);
  const refused = guesses.find((r) => r.status === 429);
  assert.ok(Number(refused.headers.get('retry-after')) > 0);
  assert.equal((await track(id, '9876543210')).status, 429, 'no more tries, even right ones, until the hour is over');
});

test('ready is shown to the customer, can be taken back, and only applies to an open order', async () => {
  await start();
  const { id } = await order();
  await t.login();
  const first = await ready(id, true);
  assert.ok(first.body.readyAt);
  assert.equal((await ready(id, true)).body.readyAt, first.body.readyAt, 'pressing twice keeps the time');
  assert.equal((await track(id, '9876543210')).body.readyAt, first.body.readyAt);
  assert.equal((await ready(id, false)).body.readyAt, null);
  assert.equal((await ready(id, 'yes')).status, 400);
  assert.equal((await ready('nope', true)).status, 404);
  await set(id, 'done');
  assert.equal((await ready(id, true)).status, 409);
});

test('a cancelled order can be brought back once, and takes its stock again', async () => {
  await start();
  const { id } = await order({ items: [{ slug: 'a-laptop', qty: 1 }, { slug: 'a-mouse', qty: 2 }, { slug: 'a-repair', qty: 1 }] });
  await t.login();
  await ready(id, true);
  assert.equal((await uncancel(id)).status, 409, 'it is not cancelled');
  await set(id, 'cancelled');
  const results = await Promise.all([1, 2, 3].map(() => uncancel(id)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  const back = results.find((r) => r.status === 200).body;
  assert.deepEqual([back.fulfilment, back.cancelledAt, Boolean(back.readyAt)], ['open', null, true]);
  assert.match(results.find((r) => r.status === 409).body.error, /not cancelled/);
  assert.deepEqual([await stock('a-laptop'), await stock('a-mouse'), await stock('a-repair')], [0, 3, 999]);
  assert.equal((await uncancel('nope')).status, 404);
});

test('when the laptop was sold meanwhile the order stays cancelled and no stock is lost', async () => {
  await start();
  const { id } = await order({ items: [{ slug: 'a-mouse', qty: 2 }, { slug: 'a-laptop', qty: 1 }] });
  await t.login();
  await set(id, 'cancelled');
  await order({ customer: { name: 'B', phone: '9123456789', email: 'b@example.com' } });
  const res = await uncancel(id);
  assert.equal(res.status, 409);
  assert.match(res.body.error, /"A Laptop" is not in stock any more/);
  assert.deepEqual([await stock('a-laptop'), await stock('a-mouse')], [0, 5]);
  assert.equal((await t.api('GET', '/api/orders?fulfilment=cancelled')).body.length, 1);
  await t.api('POST', `/api/orders/${id}/erase-customer`);
  assert.match((await uncancel(id)).body.error, /details of this order were removed/);
});

test('undoing a reopened order keeps the day the warranty began; an impossible day is ignored', async () => {
  await start();
  const { id, createdAt } = await order();
  await t.login();
  const { completedAt } = (await set(id, 'done')).body;
  await new Promise((resolve) => setTimeout(resolve, 15));
  await set(id, 'open');
  assert.equal((await set(id, 'done', { completedAt })).body.completedAt, completedAt);
  for (const wrong of ['2999-01-01T00:00:00Z', '2001-01-01T00:00:00Z', 'soon', 5]) {
    await set(id, 'open');
    const now = Date.parse((await set(id, 'done', { completedAt: wrong })).body.completedAt);
    assert.ok(now >= Date.parse(createdAt) && now <= Date.now(), String(wrong));
  }
});

test('marking an order done that someone else already finished says so', async () => {
  await start();
  const { id } = await order();
  await t.login();
  assert.equal((await set(id, 'done')).body.alreadyDone, undefined);
  assert.equal((await set(id, 'done')).body.alreadyDone, true);
  assert.equal((await t.api('GET', '/api/orders')).body[0].alreadyDone, undefined, 'not stored');
});

test('the owner sees how many orders wait and which is newest; customers never do', async () => {
  await start();
  await t.login();
  assert.deepEqual((await t.api('GET', '/api/orders/summary')).body, { open: 0, newest: null });
  const a = await order();
  const b = await order({ items: [{ slug: 'a-mouse', qty: 1 }] });
  assert.deepEqual((await t.api('GET', '/api/orders/summary')).body, { open: 2, newest: { id: b.id, createdAt: b.createdAt } });
  await set(b.id, 'done');
  assert.deepEqual((await t.api('GET', '/api/orders/summary')).body, { open: 1, newest: { id: a.id, createdAt: a.createdAt } });
  assert.equal((await t.api('GET', '/api/orders/summary', undefined, { token: null })).status, 401);
});
