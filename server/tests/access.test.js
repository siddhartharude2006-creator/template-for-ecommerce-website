/**
 * Behaviour under test: who may read and change each kind of data (the job
 * "row level security" does in other databases). Every API route is listed
 * here as public or admin-only, and the list is compared with the real
 * router, so a new route fails this test until someone decides who may use it.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, TEST_PASSWORD, TEST_SECRET } from './helpers.js';
import { createAuth } from '../src/auth.js';

const PUBLIC = [
  'GET /health',
  'POST /api/auth/login',
  'GET /api/products/',
  'GET /api/products/:slug',
  'GET /api/settings/',
  'GET /api/uploads/:id',
  'POST /api/orders/',
  'POST /api/orders/check',
  'POST /api/orders/track',
  'POST /api/problems/',
  'GET /api/reviews/',
];
const ADMIN = [
  'GET /api/auth/me',
  'GET /api/auth/sign-ins',
  'POST /api/auth/two-factor/new-key',
  'POST /api/auth/two-factor/test',
  'POST /api/products/',
  'PUT /api/products/:slug',
  'PATCH /api/products/:slug/stock',
  'DELETE /api/products/:slug',
  'PUT /api/settings/',
  'POST /api/uploads/',
  'GET /api/orders/',
  'GET /api/orders/summary',
  'PATCH /api/orders/:id/ready',
  'POST /api/orders/:id/uncancel',
  'PATCH /api/orders/:id/fulfilment',
  'PATCH /api/orders/:id/details',
  'POST /api/orders/:id/erase-customer',
  'GET /api/problems/',
  'DELETE /api/problems/',
  'GET /api/reviews/all',
  'POST /api/reviews/',
  'PUT /api/reviews/:id',
  'DELETE /api/reviews/:id',
];

let t;
let orderId;
const CUSTOMER = { name: 'Asha Private', phone: '9876543210', email: 'asha.private@example.com' };

before(async () => {
  t = await startTestServer({ products: [{ slug: 'a-mouse', name: 'A Mouse', category: 'accessory', price: 500, stock: 5 }] });
  const order = { customer: CUSTOMER, deliveryMethod: 'pickup', paymentMethod: 'contact-owner', items: [{ slug: 'a-mouse', qty: 1 }] };
  orderId = (await t.api('POST', '/api/orders', order)).body.id;
});
after(() => t.close());

const call = (route, token) => {
  const [method, path] = route.split(' ');
  const url = path.replace(':slug', 'a-mouse').replace(':id', orderId);
  return t.api(method, url, method === 'GET' || method === 'DELETE' ? undefined : {}, { token });
};

/** Every "METHOD /path" the Express app answers. */
function realRoutes(app) {
  const mounts = ['/api/auth', '/api/products', '/api/settings', '/api/uploads', '/api/orders', '/api/problems', '/api/reviews'];
  const found = [];
  const add = (prefix, { route }) => Object.keys(route.methods).forEach((m) => found.push(`${m.toUpperCase()} ${prefix}${route.path}`));
  for (const layer of app._router.stack) {
    if (layer.route) add('', layer);
    if (layer.name !== 'router') continue;
    const prefix = mounts.find((m) => layer.regexp.test(m));
    assert.ok(prefix, `unknown router ${layer.regexp}: add it to this test`);
    layer.handle.stack.filter((l) => l.route).forEach((l) => add(prefix, l));
  }
  return found.sort();
}

test('every API route is listed here as public or admin-only', () => {
  assert.deepEqual(realRoutes(t.app), [...PUBLIC, ...ADMIN].sort());
});

test('admin-only routes refuse a missing, forged, expired or outdated login, and leak nothing', async () => {
  const signIn = async (options) =>
    (await createAuth({ password: TEST_PASSWORD, secret: TEST_SECRET, ...options }).login(options.password || TEST_PASSWORD, '1.1.1.1')).token;
  const tokens = {
    missing: null,
    forged: await signIn({ secret: 'some-other-secret-123' }),
    expired: await signIn({ ttlMs: -1 }),
    'from an old password': await signIn({ password: 'the-previous-password' }),
  };
  for (const route of ADMIN) {
    for (const [name, token] of Object.entries(tokens)) {
      const res = await call(route, token);
      assert.equal(res.status, 401, `${route} with a login that is ${name}`);
      assert.deepEqual(Object.keys(res.body), ['error']);
    }
  }
  assert.equal((await t.api('GET', '/api/products/a-mouse')).body.stock, 4, 'nothing was changed');
});

test('public routes work without a login and never show customer details', async () => {
  for (const route of PUBLIC) {
    const res = await call(route, null);
    // Logging in without a password is a 401 too, but it is the login that says so.
    if (route !== 'POST /api/auth/login') assert.notEqual(res.status, 401, route);
    const text = JSON.stringify(res.body);
    for (const detail of Object.values(CUSTOMER)) assert.ok(!text.includes(detail), `${route} shows ${detail}`);
  }
});

test('the admin can use every admin-only route', async () => {
  await t.login();
  for (const route of ADMIN.filter((r) => !r.startsWith('DELETE'))) {
    assert.notEqual((await call(route)).status, 401, route);
  }
  assert.equal((await t.api('GET', '/api/orders')).body[0].customer.name, CUSTOMER.name);
});
