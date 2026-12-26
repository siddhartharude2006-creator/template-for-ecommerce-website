/**
 * The key that lets the server recognise a repeated order (see placeOnce in
 * server/src/routes/orders.js). Kept for this browser tab and tied to what is
 * in the cart, so reloading the page after a lost connection and ordering
 * again returns the first order instead of buying twice.
 * `storage` is sessionStorage; Node tests pass their own.
 */
const STORAGE_KEY = 'laptop-shop-order-key';

const contents = (items) =>
  items
    .map((i) => `${i.slug || i.productId}x${Number(i.qty || i.quantity || 1)}`)
    .sort()
    .join(',');

// Unguessable: the server answers a repeated key with the saved order, contact details included.
const newKey = () => `IDEM-${Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')}`;

function read(items, storage) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    return saved?.key && saved.cart === contents(items) ? saved : null;
  } catch {
    return null; // unreadable: a new one is made
  }
}

/**
 * Remember that this order was sent and no clear answer has come back yet
 * (or, with false, that the shop has answered).
 */
export function setAwaitingAnswer(items, storage, awaiting) {
  const saved = read(items, storage);
  if (saved) storage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, awaiting }));
}

/**
 * True when this cart may already have been ordered. Its last unit then looks
 * sold out because this customer bought it, so don't compare it with the shop.
 */
export const isAwaitingAnswer = (items, storage) => read(items, storage)?.awaiting === true;

export function orderKeyFor(items, storage) {
  const saved = read(items, storage);
  if (saved) return saved.key;
  const cart = contents(items);
  const key = newKey();
  storage.setItem(STORAGE_KEY, JSON.stringify({ cart, key }));
  return key;
}

/** After a finished order: buying the same thing again later is a new order. */
export function forgetOrderKey(storage) {
  storage.removeItem(STORAGE_KEY);
}
