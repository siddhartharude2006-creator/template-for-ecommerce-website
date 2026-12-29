/**
 * Behaviour under test: cancelling an order returns its stock exactly once;
 * editing stock can't undo a sale; the customer is never charged a total they
 * did not see, nor ordered twice; delivery rules hold before settings are saved.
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
  { slug: 'a-laptop', name: 'A Laptop', category: 'laptop', price: 20000, stock: 1 },
  { slug: 'a-mouse', name: 'A Mouse', category: 'accessory', price: 500, stock: 5 },
  { slug: 'a-repair', name: 'A Repair', category: 'service', price: 800, stock: 999 },
];
const DELIVERY = { enabled: true, pinCodes: ['411001'], charge: 99, freeDeliveryThreshold: 50000 };
const start = async (options = {}) => {
  t = await startTestServer({ products: PRODUCTS(), settings: { delivery: DELIVERY }, ...options });
};
const order = (over = {}) =>
  t.api('POST', '/api/orders', {
    customer: { name: 'Asha', phone: '9876543210', email: 'asha@example.com' },
    deliveryMethod: 'pickup',
    paymentMethod: 'contact-owner',
    items: [{ slug: 'a-laptop', qty: 1 }],
    ...over,
  });
const toPune = { deliveryMethod: 'delivery', address: { pinCode: '411001', city: 'Pune', street: '1 Main Rd' } };
const stock = async (slug) => (await t.api('GET', `/api/products/${slug}`)).body.stock;
const set = (id, fulfilment) => t.api('PATCH', `/api/orders/${id}/fulfilment`, { fulfilment });

test('cancelling returns the stock once, however often it is pressed, and is final', async () => {
  await start();
  const { body } = await order({ items: [{ slug: 'a-laptop', qty: 1 }, { slug: 'a-mouse', qty: 2 }, { slug: 'a-repair', qty: 1 }] });
  assert.equal((await t.api('PATCH', `/api/orders/${body.id}/fulfilment`, { fulfilment: 'cancelled' })).status, 401);
  await t.login();
  const results = await Promise.all([1, 2, 3].map(() => set(body.id, 'cancelled')));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  const done = results.find((r) => r.status === 200).body;
  assert.equal(done.fulfilment, 'cancelled');
  assert.ok(done.cancelledAt);
  assert.deepEqual(done.stockNotReturned, []);
  assert.deepEqual([await stock('a-laptop'), await stock('a-mouse'), await stock('a-repair')], [1, 5, 999]);

  assert.equal((await set(body.id, 'open')).status, 409);
  assert.equal((await set(body.id, 'done')).status, 409);
  assert.equal((await set('nope', 'cancelled')).status, 404);
  assert.equal((await t.api('GET', '/api/orders?fulfilment=cancelled')).body.length, 1);
});

test('a finished order must be reopened before it can be cancelled', async () => {
  await start();
  const { body } = await order();
  await t.login();
  await set(body.id, 'done');
  const refused = await set(body.id, 'cancelled');
  assert.equal(refused.status, 409);
  assert.match(refused.body.error, /Reopen it first/);
  assert.equal(await stock('a-laptop'), 0);
  await set(body.id, 'open');
  assert.equal((await set(body.id, 'cancelled')).status, 200);
});

test('a deleted product does not stop the cancellation, and the owner is told', async () => {
  await start();
  const { body } = await order({ items: [{ slug: 'a-laptop', qty: 1 }, { slug: 'a-mouse', qty: 1 }] });
  await t.login();
  await t.api('DELETE', '/api/products/a-laptop');
  assert.deepEqual((await set(body.id, 'cancelled')).body.stockNotReturned, ['A Laptop']);
  assert.equal(await stock('a-mouse'), 5);
});

test('a sale during an edit is kept: the save is refused with the current number', async () => {
  await start();
  await t.login();
  await order(); // the owner still sees 1
  for (const [method, path, body] of [
    ['PATCH', '/api/products/a-laptop/stock', { stock: 1, expectedStock: 1 }],
    ['PUT', '/api/products/a-laptop', { name: 'Typo fixed', stock: 2, expectedStock: 1 }],
  ]) {
    const res = await t.api(method, path, body);
    assert.equal(res.status, 409, method);
    assert.equal(res.body.code, 'stock_changed');
    assert.equal(res.body.stock, 0);
  }
  assert.equal((await t.api('GET', '/api/products/a-laptop')).body.name, 'A Laptop', 'nothing half-saved');
  const renamed = await t.api('PUT', '/api/products/a-laptop', { name: 'Typo fixed' });
  assert.equal(renamed.body.stock, 0, 'an edit without stock leaves it alone');
  assert.equal((await t.api('PATCH', '/api/products/a-laptop/stock', { stock: 3, expectedStock: 0 })).body.stock, 3);
  assert.equal((await t.api('PATCH', '/api/products/a-laptop/stock', { stock: 4 })).body.stock, 4, 'older admin pages still work');
  assert.equal((await t.api('PATCH', '/api/products/ghost/stock', { stock: 4, expectedStock: 1 })).status, 404);
  assert.equal((await t.api('PATCH', '/api/products/a-laptop/stock', { stock: 4, expectedStock: 'x' })).status, 400);
});

test('a changed price or delivery charge is refused before stock is taken, with the new totals', async () => {
  await start();
  for (const expectedTotal of [19000, 21000]) {
    const res = await order({ expectedTotal });
    assert.equal(res.status, 409);
    assert.equal(res.body.code, 'price_changed');
    assert.equal(res.body.total, 20000);
  }
  const delivery = await order({ ...toPune, expectedTotal: 20000 });
  assert.deepEqual([delivery.body.subtotal, delivery.body.deliveryCharge, delivery.body.total], [20000, 99, 20099]);
  assert.equal(await stock('a-laptop'), 1);
  assert.equal((await order({ ...toPune, expectedTotal: 20099 })).status, 201);
});

test('sold-out answers carry a code the checkout can act on', async () => {
  await start();
  await order();
  assert.equal((await order()).body.code, 'stock_changed');
  assert.equal((await order({ items: [{ slug: 'gone', qty: 1 }] })).body.code, 'stock_changed');
});

test('the same order sent five times at once is placed once, even for the last unit', async () => {
  // A slow save keeps the first request busy while the others arrive.
  await start({
    wrapOrderRepository: (r) => ({ ...r, create: async (o) => (await new Promise((resolve) => setTimeout(resolve, 80)), r.create(o)) }),
  });
  const results = await Promise.all(Array.from({ length: 5 }, () => order({ idempotencyKey: 'same' })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 200, 200, 201]);
  assert.equal(new Set(results.map((r) => r.body.id)).size, 1);
  await t.login();
  assert.equal((await t.api('GET', '/api/orders')).body.length, 1);
});

test('after a refusal the same key can be used at once for the corrected order', async () => {
  await start();
  assert.equal((await order({ idempotencyKey: 'k', items: [{ slug: 'a-laptop', qty: 2 }] })).status, 409);
  assert.equal((await order({ idempotencyKey: 'k' })).status, 201);
});

test('before settings are saved, the built-in PIN codes and charge apply; without any, only pickup', async () => {
  const elsewhere = { ...toPune, address: { ...toPune.address, pinCode: '110001' } };
  await start({ settings: null, defaultSettings: { delivery: DELIVERY } });
  assert.equal((await order(elsewhere)).status, 400);
  assert.equal((await order(toPune)).body.deliveryCharge, 99);
  await t.close();
  await start({ settings: null });
  assert.match((await order(toPune)).body.error, /choose store pickup/);
  assert.equal((await order()).status, 201);
});

test('the checkout can ask whether its order arrived, only with the long key it made', async () => {
  await start();
  const key = `IDEM-${'a1'.repeat(16)}`;
  const check = async (idempotencyKey) => (await t.api('POST', '/api/orders/check', { idempotencyKey })).body.order;
  assert.equal(await check(key), null);
  const { body } = await order({ idempotencyKey: key });
  assert.equal((await check(key)).id, body.id);
  for (const wrong of [undefined, '', { $ne: '' }, key.slice(0, -1), `${key}0`]) assert.ok(!(await check(wrong)), JSON.stringify(wrong));
  await t.close();
  await start();
  await order({ idempotencyKey: 'short' });
  assert.equal(await check('short'), null);
});

test('repeating an order that the shop has cancelled is not answered as if it were confirmed', async () => {
  await start();
  const { body } = await order({ idempotencyKey: 'k' });
  await t.login();
  await set(body.id, 'cancelled');
  const again = await order({ idempotencyKey: 'k' });
  assert.equal(again.status, 409);
  assert.equal(again.body.code, 'order_cancelled');
  assert.equal(await stock('a-laptop'), 1);
});

test('if the order cannot be saved, the stock comes back and the visitor may try again', async () => {
  let fail = true;
  await start({
    wrapOrderRepository: (r) => ({
      ...r,
      create: async (o) => {
        if (fail) throw new Error('disk full');
        return r.create(o);
      },
    }),
  });
  assert.equal((await order({ items: [{ slug: 'a-laptop', qty: 1 }, { slug: 'a-mouse', qty: 2 }], idempotencyKey: 'k' })).status, 500);
  assert.deepEqual([await stock('a-laptop'), await stock('a-mouse')], [1, 5]);
  fail = false;
  assert.equal((await order({ idempotencyKey: 'k' })).status, 201);
});

/** A limiter whose claims have always just ended, as when the first try takes longer than a minute. */
const forgetful = { hit: async () => ({ count: 1, resetAt: Date.now() + 1000 }), undo: async () => {}, clear: async () => {} };
const slowSave = (r) => ({ ...r, create: async (o) => (await new Promise((resolve) => setTimeout(resolve, 80)), r.create(o)) });

