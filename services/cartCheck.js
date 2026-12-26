/**
 * Compares the cart with the live products, so a customer sees a changed
 * price or a sold-out item before ordering, not after.
 * Called by services/cart.js. Pure module, so Node tests can import it.
 */
import { maxOrderQty } from './orderLimits.js';

const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

/**
 * @param items    cart lines
 * @param products Map of slug → live product, or null when the shop no longer
 *                 has it. A slug that is missing could not be checked: kept as is.
 * @returns { items, messages } — messages say in words what changed
 */
export function applyLiveProducts(items, products) {
  const messages = [];
  const kept = [];
  for (const item of items) {
    const slug = item.slug || item.productId;
    const product = products.get(slug);
    if (product === undefined) {
      kept.push(item);
      continue;
    }
    const name = product?.name || item.name;
    const max = product ? maxOrderQty(product) : 0;
    if (max === 0) {
      messages.push(`${name} has just sold out, so we took it out of your cart.`);
      continue;
    }
    const wanted = Number(item.qty || item.quantity || 1);
    const qty = Math.min(wanted, max);
    if (qty < wanted) messages.push(`Only ${max} of ${name} can be ordered now, so we changed the quantity from ${wanted} to ${qty}.`);
    const price = Number(product.price || 0);
    if (price !== Number(item.price || 0)) {
      messages.push(`The price of ${name} changed from ${rupees(item.price || 0)} to ${rupees(price)}.`);
    }
    kept.push({ ...item, name, price, qty, quantity: qty, maxStock: max });
  }
  return { items: kept, messages };
}
