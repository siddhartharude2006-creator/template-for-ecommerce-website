/** Behaviour under test: Undo really puts things back: a cart line, and a product the owner deleted. */
import '../helpers/vite-stubs.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const data = {};
globalThis.localStorage = { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)), removeItem: (k) => delete data[k] };
globalThis.window = { dispatchEvent() {}, addEventListener() {} };
globalThis.testEnv = { VITE_API_BASE_URL: 'http://shop.test' };

/** The live shop: a map of products. */
const shop = new Map();
globalThis.fetch = async (url, { method = 'GET', body } = {}) => {
  const slug = new URL(url).pathname.split('/')[3];
  const answer = (status, json) => new Response(status === 204 ? null : JSON.stringify(json), { status });
  if (method === 'POST') {
    const product = JSON.parse(body);
    if (shop.has(product.slug)) return answer(409, { error: 'exists' });
    shop.set(product.slug, product);
    return answer(201, product);
  }
  if (method === 'DELETE') return shop.delete(slug) ? answer(204) : answer(404, { error: 'gone' });
  if (!slug) return answer(200, [...shop.values()]);
  return shop.has(slug) ? answer(200, shop.get(slug)) : answer(404, { error: 'gone' });
};

const { cart } = await import('../../services/cart.js');
const { deleteProduct, restoreProduct, syncFromBackend } = await import('../../services/admin/products.js');
const line = (slug, qty, price) => ({ slug, productId: slug, name: slug, qty, quantity: qty, price });

test('a removed cart line comes back in its place, with today’s price and stock', async () => {
  shop.set('b', { slug: 'b', name: 'b', category: 'laptop', price: 150, stock: 2 });
  for (const s of ['a', 'c']) shop.set(s, { slug: s, name: s, category: 'laptop', price: 100, stock: 9 });
  await cart.replace([line('a', 1, 100), line('b', 3, 100), line('c', 1, 100)]);
  const removed = await cart.remove('b');
  assert.deepEqual(cart.items.map((i) => i.slug), ['a', 'c']);
  const changes = await cart.restore(removed);
  assert.deepEqual(cart.items.map((i) => [i.slug, i.qty, i.price]), [['a', 1, 100], ['b', 2, 150], ['c', 1, 100]]);
  assert.equal(changes.length, 2, 'both changes are said');
  assert.deepEqual(await cart.restore(removed), [], 'a second Undo adds nothing');
  assert.equal(cart.items.length, 3);
  assert.equal(await cart.remove('ghost'), null);
});

test('a deleted product is back in the live shop as it was after the last sale', async () => {
  shop.clear();
  shop.set('x', { slug: 'x', name: 'X', category: 'laptop', price: 5, stock: 3 });
  await syncFromBackend();
  shop.get('x').stock = 2; // sold since the page was opened
  const removed = await deleteProduct('x');
  assert.equal(shop.size, 0);
  await restoreProduct(removed);
  assert.deepEqual([shop.get('x').name, shop.get('x').stock], ['X', 2]);
});

test('if the address was taken meanwhile, also on another device, both products stay', async () => {
  shop.clear();
  shop.set('x', { slug: 'x', name: 'Old', category: 'laptop', price: 5, stock: 3 });
  await syncFromBackend();
  const removed = await deleteProduct('x');
  shop.set('x', { slug: 'x', name: 'New', category: 'laptop', price: 9, stock: 1 });
  const back = await restoreProduct(removed);
  assert.equal(back.slug, 'x-2');
  assert.deepEqual([...shop.values()].map((p) => p.name), ['New', 'Old']);
});
