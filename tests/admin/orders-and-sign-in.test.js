/**
 * Behaviour under test: Admin → Orders spots several open orders from one
 * phone and builds a WhatsApp confirmation; sign-in history wording.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmOnWhatsappUrl, openOrdersFromSamePhone, warrantyEnd, warrantyOnWhatsappUrl } from '../../services/admin/orderContact.js';
import { describeSignIn, otpauthUrl } from '../../services/admin/signInText.js';

const order = (over = {}) => ({
  id: 'ORD-1',
  fulfilment: 'open',
  customer: { name: 'Asha & Co', phone: '+91 98765 43210' },
  deliveryMethod: 'pickup',
  items: [{ name: 'HP 15s', qty: 1 }],
  total: 32000,
  ...over,
});

test('open orders from the same phone are counted however the number is written', () => {
  const open = [{ id: '1', phone: '+91 98765 43210' }, { id: '2', phone: '09876543210' }, { id: '3', phone: '9876500000' }];
  assert.equal(openOrdersFromSamePhone(order(), open), 2);
  assert.equal(openOrdersFromSamePhone(order({ customer: { phone: '9876500000' } }), open), 1);
  assert.equal(openOrdersFromSamePhone(order({ customer: {} }), [{ id: '1', phone: '' }]), 0);
});

test('the WhatsApp message goes to the customer with the order, total and next step', () => {
  const url = new URL(confirmOnWhatsappUrl(order(), 'My Shop'));
  assert.equal(url.origin + url.pathname, 'https://wa.me/919876543210');
  const text = url.searchParams.get('text');
  for (const part of ['Asha & Co', 'My Shop', 'ORD-1', 'HP 15s × 1', '₹32,000', 'visit the shop']) assert.ok(text.includes(part), part);
  assert.match(new URL(confirmOnWhatsappUrl(order({ deliveryMethod: 'delivery' }), 'My Shop')).searchParams.get('text'), /exact address/);
  assert.equal(confirmOnWhatsappUrl(order({ customer: { name: 'X', phone: '12345' } }), 'My Shop'), '');
});

test('a right password with a wrong code stands out in the history', () => {
  const row = describeSignIn({ at: Date.now(), result: 'wrong_code', network: '203.0.113.*', device: 'Chrome on Android' });
  assert.equal(row.tone, 'danger');
  assert.match(row.detail, /Chrome on Android · network 203\.0\.113\.\*/);
});

test('the authenticator link carries the key and an escaped shop name', () => {
  assert.equal(
    otpauthUrl('ABC', 'Raj & Sons'),
    'otpauth://totp/Raj%20%26%20Sons%20Admin:owner?secret=ABC&issuer=Raj%20%26%20Sons%20Admin'
  );
});

test('the warranty runs from the day of hand-over for the months promised, and only then', () => {
  const day = (completedAt, warrantyMonths, over = {}) => {
    const end = warrantyEnd(order({ fulfilment: 'done', completedAt, ...over }), { warrantyMonths });
    return end && [end.getFullYear(), end.getMonth() + 1, end.getDate()].join('-');
  };
  assert.equal(day('2026-12-29T12:00:00', 6), '2027-6-29');
  assert.equal(day('2026-08-31T12:00:00', 6), '2027-2-28', 'a shorter month');
  assert.equal(day('2026-12-29T12:00:00', 0), null);
  assert.equal(day('2026-12-29T12:00:00', undefined), null, 'orders from before warranties were kept');
  assert.equal(day('2026-12-29T12:00:00', 99999999), null, 'nonsense must not break the page');
  assert.equal(day(null, 6, { fulfilment: 'open' }), null);
});

test('the warranty message names the item, serial number, order and last day; none without a warranty', () => {
  const done = (items) => order({ fulfilment: 'done', completedAt: '2026-12-29T12:00:00', items });
  const text = new URL(
    warrantyOnWhatsappUrl(done([{ name: 'HP 15s', qty: 1, warrantyMonths: 3, serials: ['5CD123'] }, { name: 'Cleaning', qty: 1 }]), 'My Shop')
  ).searchParams.get('text');
  for (const part of ['ORD-1', 'HP 15s (serial number 5CD123): 3 months, until 29 Mar 2027']) assert.ok(text.includes(part), part);
  assert.ok(!text.includes('Cleaning'));
  assert.equal(warrantyOnWhatsappUrl(done([{ name: 'Cleaning', qty: 1 }]), 'My Shop'), '');
});
