import test from 'node:test';
import assert from 'node:assert/strict';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

globalThis.localStorage = createMemoryStorage();
globalThis.sessionStorage = createMemoryStorage();
globalThis.window = {
  location: { search: '', pathname: '/' },
  dispatchEvent() {},
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, opts = {}) {
    this.type = type;
    this.detail = opts.detail;
  }
};

const { escapeHtml } = await import('../../services/utils.js');
const { filters } = await import('../../services/filters.js');
const { delivery } = await import('../../services/delivery.js');
const { payments } = await import('../../services/payments.js');
const { wishlist } = await import('../../services/wishlist.js');
const { customerAuth } = await import('../../services/customerAuth.js');

test('escapeHtml neutralizes XSS tags and quotes', () => {
  const escaped = escapeHtml('<img src=x onerror="alert(1)">');
  assert.equal(escaped, '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
});

test('filters.apply supports specs, minPrice=0, and sorting', () => {
  const sample = [
    { slug: 'a', brand: 'HP', price: 38999, warrantyMonths: 6, conditionGrade: 'Excellent', specifications: { processor: 'AMD Ryzen 5', ram: '8 GB DDR4', storage: '512 GB SSD', graphics: 'Radeon', display: '15.6" FHD' } },
    { slug: 'b', brand: 'Dell', price: 27999, warrantyMonths: 3, conditionGrade: 'Fair', specifications: { processor: 'Intel Core i3', ram: '4 GB DDR4', storage: '128 GB SSD', graphics: 'Intel UHD', display: '15.6" HD' } },
    { slug: 'c', brand: 'Apple', price: 54999, warrantyMonths: 6, conditionGrade: 'Excellent', specifications: { processor: 'Apple M1', ram: '8 GB Unified', storage: '256 GB SSD', graphics: 'Apple 7-core', display: '13.3" Retina' } },
  ];

  assert.equal(filters.apply(sample, { minPrice: 0, brand: 'hp' }).length, 1);
  assert.equal(filters.apply(sample, { processor: 'Ryzen 5', ram: '8 GB' }).length, 1);
  assert.equal(filters.apply(sample, { display: '13.3' })[0].slug, 'c');

  const sortedAsc = filters.apply(sample, { sort: 'price-asc' });
  assert.deepEqual(sortedAsc.map((p) => p.slug), ['b', 'a', 'c']);
});

test('delivery.checkPinCode requires exact 6-digit PIN match', async () => {
  localStorage.clear();
  const shortPin = await delivery.checkPinCode('110');
  assert.equal(shortPin.valid, false);
  assert.equal(shortPin.available, false);

  const longPin = await delivery.checkPinCode('11000199');
  assert.equal(longPin.valid, false);

  const okPin = await delivery.checkPinCode('110001');
  assert.equal(okPin.valid, true);
  assert.equal(okPin.available, true);

  const unserviceable = await delivery.checkPinCode('999999');
  assert.equal(unserviceable.valid, true);
  assert.equal(unserviceable.available, false);
});

test('payments.checkCODEligibility respects PIN and maxAmount', async () => {
  const ok = await payments.checkCODEligibility('110001', 25000);
  assert.equal(ok.available, true);

  const tooHigh = await payments.checkCODEligibility('110001', 60000);
  assert.equal(tooHigh.available, false);

  const badPin = await payments.checkCODEligibility('999999', 10000);
  assert.equal(badPin.available, false);
});

test('wishlist toggles and prevents duplicates', () => {
  localStorage.clear();
  assert.equal(wishlist.toggle('hp-15s-eq2144au'), true);
  wishlist.add('hp-15s-eq2144au');
  assert.deepEqual(wishlist.getAll(), ['hp-15s-eq2144au']);
  assert.equal(wishlist.toggle('hp-15s-eq2144au'), false);
  assert.deepEqual(wishlist.getAll(), []);
});

test('customerAuth validates weak passwords, duplicates, and login', async () => {
  localStorage.clear();
  await assert.rejects(() => customerAuth.register({ name: 'A', email: 'bad', password: 'Pass1234' }));
  await assert.rejects(() => customerAuth.register({ name: 'A', email: 'a@b.com', password: 'weak' }));

  const user = await customerAuth.register({ name: 'Alice', email: 'alice@example.com', phone: '9876543210', password: 'Password1' });
  assert.equal(user.email, 'alice@example.com');
  assert.equal(customerAuth.getCurrentUser()?.email, 'alice@example.com');

  await assert.rejects(() => customerAuth.register({ name: 'Alice2', email: 'alice@example.com', password: 'Password1' }));

  customerAuth.logout();
  assert.equal(customerAuth.getCurrentUser(), null);

  await assert.rejects(() => customerAuth.login({ email: 'alice@example.com', password: 'WrongPassword1' }));
  const loggedIn = await customerAuth.login({ email: 'alice@example.com', password: 'Password1' });
  assert.equal(loggedIn.name, 'Alice');
});
