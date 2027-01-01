/**
 * Brings this browser's copies of orders up to date. Asks with the long random
 * key each order was placed with, not with number and phone: that can't be a
 * wrong guess, so it never uses up the tries of Track Your Order. Pure, so Node
 * tests can import it.
 */

/** `find(key)` → the order or null. Returns copies of the orders that got an answer, with the state they have now. */
export async function latestStatus(list, find) {
  const answers = await Promise.allSettled(list.map((o) => (o?.idempotencyKey ? find(o.idempotencyKey) : null)));
  return list.flatMap((order, i) => {
    const now = answers[i].value;
    if (!now || now.id !== order.id) return [];
    const { fulfilment, readyAt = null, completedAt, cancelledAt } = now;
    return [{ ...order, fulfilment, readyAt, completedAt, cancelledAt }];
  });
}
