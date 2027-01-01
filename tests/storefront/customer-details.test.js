/**
 * Behaviour under test: a customer's details are kept in this browser without
 * a password, old browser-only accounts are carried over and their password
 * hashes deleted, and checkout never overwrites what the customer typed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkoutPrefill, customerDetails } from '../../services/customerDetails.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

const DETAILS = 'laptop-shop-my-details';
const USERS = 'laptop-shop-users';
const SESSION = 'laptop-shop-user-session';
const PIN = 'laptop-shop-delivery-pin';
const DRAFT = 'laptop-shop-checkout-draft';

const asha = { name: 'Asha', phone: '9876543210', email: 'asha@example.com', address: '12 MG Road', pinCode: '411001' };
const ravi = { name: 'Ravi', phone: '', email: 'ravi@example.com', address: '', pinCode: '' };
const user = (who, createdAt) => ({ id: 'USR-1', ...who, passwordHash: 'a'.repeat(64), createdAt });

function storage(initial = {}) {
  const data = new Map(Object.entries(initial).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
  };
}

/** Fresh storage for one test; returns the localStorage contents. */
function start(local, session) {
  globalThis.localStorage = storage(local);
  globalThis.sessionStorage = storage(session);
  return globalThis.localStorage.data;
}

function noOldAccounts(data) {
  assert.equal(data.has(USERS), false);
  assert.equal(data.has(SESSION), false);
  assert.doesNotMatch([...data.values()].join(), /passwordHash|a{64}/);
}

test('the signed-in customer is carried over, and the hashes and session are deleted', () => {
  const data = start({
    [USERS]: [user(asha, '2026-01-01T00:00:00Z'), user(ravi, '2026-06-01T00:00:00Z')],
    [SESSION]: { id: 'USR-1', ...asha, expiresAt: Date.now() + 1e6 },
  });
  customerDetails.migrate();
  noOldAccounts(data);
  assert.deepEqual(JSON.parse(data.get(DETAILS)), asha);
  assert.deepEqual(customerDetails.get(), asha);
});

test('signed out or expired: the newest registered customer is carried over, whatever the order', () => {
  for (const session of [{}, { [SESSION]: { ...asha, expiresAt: 1 } }]) {
    const data = start({ [USERS]: [user(ravi, '2026-06-01T00:00:00Z'), user(asha, '2026-01-01T00:00:00Z')], ...session });
    customerDetails.migrate();
    noOldAccounts(data);
    assert.deepEqual(customerDetails.get(), ravi);
  }
  start({ [USERS]: [user(asha)] });
  assert.deepEqual(customerDetails.get(), asha, 'the only one, even without a date');
});

test('details saved since are not replaced by an old account', () => {
  const data = start({ [DETAILS]: ravi, [USERS]: [user(asha, '2026-01-01T00:00:00Z')] });
  customerDetails.migrate();
  noOldAccounts(data);
  assert.deepEqual(customerDetails.get(), ravi);
});

test('damaged storage never stops a page, and whatever can be read is kept', () => {
  for (const bad of ['{not json', 'null', '5', '"text"', '[null, 3, {}]', '{"name":{"a":1}}']) {
    const data = start({ [USERS]: bad, [SESSION]: bad, [DETAILS]: bad });
    customerDetails.migrate();
    noOldAccounts(data);
    assert.equal(customerDetails.get(), null, bad);
  }
  start({ [DETAILS]: '{not json', [SESSION]: '{not json', [USERS]: [null, user(asha)] });
  assert.deepEqual(customerDetails.get(), asha);
  start({ [USERS]: '{not json', [SESSION]: { ...asha, expiresAt: 1 } });
  assert.deepEqual(customerDetails.get(), asha, 'only the expired session is readable');
});

test('if the new copy cannot be written, the old one stays, is still used, and is moved next time', () => {
  const data = start({ [USERS]: [user(asha)] });
  const { setItem } = localStorage;
  localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  customerDetails.migrate();
  assert.ok(data.has(USERS));
  assert.deepEqual(customerDetails.get(), asha);
  assert.throws(() => customerDetails.save(ravi), /could not save your details/);
  assert.ok(data.has(USERS));

  localStorage.setItem = setItem;
  customerDetails.migrate();
  noOldAccounts(data);
  assert.deepEqual(customerDetails.get(), asha);
});

test('blocked storage: reading gives nothing, saving and removing say so', () => {
  start();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    customerDetails.migrate();
    assert.equal(customerDetails.get(), null);
    assert.throws(() => customerDetails.save(asha), /could not save your details/);
    assert.throws(() => customerDetails.remove(), /did not let us remove/);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: storage() });
  }
});

test('saving trims and keeps only the known fields', () => {
  const data = start();
  customerDetails.save({ ...asha, name: '  Asha ', password: 'secret1234' });
  assert.deepEqual(JSON.parse(data.get(DETAILS)), asha);
});

test('removing clears every copy outside orders, and undo brings them back', () => {
  const orders = '[{"id":"ORD-1"}]';
  const data = start({ [DETAILS]: asha, [PIN]: '411038', 'laptop-shop-orders': orders }, { [DRAFT]: { name: 'Asha' } });
  const removed = customerDetails.remove();
  assert.deepEqual([...data], [['laptop-shop-orders', orders]]);
  assert.equal(sessionStorage.data.size, 0);
  assert.equal(customerDetails.get(), null);

  customerDetails.restore(removed);
  assert.deepEqual(customerDetails.get(), asha);
  assert.equal(data.get(PIN), '411038');
  assert.deepEqual(JSON.parse(sessionStorage.getItem(DRAFT)), { name: 'Asha' });
});

test('checkout is filled from the details, but never over something the customer typed', () => {
  assert.deepEqual(checkoutPrefill({ inForm: { name: '', phone: '' }, draft: {}, checkedPin: null, details: asha }), {
    name: 'Asha', phone: '9876543210', email: 'asha@example.com', pinCode: '411001', city: '', street: '12 MG Road',
  });
  assert.deepEqual(
    checkoutPrefill({ inForm: { name: 'Typed now' }, draft: { name: 'Draft', phone: '9000000000', city: 'Kothrud', street: '' }, checkedPin: '411038', details: asha }),
    { name: 'Typed now', phone: '9000000000', email: 'asha@example.com', pinCode: '411038', city: 'Kothrud', street: '12 MG Road' }
  );
  assert.deepEqual(Object.values(checkoutPrefill({ details: null })), ['', '', '', '', '', '']);
});

test('every page runs the move, and the pages use the details and promise no account', () => {
  assert.match(read('main.js'), /^customerDetails\.migrate\(\);/m);
  assert.match(read('pages/checkout.html'), /checkoutPrefill\(\{/);

  const page = read('pages/account.html');
  assert.doesNotMatch(page, /password"|sign in|sign out|create account/i);
  assert.match(page, /kept only in this browser/);
  assert.match(page, /const list = orders\.getAll\(\)/, 'orders placed with another email are listed too');
  // Each button that hides itself hands the focus on.
  assert.match(page, /undoBtn\.focus\(\); \/\/ the button used is now hidden/);
  assert.match(page, /querySelector\('h1'\)\.focus\(\); \/\/ the button used is now hidden/);
  for (const file of ['components/header/header.html', 'components/footer/footer.html']) assert.doesNotMatch(read(file), />[^<]*Account/);
});
