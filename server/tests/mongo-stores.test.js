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
import { MAX_PER_KIND } from '../src/problems.js';
import { pingDatabase } from '../src/health.js';

const uri = process.env.MONGODB_TEST_URI;
const options = { skip: uri ? false : 'MONGODB_TEST_URI is not set' };

before(async () => {
  if (uri) await mongoose.connect(uri, { dbName: `test_${crypto.randomBytes(6).toString('hex')}` });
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
