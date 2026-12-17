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
