/**
 * Behaviour under test: the full HTTP contract of the product API
 * (server/src/app.js + server/src/routes/products.js) — list/filter,
 * get-by-slug, create (with validation + duplicate-slug), update,
 * stock patch, and delete. Uses tests/fakeProductRepository.js instead of
 * a real MongoDB so this runs anywhere with `npm test`, no DB required.
 * No other test file exists for this backend yet — this is the first.
 * Run with: cd server && npm test (or: node --test tests/*.test.js)
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createFakeProductRepository } from './fakeProductRepository.js';

const SEED = [
  {
    slug: 'dell-latitude-5320',
    name: 'Dell Latitude 5320',
    category: 'laptop',
    brand: 'Dell',
    price: 30500,
    stock: 2,
    featured: true,
    specifications: { ram: '16 GB DDR4' },
  },
  {
    slug: 'hp-usb-c-hub',
    name: 'HP USB-C Hub',
    category: 'accessory',
    brand: 'HP',
    price: 1200,
    stock: 10,
    featured: false,
    specifications: {},
  },
];

let server;
let baseUrl;

// A fresh repository + app + listening server for every test, so no test
// can leak state (a create/update/delete) into the next one.
beforeEach(async () => {
  const repository = createFakeProductRepository(SEED);
  const app = createApp(repository);
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function api(method, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  const text = await res.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }
  return { status: res.status, body: json };
}

test('GET /health responds ok', async () => {
  const res = await api('GET', '/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

test('GET /api/products lists all seeded products', async () => {
  const res = await api('GET', '/api/products');
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 2);
  assert.ok(res.body.some((p) => p.slug === 'dell-latitude-5320'));
});

test('GET /api/products?category=laptop filters by category', async () => {
  const res = await api('GET', '/api/products?category=laptop');
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].slug, 'dell-latitude-5320');
});

test('GET /api/products?featured=true filters by featured', async () => {
  const res = await api('GET', '/api/products?featured=true');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((p) => p.slug), ['dell-latitude-5320']);
});

test('GET /api/products/:slug returns the product', async () => {
  const res = await api('GET', '/api/products/hp-usb-c-hub');
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'HP USB-C Hub');
});

test('GET /api/products/:slug 404s for an unknown slug', async () => {
  const res = await api('GET', '/api/products/does-not-exist');
  assert.equal(res.status, 404);
  assert.match(res.body.error, /not found/);
});

test('POST /api/products creates a new product (owner adds a laptop)', async () => {
  const res = await api('POST', '/api/products', {
    name: 'Lenovo ThinkPad T14',
    category: 'laptop',
    brand: 'Lenovo',
    price: 42000,
    stock: 3,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.slug, 'lenovo-thinkpad-t14');
  assert.equal(res.body.price, 42000);

  const list = await api('GET', '/api/products');
  assert.equal(list.body.length, 3);
});

test('POST /api/products rejects missing required fields', async () => {
  const res = await api('POST', '/api/products', { price: 100 });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.name);
  assert.ok(res.body.errors.category);
});

test('POST /api/products rejects a duplicate slug', async () => {
  const res = await api('POST', '/api/products', {
    slug: 'dell-latitude-5320',
    name: 'Dell Latitude 5320 (dup)',
    category: 'laptop',
    price: 1,
    stock: 1,
  });
  assert.equal(res.status, 409);
});

test('PUT /api/products/:slug updates a product', async () => {
  const res = await api('PUT', '/api/products/dell-latitude-5320', { price: 27999 });
  assert.equal(res.status, 200);
  assert.equal(res.body.price, 27999);
});

test('PUT /api/products/:slug 404s for an unknown slug', async () => {
  const res = await api('PUT', '/api/products/nope', { price: 100 });
  assert.equal(res.status, 404);
});

test('PATCH /api/products/:slug/stock updates stock only', async () => {
  const res = await api('PATCH', '/api/products/hp-usb-c-hub/stock', { stock: 25 });
  assert.equal(res.status, 200);
  assert.equal(res.body.stock, 25);
});

test('PATCH .../stock rejects a negative value', async () => {
  const res = await api('PATCH', '/api/products/hp-usb-c-hub/stock', { stock: -5 });
  assert.equal(res.status, 400);
});

test('DELETE /api/products/:slug removes it', async () => {
  const del = await api('DELETE', '/api/products/hp-usb-c-hub');
  assert.equal(del.status, 204);

  const get = await api('GET', '/api/products/hp-usb-c-hub');
  assert.equal(get.status, 404);
});

test('DELETE /api/products/:slug 404s for an unknown slug', async () => {
  const res = await api('DELETE', '/api/products/nope');
  assert.equal(res.status, 404);
});
