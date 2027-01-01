/**
 * Behaviour under test: a customer reads where the order is in plain words,
 * and a removal from the cart or wishlist can be undone without losing today's
 * price and stock.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describeOrder, orderSteps, progressHtml, warrantyText } from '../../services/orderStatus.js';
import { latestStatus } from '../../services/orderRefresh.js';

const read = (path) => fs.readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const AT = '2026-12-31T06:30:00Z';
const order = (over = {}) => ({ id: 'ORD-1', deliveryMethod: 'pickup', fulfilment: 'open', createdAt: AT, readyAt: null, completedAt: null, items: [], ...over });

test('each state has its own word for pickup and delivery', () => {
  const label = (over) => describeOrder(order(over)).label;
  assert.equal(label(), 'Order received');
  assert.equal(label({ readyAt: AT }), 'Ready to collect');
  assert.equal(label({ readyAt: AT, deliveryMethod: 'delivery' }), 'On its way');
  assert.equal(label({ fulfilment: 'done', completedAt: AT }), 'Collected');
  assert.equal(label({ fulfilment: 'done', completedAt: AT, deliveryMethod: 'delivery' }), 'Delivered');
  assert.equal(label({ fulfilment: 'cancelled', readyAt: AT }), 'Cancelled');
});

test('an order that never reached a live shop does not claim that the shop has it', () => {
  const local = order({ fulfilment: undefined });
  assert.equal(describeOrder(local).key, 'local');
  assert.doesNotMatch(progressHtml(local), /The shop has|<ol/);
});

test('the browser asks with the secret key, keeps what it can\'t check, and takes only the state', async () => {
  const asked = [];
  const list = [order({ id: 'A', idempotencyKey: 'ka', customer: { name: 'Asha' } }), order({ id: 'B', idempotencyKey: 'kb' }), order({ id: 'C' }), order({ id: 'D', idempotencyKey: 'kd' })];
  const fresh = await latestStatus(list, async (key) => {
    asked.push(key);
    if (key === 'kd') throw new Error('offline');
    return key === 'ka' ? { ...order({ id: 'A', fulfilment: 'done', completedAt: AT }), customer: { name: 'Removed' } } : null;
  });
  assert.deepEqual(asked, ['ka', 'kb', 'kd']);
  assert.deepEqual(fresh.map((o) => [o.id, o.fulfilment, o.customer.name]), [['A', 'done', 'Asha']]);
});

test('the steps show what is over, where it is now, and never a date for a step not reached', () => {
  assert.deepEqual(orderSteps(order()).map((s) => s.state), ['now', 'next', 'next']);
  const ready = orderSteps(order({ readyAt: AT }));
  assert.deepEqual(ready.map((s) => s.state), ['done', 'now', 'next']);
  assert.ok(ready[1].at && !ready[2].at);
  assert.deepEqual(orderSteps(order({ fulfilment: 'done', completedAt: AT })).map((s) => s.state), ['done', 'done', 'done'], 'also when nobody pressed Ready');
  assert.match(progressHtml(order({ readyAt: AT })), /aria-current="step"/);
  assert.doesNotMatch(progressHtml(order({ fulfilment: 'cancelled' })), /<ol/);
});

test('the warranty date appears only once the laptop was handed over', () => {
  const item = { warrantyMonths: 6 };
  assert.equal(warrantyText(order(), item), '');
  assert.match(warrantyText(order({ fulfilment: 'done', completedAt: new Date().toISOString() }), item), /^Warranty until /);
  assert.match(warrantyText(order({ fulfilment: 'done', completedAt: '2020-01-01T06:30:00Z' }), item), /^Warranty ended /);
});

test('the phone number never goes into an address, and the answer is never beside an error', () => {
  const page = read('pages/track-order.html');
  assert.doesNotMatch(page, /get\('phone'\)|phone=/);
  assert.match(page, /catch \(err\) \{\s*el\('track-result'\)\.hidden = true/);
});

test('the wishlist goes back to the order it had, with what was saved since', async () => {
  const data = {};
  globalThis.localStorage = { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v), removeItem: (k) => delete data[k] };
  globalThis.window = { dispatchEvent() {} };
  const { wishlist } = await import('../../services/wishlist.js');
  ['a', 'b', 'c'].forEach((s) => wishlist.add(s));
  const before = wishlist.getAll();
  wishlist.remove('a');
  wishlist.clear();
  wishlist.add('d');
  assert.deepEqual(wishlist.restore(before), ['a', 'b', 'c', 'd']);
});

test('the cart offers Undo inside the drawer, and a restored line is checked again', () => {
  assert.match(read('components/cart-drawer/cart-drawer.js'), /offerUndo\(await cart\.remove\(/);
  const cart = read('services/cart.js');
  assert.match(cart, /async restore\([\s\S]{0,420}return this\.refresh\(\);/);
});
