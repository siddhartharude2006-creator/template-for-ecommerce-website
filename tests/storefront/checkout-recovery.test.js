/**
 * Behaviour under test: what a customer is told when the cart no longer
 * matches the shop, when the connection drops, and that ordering again after
 * a lost answer reuses the same order key.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyLiveProducts } from '../../services/cartCheck.js';
import { awaitingKey, forgetOrderKey, orderKeyFor, setAwaitingAnswer, withoutOrdered } from '../../services/orderKey.js';
import { apiClient, connectionError } from '../../services/apiClient.js';

const line = (slug, over = {}) => ({ slug, name: slug.toUpperCase(), price: 1000, qty: 2, quantity: 2, image: 'i', ...over });
const live = (over = {}) => ({ name: 'HP', category: 'laptop', price: 1000, stock: 5, ...over });

test('sold-out lines leave the cart, short stock lowers the quantity, prices are updated, each in words', () => {
  const { items, messages } = applyLiveProducts(
    [line('gone'), line('sold'), line('short'), line('dear'), line('same'), line('unknown')],
    new Map([
      ['gone', null],
      ['sold', live({ name: 'Sold', stock: 0 })],
      ['short', live({ name: 'Short', stock: 1 })],
      ['dear', live({ name: 'Dear', price: 1500 })],
      ['same', live()],
    ])
  );
  assert.deepEqual(items.map((i) => [i.slug, i.qty, i.quantity, i.price]), [['short', 1, 1, 1000], ['dear', 2, 2, 1500], ['same', 2, 2, 1000], ['unknown', 2, 2, 1000]]);
  assert.equal(messages.length, 4);
  assert.match(messages[0], /^GONE has just sold out/);
  assert.match(messages[2], /Only 1 of Short.*from 2 to 1/);
  assert.match(messages[3], /Dear changed from ₹1,000 to ₹1,500/);
});

test('the order key survives a reload, but a different cart or a finished order gets a new one', () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  const first = orderKeyFor([line('a'), line('b')], storage);
  assert.match(first, /^IDEM-[0-9a-f]{32}$/);
  assert.equal(orderKeyFor([line('b'), line('a')], storage), first);
  assert.notEqual(orderKeyFor([line('a')], storage), first);
  const again = orderKeyFor([line('a')], storage);
  forgetOrderKey(storage);
  assert.notEqual(orderKeyFor([line('a')], storage), again);

  const key = orderKeyFor([line('a')], storage);
  assert.equal(awaitingKey(storage), '');
  setAwaitingAnswer(storage, true);
  assert.equal(awaitingKey(storage), key, 'to be settled first, whatever is in the cart now');
  assert.equal(orderKeyFor([line('a')], storage), key, 'still the same order');
  setAwaitingAnswer(storage, false);
  assert.equal(awaitingKey(storage), '');

  storage.setItem('laptop-shop-order-key', 'not json');
  assert.match(orderKeyFor([line('a')], storage), /^IDEM-/);
});

test('after an order turns out to have arrived, only what was added since stays in the cart', () => {
  const rest = withoutOrdered([line('a'), line('b', { qty: 3, quantity: 3 }), line('c')], { items: [{ slug: 'a', qty: 2 }, { slug: 'b', qty: 1 }] });
  assert.deepEqual(rest.map((i) => [i.slug, i.qty, i.quantity]), [['b', 2, 2], ['c', 2, 2]]);
});

test('a lost connection is explained in words instead of "Failed to fetch"', async (t) => {
  assert.equal(connectionError(new TypeError('Failed to fetch'), { offline: true }).code, 'offline');
  assert.equal(connectionError({ name: 'AbortError' }).code, 'timeout');
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(apiClient.getProduct('x'), (err) => err.code === 'network' && /Check your internet connection/.test(err.message));
});

test('a refusal keeps the server’s code and details, and an unreadable 502 page becomes a sentence', async (t) => {
  let response = new Response(JSON.stringify({ error: 'New total', code: 'price_changed', total: 5 }), { status: 409 });
  t.mock.method(globalThis, 'fetch', async () => response);
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null }, configurable: true, writable: true });
  await assert.rejects(apiClient.createOrder({}), (err) => err.code === 'price_changed' && err.data.total === 5 && err.status === 409);
  response = new Response('<html>Bad gateway</html>', { status: 502 });
  await assert.rejects(apiClient.listProducts(), /problem right now. Please try again/);
});
