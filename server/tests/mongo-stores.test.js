/**
 * Behaviour under test: the MongoDB limiter and sign-in history against a real
 * MongoDB, because a fake can't prove that their updates are atomic.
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

test('both collections clean themselves up', options, async () => {
  for (const [name, seconds] of [['RateLimit', 0], ['SignIn', 30 * 24 * 60 * 60]]) {
    const model = mongoose.model(name);
    await model.init();
    const indexes = await model.collection.indexes();
    assert.ok(indexes.some((i) => i.expireAfterSeconds === seconds), name);
  }
});
