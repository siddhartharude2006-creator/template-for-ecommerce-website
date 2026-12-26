/**
 * Behaviour under test: the error log (src/problems.js, src/routes/problems.js)
 * and the error answers of the API. Nothing personal may be stored, a flood of
 * fake reports must stay small, and a failed request must be explained.
 */
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryProblemStore, createProblemLog, isDatabaseDown, MAX_PER_KIND, routeName, scrub } from '../src/problems.js';
import { startTestServer } from './helpers.js';

let t;
afterEach(async () => {
  await t?.close();
  t = null;
});
const failing = (error) => (repo) => ({ ...repo, list: async () => { throw error; } });
const named = (name, message = 'x') => Object.assign(new Error(message), { name });

test('scrub removes everything that could identify a customer or open a door, and keeps the fault', () => {
  const dirty =
    'Order failed: Cast to Number failed for value "Asha Private" at \'customer.name\' asha@example.com +91 98765 43210 411001 mongodb+srv://u:p@h/db ' +
    "'Asha Private' `Asha Private` eyJhbGciOiJIUzI1NiIsInR5cCI6 \r\nFAKE LOG LINE";
  const clean = scrub(dirty, 1000);
  for (const secret of ['Asha', 'asha@', '98765', '411001', 'mongodb', 'eyJ', '\n']) assert.ok(!clean.includes(secret), `${secret} in ${clean}`);
  assert.match(clean, /Cast to Number failed for value "…" at 'customer\.name'/);
  assert.equal(scrub("Cannot read properties of undefined (reading 'price')"), "Cannot read properties of undefined (reading 'price')");
  assert.ok(!scrub('value "Asha Private').includes('Asha'), 'a quote cut off in the middle');
  for (const phone of ['98765.43210', '+91.98765.43210', '98765/43210', '98765\u201343210', '98765\u201143210', '(+91) 98765 - 43210', '९८७६५४३२१०']) {
    assert.doesNotMatch(scrub(`Path \`phone\` is invalid (${phone}).`), /\p{Nd}/u, phone);
  }
  for (const text of ['value "{ first: "Asha D\'Souza" }" (type Object)', 'near "Cafe "Asha" x"', "duplicate 'Asha'", '“Asha Patil”', '‘Asha’', 'asha%40example.com']) {
    assert.doesNotMatch(scrub(text), /asha|souza/i, text);
  }
  assert.match(scrub('MongooseServerSelectionError: connect failed'), /^MongooseServerSelectionError/);
});

test('the route is recorded without whose order it was', () => {
  assert.equal(routeName('PATCH', '/api/orders/ORD-20261227-ABC123/fulfilment?x=1'), 'PATCH /api/orders/…/fulfilment');
  assert.equal(routeName('POST', '/api/auth/login'), 'POST /api/auth/login');
});

test('a server fault gives the customer a code that the owner finds in the list, and leaks nothing', async () => {
  t = await startTestServer({ wrapProductRepository: failing(new Error('secret detail about asha@example.com')) });
  const first = await t.api('GET', '/api/products');
  await t.api('GET', '/api/products');
  assert.equal(first.status, 500);
  assert.match(first.body.error, new RegExp(`Please try again.*${first.body.ref}`));
  assert.ok(!JSON.stringify(first.body).includes('secret detail'));

  assert.equal((await t.api('GET', '/api/problems')).status, 401);
  await t.login();
  const { body: list } = await t.api('GET', '/api/problems');
  assert.equal(list.length, 1);
  assert.equal(list[0].code, first.body.ref);
  assert.equal(list[0].count, 2);
  assert.equal(list[0].message, 'Error: secret detail about [email]');
  assert.equal((await t.api('DELETE', '/api/problems')).status, 204);
  assert.deepEqual((await t.api('GET', '/api/problems')).body, []);
});

test('an unreachable database is a 503 that says when to retry', async () => {
  t = await startTestServer({ wrapProductRepository: failing(named('MongoServerSelectionError', 'connect ECONNREFUSED 10.0.0.1')) });
  const res = await t.api('GET', '/api/products');
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('retry-after'), '30');
  assert.deepEqual(Object.keys(res.body).sort(), ['code', 'error']);
  assert.match(res.body.error, /try again in a minute/);
  assert.equal(isDatabaseDown(new Error('Operation `orders.findOne()` buffering timed out after 10000ms')), true);
  assert.equal(isDatabaseDown(new TypeError('x is not a function')), false);
});

