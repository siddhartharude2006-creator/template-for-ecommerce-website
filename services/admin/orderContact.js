/**
 * Helpers for Admin → Orders that make fake or duplicate orders easy to spot
 * and confirm before a laptop is set aside. Pure, so Node tests can import it.
 */

/** Last ten digits, so "+91 98765 43210" and "9876543210" count as one customer. */
export const phoneKey = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

/** Still to do: neither done nor cancelled. */
export const isOpen = (order) => !['done', 'cancelled'].includes(order.fulfilment);

/** How many orders still to do came from this order's phone number (itself included). */
export function openOrdersFromSamePhone(order, orders) {
  const key = phoneKey(order.customer?.phone);
  if (key.length < 10) return 0;
  return orders.filter((o) => isOpen(o) && phoneKey(o.customer?.phone) === key).length;
}

const chatUrl = (order, message) => {
  const key = phoneKey(order.customer?.phone);
  return /^[6-9]\d{9}$/.test(key) ? `https://wa.me/91${key}?text=${encodeURIComponent(message)}` : '';
};
const itemList = (order) => (order.items || []).map((i) => `${i.name} × ${i.qty}`).join(', ');

/** WhatsApp chat with the customer, asking them to confirm. '' without a usable Indian mobile number. */
export function confirmOnWhatsappUrl(order, shopName) {
  const how =
    order.deliveryMethod === 'delivery'
      ? 'Please reply YES to confirm, and send your exact address or location for delivery.'
      : 'Please reply YES to confirm, and tell us when you will visit the shop to collect it.';
  return chatUrl(
    order,
    `Hi ${order.customer?.name}, this is ${shopName}. We received your order ${order.id}: ${itemList(order)}. Total ₹${Number(order.total).toLocaleString('en-IN')}. ${how}`
  );
}

/** WhatsApp chat telling the customer that their order was cancelled. '' without a usable number. */
export function cancelledOnWhatsappUrl(order, shopName) {
  return chatUrl(
    order,
    `Hi ${order.customer?.name}, this is ${shopName}. Your order ${order.id} (${itemList(order)}) has been cancelled. If you did not expect this or still want it, please reply here.`
  );
}
