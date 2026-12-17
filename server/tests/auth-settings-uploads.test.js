/**
 * Behaviour under test: admin login (valid/invalid/rate-limited/expired
 * tokens), that every write route rejects anonymous callers with 401, the
 * public-read / admin-write settings API (with validation), and photo
 * uploads (auth, type, magic-byte and size checks, cached public GET).
 * Modules: src/auth.js, src/routes/{products,settings,uploads}.js, src/app.js.
 * Existing tests: tests/products.routes.test.js (product CRUD only).
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, TEST_PASSWORD } from './helpers.js';
import { createAuth } from '../src/auth.js';

let t;
let api;

beforeEach(async () => {
  t = await startTestServer({
    products: [{ slug: 'a-laptop', name: 'A Laptop', category: 'laptop', price: 100, stock: 1 }],
  });
  api = t.api;
});
afterEach(async () => {
  await t.close();
});

const VALID_SETTINGS = () => ({
  shop: { name: 'Test Shop', phone: '+91 98765 43210', city: 'Pune', pincode: '411005' },
  delivery: { pinCodes: ['411001', '411002'], charge: 99 },
});

// ---------- login ----------

test('login with the right password returns a token that unlocks /me', async () => {
  const res = await t.login();
  assert.equal(res.status, 200);
  assert.ok(res.body.token && res.body.expiresAt > Date.now());
  const me = await api('GET', '/api/auth/me');
  assert.equal(me.status, 200);
});

test('login with a wrong password is 401 and counts down attempts', async () => {
  const res = await t.login('wrong-password');
  assert.equal(res.status, 401);
  assert.match(res.body.error, /4 attempt/);
});

test('five wrong passwords lock the IP out — even the right password gets 429', async () => {
  for (let i = 0; i < 5; i += 1) await t.login('nope-nope');
  const res = await t.login(TEST_PASSWORD);
  assert.equal(res.status, 429);
});

test('createAuth refuses a missing/short password or secret', () => {
  assert.throws(() => createAuth({ secret: 'x'.repeat(20) }), /ADMIN_PASSWORD/);
  assert.throws(() => createAuth({ password: 'short', secret: 'x'.repeat(20) }), /ADMIN_PASSWORD/);
  assert.throws(() => createAuth({ password: 'long-enough-password' }), /SESSION_SECRET/);
});

test('tokens expire, and tampered or garbage tokens are rejected', async () => {
  let clock = 1_000_000;
  const auth = createAuth({ password: 'long-enough-password', secret: 'x'.repeat(20), ttlMs: 1000, now: () => clock });
  const { token } = await auth.login('long-enough-password');
  assert.equal(auth.verifyToken(token), true);
  assert.equal(auth.verifyToken(`${token}x`), false, 'tampered signature');
  assert.equal(auth.verifyToken('not.a.token.at.all'), false);
  assert.equal(auth.verifyToken(undefined), false);
  const [payload] = token.split('.');
  assert.equal(auth.verifyToken(`${payload}.AAAA`), false, 'forged signature');
  clock += 1001;
  assert.equal(auth.verifyToken(token), false, 'expired');
});

// ---------- every write route needs the admin ----------

test('anonymous callers get 401 on every write route; reads stay public', async () => {
  const writes = [
    ['POST', '/api/products', { name: 'X', category: 'laptop', price: 1, stock: 1 }],
    ['PUT', '/api/products/a-laptop', { price: 5 }],
    ['PATCH', '/api/products/a-laptop/stock', { stock: 3 }],
    ['DELETE', '/api/products/a-laptop'],
    ['PUT', '/api/settings', VALID_SETTINGS()],
    ['POST', '/api/uploads', { dataUrl: 'data:image/webp;base64,AAAA' }],
  ];
  for (const [method, path, body] of writes) {
    const res = await api(method, path, body);
    assert.equal(res.status, 401, `${method} ${path}`);
  }
  assert.equal((await api('GET', '/api/products')).status, 200);
  assert.equal((await api('GET', '/api/settings')).status, 204);

  // and nothing was changed by the rejected calls
  const list = await api('GET', '/api/products');
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].price, 100);
});

test('a bad token is treated like no token', async () => {
  const res = await api('DELETE', '/api/products/a-laptop', undefined, { token: 'forged.token' });
  assert.equal(res.status, 401);
});

// ---------- settings ----------

test('GET /api/settings is 204 until the admin saves something', async () => {
  const res = await api('GET', '/api/settings');
  assert.equal(res.status, 204);
});

test('admin saves settings; the public can then read them, normalized', async () => {
  await t.login();
  const put = await api('PUT', '/api/settings', VALID_SETTINGS());
  assert.equal(put.status, 200);
  assert.equal(put.body.shop.name, 'Test Shop');
  assert.deepEqual(put.body.delivery.pinCodes, ['411001', '411002']);

  const anon = await api('GET', '/api/settings', undefined, { token: null });
  assert.equal(anon.status, 200);
  assert.equal(anon.body.shop.city, 'Pune');
  assert.equal(anon.body.shop.hours.sunday, 'Closed', 'defaults filled in');
});

test('settings with invalid values are rejected with per-field errors and not stored', async () => {
  await t.login();
  const bad = VALID_SETTINGS();
  bad.shop.pincode = '41100';
  bad.shop.email = 'not-an-email';
  bad.delivery.pinCodes = ['411001', 'abc123'];
  const res = await api('PUT', '/api/settings', bad);
  assert.equal(res.status, 400);
  assert.ok(res.body.errors['shop.pincode']);
  assert.ok(res.body.errors['shop.email']);
  assert.ok(res.body.errors['delivery.pinCodes']);
  assert.equal((await api('GET', '/api/settings')).status, 204);
});

test('settings values are stored as data, never executed (HTML in a name stays text)', async () => {
  await t.login();
  const s = VALID_SETTINGS();
  s.shop.name = '<img src=x onerror=alert(1)>';
  const res = await api('PUT', '/api/settings', s);
  assert.equal(res.status, 200);
  assert.equal(res.body.shop.name, '<img src=x onerror=alert(1)>');
});

// ---------- uploads ----------

// Smallest valid-looking WebP header: RIFF....WEBP
const webpDataUrl = (extraBytes = 0) =>
  `data:image/webp;base64,${Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 '), Buffer.alloc(extraBytes)]).toString('base64')}`;

test('admin uploads a photo and anyone can fetch it, cached for a year', async () => {
  await t.login();
  const up = await api('POST', '/api/uploads', { dataUrl: webpDataUrl() });
  assert.equal(up.status, 201);
  assert.match(up.body.url, /^\/api\/uploads\/\w+$/);

  const res = await api('GET', up.body.url, undefined, { token: null, raw: true });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/webp');
  assert.match(res.headers.get('cache-control'), /immutable/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('uploads reject non-images, mislabelled files, oversize photos and unknown ids', async () => {
  await t.login();
  const html = `data:text/html;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`;
  assert.equal((await api('POST', '/api/uploads', { dataUrl: html })).status, 400);

  const fakeWebp = `data:image/webp;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`;
  const mislabelled = await api('POST', '/api/uploads', { dataUrl: fakeWebp });
  assert.equal(mislabelled.status, 400);
  assert.match(mislabelled.body.error, /do not match/);

  const big = await api('POST', '/api/uploads', { dataUrl: webpDataUrl(450 * 1024) });
  assert.equal(big.status, 400);
  assert.match(big.body.error, /too large/);

  assert.equal((await api('POST', '/api/uploads', {})).status, 400);
  assert.equal((await api('GET', '/api/uploads/nope', undefined, { token: null })).status, 404);
});

test('malformed JSON is a 400, not a 500', async () => {
  const res = await fetch(`${t.baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not json',
  });
  assert.equal(res.status, 400);
});

test('lockout state lives in an injected store, so it survives across serverless instances', async () => {
  const rows = new Map();
  const attemptStore = {
    get: async (ip) => rows.get(ip) || null,
    set: async (ip, entry) => void rows.set(ip, { ...entry }),
    delete: async (ip) => void rows.delete(ip),
  };
  const opts = { password: 'long-enough-password', secret: 'x'.repeat(20), attemptStore };
  const first = createAuth(opts);
  for (let i = 0; i < 5; i += 1) await first.login('wrong-wrong', '9.9.9.9');
  const second = createAuth(opts); // a "cold start" instance sharing only the store
  const res = await second.login('long-enough-password', '9.9.9.9');
  assert.equal(res.ok, false);
  assert.equal(res.status, 429);
  assert.equal((await second.login('long-enough-password', '1.1.1.1')).ok, true, 'other IPs unaffected');
});
