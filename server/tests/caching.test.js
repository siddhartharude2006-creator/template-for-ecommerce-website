/** What Netlify's CDN may keep (src/routes/{products,uploads}.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

const webp = `data:image/webp;base64,${Buffer.from('RIFF\0\0\0\0WEBPVP8 ').toString('base64')}`;
const products = [{ slug: 'hp', name: 'HP', category: 'laptop', price: 1, stock: 1 }];

test('the public product list is kept for a minute by the CDN only', async (t) => {
  const { api, baseUrl, close } = await startTestServer({ products });
  t.after(close);
  const res = await api('GET', '/api/products?category=laptop');
  assert.equal(res.headers.get('netlify-cdn-cache-control'), 'public, max-age=60');
  assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  assert.equal(res.headers.get('netlify-vary'), 'query,header=Origin');

  const other = await fetch(`${baseUrl}/api/products`, { headers: { Origin: 'https://other.test' } });
  assert.equal(other.headers.get('netlify-cdn-cache-control'), null);
});

test('the admin list is never a CDN copy, and `fresh` is not a filter', async (t) => {
  const { api, close } = await startTestServer({ products });
  t.after(close);
  const res = await api('GET', '/api/products?fresh=1');
  assert.equal(res.headers.get('netlify-cdn-cache-control'), null);
  assert.equal(res.body.length, 1);
});

test('single products and errors are not kept', async (t) => {
  const { api, close } = await startTestServer({ products });
  t.after(close);
  for (const path of ['/api/products/hp', '/api/products/none', '/api/products?brand=a&brand=b', '/api/uploads/none']) {
    assert.equal((await api('GET', path)).headers.get('netlify-cdn-cache-control'), null, path);
  }
});

test('a photo is kept by the CDN, so it is read from the database once', async (t) => {
  const { api, login, close } = await startTestServer();
  t.after(close);
  await login();
  const up = await api('POST', '/api/uploads', { dataUrl: webp });
  const res = await api('GET', up.body.url, undefined, { raw: true });
  assert.match(res.headers.get('netlify-cdn-cache-control'), /durable, max-age=31536000/);
});
