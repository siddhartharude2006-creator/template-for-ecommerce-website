/**
 * Behaviour under test: the MongoDB limiter, sign-in history, error log, and
 * the order and stock updates against a real MongoDB, because a fake can't prove that their updates are atomic.
 * Skipped unless MONGODB_TEST_URI is set. It creates its own randomly named
 * database there and drops it afterwards; never point it at the live shop:
 *   MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm test
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { mongoRateLimiter as limiter } from '../src/repositories/rateLimitRepository.js';
import { mongoSignInStore } from '../src/repositories/signInRepository.js';
import { mongoProblemStore } from '../src/repositories/problemRepository.js';
import { mongoOrderRepository as orders } from '../src/repositories/orderRepository.js';
import { mongoProductRepository as products } from '../src/repositories/productRepository.js';
import { mongoReviewRepository as reviews } from '../src/repositories/reviewRepository.js';
import { isDatabaseDown, MAX_PER_KIND } from '../src/problems.js';
import { pingDatabase } from '../src/health.js';
import { connectDb, POOL } from '../src/db.js';
import { mongoAtomically } from '../src/repositories/transaction.js';
import { startTestServer } from './helpers.js';

const uri = process.env.MONGODB_TEST_URI;
const options = { skip: uri ? false : 'MONGODB_TEST_URI is not set' };

before(async () => {
  if (uri) await connectDb(uri, { dbName: `test_${crypto.randomBytes(6).toString('hex')}` });
});
after(async () => {
  if (!uri) return;
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('50 simultaneous first hits each get their own number', options, async () => {
  const results = await Promise.all(Array.from({ length: 50 }, () => limiter.hit('burst', { windowMs: 60000 })));
  assert.deepEqual(results.map((r) => r.count).sort((a, b) => a - b), Array.from({ length: 50 }, (_, i) => i + 1));
  assert.equal(new Set(results.map((r) => r.resetAt)).size, 1, 'one shared end time');
});

test('the window restarts at lockAt and only there, and ends on time', options, async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const hit = () => limiter.hit('lock', { windowMs: 400, lockAt: 2 });
  const first = await hit();
  await wait(50);
  const second = await hit();
  await wait(50);
  const third = await hit();
  assert.deepEqual([first.count, second.count, third.count], [1, 2, 3]);
  assert.ok(second.resetAt > first.resetAt);
  assert.equal(third.resetAt, second.resetAt);
  await wait(450);
  assert.equal((await hit()).count, 1);
});

test('undo takes one hit back but never below zero; clear forgets the key', options, async () => {
  const hit = async () => (await limiter.hit('undo', { windowMs: 60000 })).count;
  await hit();
  for (let i = 0; i < 3; i += 1) await limiter.undo('undo');
  assert.equal(await hit(), 1);
  await limiter.clear('undo');
  assert.equal(await hit(), 1);
});

test('sign-in history keeps successes and leaked-password signs visible behind many failures', options, async () => {
  const add = (at, result) => mongoSignInStore.add({ at, result, network: '1.2.3.*', device: 'Chrome' });
  const now = Date.now();
  await add(now - 5000, 'success');
  for (let i = 0; i < 15; i += 1) await add(now - i, 'wrong_password');
  await add(now - 4000, 'wrong_code');
  const rows = await mongoSignInStore.list();
  assert.equal(rows.length, 12);
  assert.equal(rows.at(-2).result, 'wrong_code');
  assert.deepEqual(rows.at(-1), { at: now - 5000, result: 'success', network: '1.2.3.*', device: 'Chrome' });
});

test('finishing a sign-in removes only its own pending line', options, async () => {
  await mongoose.model('SignIn').deleteMany({});
  const at = Date.now();
  const mine = { network: '1.1.1.*', device: 'Chrome' };
  await mongoSignInStore.add({ at, result: 'no_code', ...mine });
  await mongoSignInStore.add({ at: at - 60000, result: 'no_code', ...mine });
  await mongoSignInStore.add({ at, result: 'no_code', network: '6.6.6.*', device: 'Chrome' });
  await mongoSignInStore.finish({ since: at - 1000, ...mine });
  assert.deepEqual((await mongoSignInStore.list()).map((r) => [r.network, r.at]), [['6.6.6.*', at], ['1.1.1.*', at - 60000]]);
});

test('all three collections clean themselves up', options, async () => {
  for (const [name, seconds] of [['RateLimit', 0], ['SignIn', 30 * 24 * 60 * 60], ['Problem', 30 * 24 * 60 * 60]]) {
    const model = mongoose.model(name);
    await model.init();
    const indexes = await model.collection.indexes();
    assert.ok(indexes.some((i) => i.expireAfterSeconds === seconds), name);
  }
});

test('one problem reported 20 times at once is one row counting 20; each kind keeps its newest', options, async () => {
  const row = (code, at, kind = 'browser') => ({ code, at, kind, message: 'm', where: '/', source: '', device: 'Chrome' });
  await mongoProblemStore.add(row('REAL', 1, 'server'));
  await Promise.all(Array.from({ length: 20 }, () => mongoProblemStore.add(row('SAME', 1000))));
  const same = (await mongoProblemStore.list()).find((r) => r.code === 'SAME');
  const { at: _at, ...stored } = row('SAME', 1000);
  assert.deepEqual(same, { ...stored, count: 20, firstAt: 1000, lastAt: 1000 });
  for (let i = 0; i < MAX_PER_KIND; i += 1) await mongoProblemStore.add(row(`B${i}`, 2000 + i));
  const codes = (await mongoProblemStore.list()).map((r) => r.code);
  assert.equal(codes.length, MAX_PER_KIND + 1);
  assert.ok(codes.includes('REAL') && !codes.includes('SAME'));
  await mongoProblemStore.clear();
  assert.deepEqual(await mongoProblemStore.list(), []);
});

test('only one of ten simultaneous cancellations gets the order, and it stays cancelled', options, async () => {
  await orders.create({ id: 'O1', status: 's', fulfilment: 'open', deliveryMethod: 'pickup', paymentMethod: 'cod', items: [] });
  const results = await Promise.all(Array.from({ length: 10 }, () => orders.cancel('O1')));
  const won = results.filter(Boolean);
  assert.equal(won.length, 1);
  assert.equal(won[0].fulfilment, 'cancelled');
  assert.ok(won[0].cancelledAt);
  assert.equal(await orders.setFulfilment('O1', 'open'), null);
  assert.equal((await orders.get('O1')).fulfilment, 'cancelled');
});

test('stock edits only apply to the number the owner saw', options, async () => {
  await products.create({ slug: 'p', name: 'P', category: 'laptop', price: 1, stock: 2 });
  await products.decrementStock('p', 1);
  const changed = { name: 'StockChangedError', stock: 1 };
  await assert.rejects(products.updateStock('p', 5, { expectedStock: 2 }), changed);
  await assert.rejects(products.update('p', { name: 'Q', stock: 5 }, { expectedStock: 2 }), changed);
  assert.equal((await products.getBySlug('p')).name, 'P');
  assert.equal((await products.update('p', { name: 'Q', stock: 5 }, { expectedStock: 1 })).stock, 5);
  assert.equal(await products.updateStock('ghost', 5, { expectedStock: 2 }), null);
});

test('the health ping answers while connected', options, async () => {
  await pingDatabase();
});

test('reviews: add, list newest first, hide, change and delete', options, async () => {
  const base = { rating: 5, text: 'Test text.', source: '', hidden: false };
  const old = await reviews.create({ ...base, name: 'Old', date: '2026-01-01' });
  const recent = await reviews.create({ ...base, name: 'New', date: '2026-02-01' });
  assert.deepEqual((await reviews.list({ limit: 10 })).map((r) => r.name), ['New', 'Old']);
  assert.deepEqual(await reviews.update(old.id, { ...base, name: 'Old', date: '2026-01-01', hidden: true }), { ...old, hidden: true });
  assert.deepEqual(await reviews.list({ visibleOnly: true, limit: 10 }), [recent]);
  assert.equal(await reviews.count(), 2);
  assert.equal(await reviews.remove(old.id), true);
  assert.equal(await reviews.remove(old.id), false);
  assert.equal(await reviews.update(old.id, base), null);
});

const newOrder = (over = {}) => ({ id: `T-${crypto.randomUUID()}`, status: 's', deliveryMethod: 'pickup', paymentMethod: 'cod', customer: { name: 'Asha', phone: '+91 98765-43210', email: 'a@example.com' }, items: [], ...over });
const newProduct = (slug, stock) => products.create({ slug, name: slug, category: 'laptop', price: 1, stock });
const stockOf = async (slug) => (await products.getBySlug(slug)).stock;

test('the connection uses the pool settings', options, () => {
  const { options: used } = mongoose.connection.getClient();
  for (const [name, value] of Object.entries(POOL)) assert.equal(used[name], value, name);
});

test('stock and order are saved together: a failure after taking stock leaves no trace', options, async () => {
  await newProduct('together', 3);
  const id = `T-${crypto.randomUUID()}`;
  await assert.rejects(
    mongoAtomically(async ({ session, onUndo }) => {
      await products.decrementStock('together', 2, { session });
      onUndo(() => products.restoreStock('together', 2));
      await orders.create(newOrder({ id, status: undefined }), { session }); // refused: status is required
    }),
    /status/
  );
  assert.equal(await stockOf('together'), 3);
  assert.equal(await orders.get(id), null);
});

test('the database itself refuses a second order with the same key; orders without one are fine', options, async () => {
  await mongoose.model('Order').init();
  const results = await Promise.allSettled(Array.from({ length: 5 }, () => orders.create(newOrder({ idempotencyKey: 'once' }))));
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  for (const r of results.filter((x) => x.status === 'rejected')) assert.equal(r.reason.name, 'DuplicateOrderError');
  await orders.create(newOrder());
  await orders.create(newOrder());
});

test('over HTTP: 12 customers and one last laptop, then one order sent 6 times with no claim to stop it', options, async () => {
  await newProduct('last-one', 1);
  await newProduct('repeated', 6);
  const forgetful = { hit: async () => ({ count: 1, resetAt: 0 }), undo: async () => {}, clear: async () => {} };
  const t = await startTestServer({ wrapProductRepository: () => products, wrapOrderRepository: () => orders, atomically: mongoAtomically, limiter: forgetful });
  try {
    const send = (slug, idempotencyKey) =>
      t.api('POST', '/api/orders', { customer: { name: 'Asha', phone: '9876543210', email: 'a@example.com' }, deliveryMethod: 'pickup', paymentMethod: 'cod', items: [{ slug, qty: 1 }], idempotencyKey });
    const rush = await Promise.all(Array.from({ length: 12 }, (_, i) => send('last-one', `rush-${i}`)));
    assert.deepEqual(rush.map((r) => r.status).sort(), [201, ...Array(11).fill(409)]);
    assert.equal(await stockOf('last-one'), 0);

    const same = await Promise.all(Array.from({ length: 6 }, () => send('repeated', 'same-order')));
    assert.deepEqual(same.map((r) => r.status).sort(), [200, 200, 200, 200, 200, 201]);
    assert.equal(new Set(same.map((r) => r.body.id)).size, 1);
    assert.equal(await stockOf('repeated'), 5);

    await t.login();
    const { id } = same[0].body;
    const cancelled = await Promise.all([1, 2, 3].map(() => t.api('PATCH', `/api/orders/${id}/fulfilment`, { fulfilment: 'cancelled' })));
    assert.deepEqual(cancelled.map((r) => r.status).sort(), [200, 409, 409]);
    assert.equal(await stockOf('repeated'), 6);
  } finally {
    await t.close();
  }
});

test('order pages: no gaps when orders share a moment, search by phone, serial and text as typed', options, async () => {
  const Order = mongoose.model('Order');
  await Order.deleteMany({});
  const at = new Date();
  for (let i = 0; i < 7; i += 1) await Order.create([{ ...newOrder({ id: `P-${i}`, items: [{ slug: 'x', qty: 1 }, { slug: 'y', qty: 1 }] }), createdAt: at }], { timestamps: false });
  const seen = [];
  let cursor;
  do {
    const page = await orders.page({ limit: 3, cursor });
    seen.push(...page.orders.map((o) => o.id));
    cursor = page.next;
  } while (cursor);
  assert.deepEqual(seen, ['P-6', 'P-5', 'P-4', 'P-3', 'P-2', 'P-1', 'P-0']);

  const saved = await orders.setDetails('P-2', { note: 'a+b (c)', serials: { y: ['5CD9X'] } });
  assert.deepEqual(saved.items.map((i) => i.serials), [undefined, ['5CD9X']]);
  const find = async (search) => (await orders.page({ limit: 10, search })).orders.map((o) => o.id);
  assert.deepEqual(await find('5cd9'), ['P-2']);
  assert.deepEqual(await find('a+b ('), ['P-2']);
  for (const phone of ['9876543210', '+91 9876543210', '098765 43210', '43210', '+91 98765', '09876']) assert.equal((await find(phone)).length, 7, phone);
  assert.deepEqual(await find('.*'), []);

  await orders.setFulfilment('P-2', 'done');
  assert.deepEqual((await orders.page({ limit: 1 })).counts, { open: 6, done: 1, cancelled: 0 });
  await Order.collection.updateOne({ id: 'P-5' }, { $unset: { fulfilment: 1 } });
  const todo = await orders.page({ fulfilment: 'open', limit: 10 });
  assert.deepEqual([todo.counts, todo.orders.length, todo.openContacts.length], [{ open: 6, done: 1, cancelled: 0 }, 6, 6], 'an imported order without a state is to do');
  assert.equal((await orders.cancel('P-5')).fulfilment, 'cancelled');
  const { completedAt } = await orders.get('P-2');
  assert.equal((await orders.setFulfilment('P-2', 'done')).completedAt, completedAt, 'the warranty keeps its start');
  const erased = await orders.eraseCustomer('P-2');
  assert.equal(await orders.setDetails('P-2', { note: 'Asha', serials: {} }), null);
  assert.equal((await orders.setDetails('P-2', { serials: { x: ['1'] } })).note, '');
  assert.deepEqual([erased.customer, erased.address, erased.note], [{ name: 'Removed', phone: '', email: '' }, null, '']);
  assert.equal(await orders.eraseCustomer('P-1'), null, 'still open');
  assert.equal(await orders.setFulfilment('P-2', 'open'), null);
});

test('each frequent query is answered from an index, already in order', options, async () => {
  const Order = mongoose.model('Order');
  const Product = mongoose.model('Product');
  await Promise.all([Order.init(), Product.init()]);
  const newest = { createdAt: -1, _id: -1 };
  for (const [what, query, index] of [
    ['a tab of Admin → Orders', Order.find({ fulfilment: { $in: ['open', null] } }).sort(newest), 'fulfilment_1_createdAt_-1__id_-1'],
    ['all orders', Order.find({}).sort(newest), 'createdAt_-1__id_-1'],
    ['a repeated order', Order.findOne({ idempotencyKey: 'k' }), 'idempotencyKey_1'],
    ['one order', Order.findOne({ id: 'P-1' }), 'id_1'],
    ['the laptop list', Product.find({ category: 'laptop' }).sort({ name: 1 }), 'category_1_name_1'],
    ['one product', Product.findOne({ slug: 'p' }), 'slug_1'],
  ]) {
    const plan = JSON.stringify((await query.explain('queryPlanner')).queryPlanner.winningPlan);
    assert.ok(plan.includes(`"${index}"`), `${what}: ${plan}`);
    assert.ok(!plan.includes('"SORT"') && !plan.includes('COLLSCAN'), what);
  }
});

test('a laptop held by an order that never finished: the next customer gets an answer, and nothing changes', options, async (t) => {
  await newProduct('held', 1);
  const stuck = await mongoose.startSession();
  stuck.startTransaction();
  try {
    await products.decrementStock('held', 1, { session: stuck });
  } catch (err) {
    if ((err.code ?? err.originalError?.code) !== 20) throw err;
    await stuck.endSession();
    return t.skip('this MongoDB is not a replica set');
  }
  const started = Date.now();
  const attempt = mongoAtomically(({ session }) => products.decrementStock('held', 1, { session }), { giveUpMs: 300 });
  await assert.rejects(attempt, (err) => err.name === 'DatabaseBusyError' && isDatabaseDown(err));
  assert.ok(Date.now() - started < 3000);
  await stuck.abortTransaction();
  await stuck.endSession();
  assert.equal(await stockOf('held'), 1);
});

const hasTransactions = async () => Boolean((await mongoose.connection.db.admin().command({ hello: 1 })).setName);

test('the saved order itself belongs to the transaction', options, async (t) => {
  if (!(await hasTransactions())) return t.skip('this MongoDB is not a replica set');
  const id = `T-${crypto.randomUUID()}`;
  const work = async ({ session }) => {
    await orders.create(newOrder({ id }), { session });
    throw new Error('stopped');
  };
  await assert.rejects(mongoAtomically(work), /stopped/);
  assert.equal(await orders.get(id), null);
});

test('cancelling: if the stock cannot be returned nothing is cancelled, so the owner can try again', options, async () => {
  await newProduct('returned', 0);
  await newProduct('failing', 0);
  const id = `T-${crypto.randomUUID()}`;
  await orders.create(newOrder({ id, items: ['returned', 'failing'].map((slug) => ({ slug, name: slug, category: 'laptop', qty: 1 })) }));
  let fail = true;
  const flaky = { ...products, restoreStock: async (slug, ...rest) => { if (fail && slug === 'failing') throw new Error('no answer'); return products.restoreStock(slug, ...rest); } };
  const t = await startTestServer({ wrapProductRepository: () => flaky, wrapOrderRepository: () => orders, atomically: mongoAtomically });
  try {
    await t.login();
    const cancel = () => t.api('PATCH', `/api/orders/${id}/fulfilment`, { fulfilment: 'cancelled' });
    const first = await cancel();
    if (!(await hasTransactions())) {
      assert.deepEqual([first.status, first.body.stockNotReturned], [200, ['failing']], 'without transactions the owner is told');
      return;
    }
    assert.equal(first.status, 500);
    assert.deepEqual([(await orders.get(id)).fulfilment, await stockOf('returned')], ['open', 0]);
    fail = false;
    assert.equal((await cancel()).status, 200);
    assert.deepEqual([await stockOf('returned'), await stockOf('failing')], [1, 1]);
  } finally {
    await t.close();
  }
});

test('bringing a cancelled order back: once, with its stock, or not at all', options, async () => {
  await newProduct('back-a', 0);
  await newProduct('back-b', 0);
  const id = `T-${crypto.randomUUID()}`;
  await orders.create(newOrder({ id, items: ['back-a', 'back-b'].map((slug) => ({ slug, name: slug, category: 'laptop', qty: 1 })) }));
  const t = await startTestServer({ wrapProductRepository: () => products, wrapOrderRepository: () => orders, atomically: mongoAtomically });
  try {
    await t.login();
    const cancel = () => t.api('PATCH', `/api/orders/${id}/fulfilment`, { fulfilment: 'cancelled' });
    const back = () => t.api('POST', `/api/orders/${id}/uncancel`);
    await cancel();
    const answers = await Promise.all(Array.from({ length: 6 }, back));
    assert.deepEqual(answers.map((r) => r.status).sort(), [200, 409, 409, 409, 409, 409]);
    assert.deepEqual([(await orders.get(id)).cancelledAt, await stockOf('back-a'), await stockOf('back-b')], [null, 0, 0]);
    await cancel();
    await products.decrementStock('back-b', 1); // sold to someone else
    assert.equal((await back()).body.code, 'stock_changed');
    assert.deepEqual([(await orders.get(id)).fulfilment, await stockOf('back-a'), await stockOf('back-b')], ['cancelled', 1, 0]);
  } finally {
    await t.close();
  }
});

test('ready keeps its first time, ends with the order, and the summary counts what is open', options, async () => {
  const before = (await orders.summary()).open;
  const { id, createdAt } = await orders.create(newOrder());
  assert.deepEqual(await orders.summary(), { open: before + 1, newest: { id, createdAt } });
  const [first, second] = await Promise.all([orders.setReady(id, true), orders.setReady(id, true)]);
  assert.ok(first.readyAt);
  assert.equal(first.readyAt, second.readyAt);
  assert.equal((await orders.setReady(id, false)).readyAt, null);
  const day = new Date('2026-12-01T10:00:00Z');
  assert.equal((await orders.setFulfilment(id, 'done', { completedAt: day })).completedAt, day.toISOString());
  assert.equal(await orders.setReady(id, true), null);
  assert.equal((await orders.summary()).open, before);
});
