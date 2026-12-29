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

function read(storage) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    return saved?.key ? saved : null;
  } catch {
    return null; // unreadable: a new one is made
  }
}

/** The key for ordering these items: the same one until the cart changes. */
export function orderKeyFor(items, storage) {
  const cart = contents(items);
  const saved = read(storage);
  if (saved?.cart === cart) return saved.key;
  const key = newKey();
  storage.setItem(STORAGE_KEY, JSON.stringify({ cart, key }));
  return key;
}

/** Remember that the order was sent and no clear answer has come back (or, with false, that one has). */
export function setAwaitingAnswer(storage, awaiting) {
  const saved = read(storage);
  if (saved) storage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, awaiting }));
}

/**
 * The key of an order that may or may not have reached the shop, else ''.
 * Whatever is in the cart now: ask the shop about it before ordering again.
 */
export function awaitingKey(storage) {
  const saved = read(storage);
  return saved?.awaiting === true ? saved.key : '';
}

/** What is left of the cart after an order that did arrive: anything added since. */
export function withoutOrdered(items, order) {
  const ordered = new Map((order.items || []).map((i) => [i.slug, Number(i.qty)]));
  return items
    .map((i) => {
      const qty = Number(i.qty || i.quantity || 1) - (ordered.get(i.slug || i.productId) || 0);
      return { ...i, qty, quantity: qty };
    })
    .filter((i) => i.qty > 0);
}

/** After a finished order: buying the same thing again later is a new order. */
export function forgetOrderKey(storage) {
  storage.removeItem(STORAGE_KEY);
}
