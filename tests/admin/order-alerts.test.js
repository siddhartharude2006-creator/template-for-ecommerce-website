/** Behaviour under test: the owner is told about a new order once, and not about ones already seen. */
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { hasNewOrder, markOrdersSeen, notificationsOn, switchNotifications, timeAgo, watchOrders } from '../../services/admin/orderAlerts.js';
import { readyOnWhatsappUrl } from '../../services/admin/orderContact.js';

let data;
beforeEach(() => {
  data = {};
  globalThis.localStorage = { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)) };
  delete globalThis.Notification;
});
const summary = (createdAt, id = 'O1') => ({ open: 1, newest: { id, createdAt } });
const page = () => ({ visibilityState: 'visible', addEventListener() {} });
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

test('an order is new until the Orders page has shown it', () => {
  assert.equal(hasNewOrder(summary('2026-01-02T00:00:00Z')), true);
  markOrdersSeen('2026-01-02T00:00:00Z');
  assert.equal(hasNewOrder(summary('2026-01-02T00:00:00Z')), false);
  assert.equal(hasNewOrder(summary('2026-01-02T00:00:01Z')), true);
  markOrdersSeen('2025-01-01T00:00:00Z');
  assert.equal(hasNewOrder(summary('2026-01-02T00:00:00Z')), false, 'an older list does not make it new again');
  assert.equal(hasNewOrder({ open: 0, newest: null }), false);
});

test('a check asked for while one is running is made afterwards', async () => {
  const seen = [];
  let calls = 0;
  const { check } = watchOrders({ doc: page(), getSummary: async () => (calls += 1, summary('2026-01-02T00:00:00Z')), onChange: (s) => seen.push(s.isNew) });
  markOrdersSeen('2026-01-03T00:00:00Z');
  check();
  await settle();
  assert.equal(calls, 2);
  assert.equal(seen.at(-1), false);
});

test('an ended login stops the questions; a lost connection does not', async () => {
  let calls = 0;
  const failing = (status) => async () => { calls += 1; throw Object.assign(new Error('x'), { status }); };
  const gone = watchOrders({ doc: page(), getSummary: failing(401), onChange() {} });
  await settle();
  await gone.check();
  assert.equal(calls, 1);
  const offline = watchOrders({ doc: page(), getSummary: failing(undefined), onChange() {} });
  await settle();
  await offline.check();
  assert.equal(calls, 3);
});

test('notifications: only when allowed, once per order, and phones get a sentence instead of an error', async () => {
  await assert.rejects(switchNotifications(true), /cannot show notifications/);
  globalThis.Notification = class { constructor() { throw new TypeError('Illegal constructor'); } static permission = 'granted'; static requestPermission = async () => 'granted'; };
  await assert.rejects(switchNotifications(true), /phone or browser cannot/);
  assert.equal(notificationsOn(), false);
  const shown = [];
  globalThis.Notification = class { constructor(title) { shown.push(title); } static permission = 'granted'; static requestPermission = async () => 'granted'; };
  await switchNotifications(true);
  const { check } = watchOrders({ doc: page(), getSummary: async () => summary('2026-01-02T00:00:00Z'), onChange() {} });
  await settle();
  await check();
  assert.deepEqual(shown, ['Order notifications are on', 'New order']);
});

test('times are said in words', () => {
  const now = Date.parse('2026-01-02T12:00:00Z');
  for (const [at, words] of [['2026-01-02T11:59:40Z', 'just now'], ['2026-01-02T11:59:00Z', '1 minute ago'], ['2026-01-02T09:00:00Z', '3 hours ago'], ['2025-12-31T12:00:00Z', '2 days ago']]) assert.equal(timeAgo(at, now), words);
});

test('the "ready" message says where, when, how much and where to follow the order', () => {
  const order = { id: 'ORD-9', deliveryMethod: 'pickup', customer: { name: 'Asha', phone: '98765 43210' }, items: [{ name: 'Dell & Co', qty: 1 }], total: 20000 };
  const shop = { name: 'Shop', address: '1 Road', city: 'Pune', hours: { weekdays: '10 AM - 8 PM', sunday: 'Closed' }, siteUrl: 'https://shop.example' };
  const text = (o) => new URL(readyOnWhatsappUrl(o, shop)).searchParams.get('text');
  assert.match(text(order), /ready to collect at 1 Road, Pune\. We are open Mon–Fri 10 AM - 8 PM, Sun Closed\. Please pay ₹20,000/);
  assert.match(text(order), /https:\/\/shop\.example\/track-order\.html\?id=ORD-9$/);
  assert.match(text({ ...order, deliveryMethod: 'delivery' }), /on its way to you/);
});