test('a repeat that outlives the first try is refused by the database and answered with the first order', async () => {
  await start({ limiter: forgetful, wrapOrderRepository: slowSave });
  const items = [{ slug: 'a-mouse', qty: 1 }];
  const results = await Promise.all([1, 2, 3].map(() => order({ items, idempotencyKey: 'same' })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 201]);
  assert.equal(new Set(results.map((r) => r.body.id)).size, 1);
  assert.equal(await stock('a-mouse'), 4, 'taken once');
});

test('a repeat is not told "sold out" when its own first try took the last one', async () => {
  let repeatIsReading;
  const reading = new Promise((resolve) => (repeatIsReading = resolve));
  let firstIsSaved;
  const saved = new Promise((resolve) => (firstIsSaved = resolve));
  await start({
    limiter: forgetful,
    // The repeat has looked for an earlier order in vain before the first try is saved…
    wrapOrderRepository: (r) => ({ ...r, create: async (o) => { await reading; const done = await r.create(o); firstIsSaved(); return done; } }),
    // …and reads the stock only afterwards.
    wrapProductRepository: (r) => {
      let reads = 0;
      return { ...r, getBySlug: async (slug) => { reads += 1; if (reads === 2) { repeatIsReading(); await saved; } return r.getBySlug(slug); } };
    },
  });
  const results = await Promise.all([1, 2].map(() => order({ idempotencyKey: 'same' })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
});