test('a request that cannot be read is the sender’s fault (4xx), and is not logged as a problem', async () => {
  t = await startTestServer();
  assert.equal((await t.api('GET', '/api/products/%E0%A4%A')).status, 400);
  const charset = await fetch(`${t.baseUrl}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=nope' }, body: '{}' });
  assert.equal(charset.status, 415);
  assert.match((await charset.json()).error, /could not be read/);
  await t.login();
  assert.deepEqual((await t.api('GET', '/api/problems')).body, []);
});

test('a browser report is stored without address, query or full browser string', async () => {
  t = await startTestServer();
  const res = await fetch(`${t.baseUrl}/api/problems`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/XYZ) Chrome/131.0 Mobile' },
    body: JSON.stringify({
      message: 'TypeError: x is null for asha@example.com',
      page: '/checkout.html?phone=9876543210',
      source: 'https://shop.example/assets/checkout-a1.js?token=abc',
      line: 12,
      column: 5,
      extra: 'ignored',
    }),
  });
  assert.equal(res.status, 204);
  await t.login();
  const [{ firstAt, lastAt, code, ...row }] = (await t.api('GET', '/api/problems')).body;
  assert.ok(firstAt && lastAt && code);
  assert.deepEqual(row, {
    kind: 'browser',
    message: 'TypeError: x is null for [email]',
    where: '/checkout.html',
    source: 'checkout-a1.js:12:5',
    device: 'Chrome on Android',
    count: 1,
  });
});

test('odd reports are refused or cleaned, never a server error', async () => {
  t = await startTestServer();
  for (const body of [{}, { message: '' }, { message: { a: 1 } }, { message: 5 }, [], { message: '\n ' }]) {
    assert.equal((await t.api('POST', '/api/problems', body)).status, 400, JSON.stringify(body));
  }
  const odd = { message: 'x', page: 'javascript:alert(1)', source: ['a'], line: 'NaN', column: -1 };
  assert.equal((await t.api('POST', '/api/problems', odd)).status, 204);
  await t.login();
  const [row] = (await t.api('GET', '/api/problems')).body;
  assert.equal(row.where, '/');
  assert.equal(row.source, '');
});

test('one visitor can send 20 reports an hour, and does not use up the total for others', async () => {
  const keys = [];
  const { createMemoryRateLimiter } = await import('../src/rateLimit.js');
  const real = createMemoryRateLimiter();
  t = await startTestServer({ limiter: { ...real, hit: (key, o) => (keys.push(key), real.hit(key, o)) } });
  const codes = [];
  for (let i = 0; i < 25; i += 1) codes.push((await t.api('POST', '/api/problems', { message: `fault ${'x'.repeat(i)}` })).status);
  assert.deepEqual(codes, [...Array(20).fill(204), ...Array(5).fill(429)]);
  assert.equal(keys.filter((k) => k === 'problem-all').length, 20);
});

test('a flood of different browser reports cannot push out server problems', async () => {
  const store = createMemoryProblemStore();
  await store.add({ kind: 'server', code: 'REAL', at: 1 });
  for (let i = 0; i < MAX_PER_KIND + 50; i += 1) await store.add({ kind: 'browser', code: `B${i}`, at: 10 + i });
  const rows = await store.list();
  assert.equal(rows.length, MAX_PER_KIND + 1);
  assert.ok(rows.some((r) => r.code === 'REAL'));
});

test('a log that cannot be written does not hold up the request, and is written later', async () => {
  const real = createMemoryProblemStore();
  let down = true;
  let stuck = false;
  const add = (p) => (stuck ? new Promise(() => {}) : down ? Promise.reject(new Error('down')) : real.add(p));
  const log = createProblemLog({ ...real, add }, { timeoutMs: 20 });
  await log.record({ kind: 'server', code: 'A' });
  stuck = true;
  await log.record({ kind: 'server', code: 'A' }); // must not wait for ever
  log.hold({ kind: 'server', code: 'B' });
  await log.flush();
  assert.deepEqual(await real.list(), []);
  stuck = false;
  down = false;
  await log.flush();
  await log.flush();
  assert.deepEqual((await real.list()).map((r) => [r.code, r.count]).sort(), [['A', 2], ['B', 1]]);
});
