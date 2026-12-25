/**
 * Behaviour under test: Admin → Orders spots several open orders from one
 * phone and builds a WhatsApp confirmation; sign-in history wording.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmOnWhatsappUrl, openOrdersFromSamePhone } from '../../services/admin/orderContact.js';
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

test('open orders from the same phone are counted however the number is written; done ones are not', () => {
  const all = [order(), order({ customer: { phone: '09876543210' } }), order({ fulfilment: 'done' }), order({ customer: { phone: '9876500000' } })];
  assert.equal(openOrdersFromSamePhone(all[0], all), 2);
  assert.equal(openOrdersFromSamePhone(all[3], all), 1);
  assert.equal(openOrdersFromSamePhone(order({ customer: {} }), [order({ customer: {} })]), 0);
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
