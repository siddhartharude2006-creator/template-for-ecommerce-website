/**
 * The cart's per-line quantity limit must match the server's checkout limit
 * (server/src/routes/orders.js MAX_QTY), or customers can fill a cart that
 * "Place order" then refuses. Also checks maxOrderQty for stock and services.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_QTY_PER_ITEM, maxOrderQty } from '../../services/orderLimits.js';

test('cart quantity limit equals the server checkout limit', () => {
  const server = readFileSync(new URL('../../server/src/routes/orders.js', import.meta.url), 'utf8');
  const m = /const MAX_QTY = (\d+);/.exec(server);
  assert.ok(m, 'MAX_QTY not found in server/src/routes/orders.js');
  assert.equal(MAX_QTY_PER_ITEM, Number(m[1]));
});

test('maxOrderQty: services capped at the limit, products at min(stock, limit), sold out = 0', () => {
  assert.equal(maxOrderQty({ category: 'service' }), MAX_QTY_PER_ITEM);
  assert.equal(maxOrderQty({ category: 'accessory', stock: 50 }), MAX_QTY_PER_ITEM);
  assert.equal(maxOrderQty({ category: 'laptop', stock: 2 }), 2);
  assert.equal(maxOrderQty({ category: 'laptop', stock: 0 }), 0);
  assert.equal(maxOrderQty({ category: 'laptop' }), 0);
  assert.equal(maxOrderQty({ category: 'laptop', stock: -3 }), 0);
});

test('no code path can label an order as paid: the shop has no online payments', () => {
  for (const file of ['services/orders.js', 'server/src/routes/orders.js']) {
    const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /['"`]Paid/, file);
  }
});

test('checkout and server accept the same ways of writing an Indian mobile number', () => {
  const pattern = (file) => {
    const line = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').split('\n').find((l) => l.includes('[6-9]\\d{9}$/.test'));
    return new RegExp(/\/(\^.*?\$)\//.exec(line)[1]);
  };
  const client = pattern('services/fieldChecks.js');
  const server = pattern('server/src/routes/orders.js');
  const good = ['9876543210', '09876543210', '+91 98765 43210', '98765-43210', '+91 (0) 98765 43210', '0091 98765 43210'];
  const bad = ['1234567890', '987654321', '98765432101', '020 2612 3456'];
  for (const phone of [...good, ...bad]) {
    const ok = good.includes(phone);
    assert.equal(client.test(phone.replace(/[\s()-]/g, '')), ok, `checkout: ${phone}`);
    assert.equal(server.test(phone.replace(/\D/g, '')), ok, `server: ${phone}`);
  }
});
