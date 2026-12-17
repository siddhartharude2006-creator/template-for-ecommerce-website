/**
 * Per-line quantity limit for the cart. Must equal MAX_QTY in
 * server/src/routes/orders.js (a test checks this), otherwise the cart
 * would let customers add quantities that checkout then refuses.
 * Pure module (no DOM, no Vite asset imports) so Node tests can import it.
 */
export const MAX_QTY_PER_ITEM = 10;

/** Most units of `product` one order line may hold (0 = out of stock). */
export function maxOrderQty(product) {
  if (product?.category === 'service') return MAX_QTY_PER_ITEM;
  return Math.min(MAX_QTY_PER_ITEM, Math.max(0, Math.floor(Number(product?.stock ?? 0)) || 0));
}
