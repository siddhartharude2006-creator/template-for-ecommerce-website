/**
 * Helpers for Admin → Orders that make fake or duplicate orders easy to spot
 * and confirm before a laptop is set aside. Pure, so Node tests can import it.
 */

/** Last ten digits, so "+91 98765 43210" and "9876543210" count as one customer. */
export const phoneKey = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

/** Still to do: neither done nor cancelled. */
export const isOpen = (order) => !['done', 'cancelled'].includes(order.fulfilment);

/** How many orders still to do came from this order's phone number (itself included). openContacts: [{ id, phone }]. */
export function openOrdersFromSamePhone(order, openContacts) {
  const key = phoneKey(order.customer?.phone);
  if (key.length < 10) return 0;
  return openContacts.filter((o) => phoneKey(o.phone) === key).length;
}

/**
 * The last day of the shop warranty: `months` after the day the order was
 * marked as done. Null without a warranty, or before the laptop was handed over.
 */
export function warrantyEnd(order, item) {
  const months = Number(item.warrantyMonths) || 0;
  if (!Number.isInteger(months) || months < 1 || months > 1200 || !order.completedAt || order.fulfilment !== 'done') return null;
  const start = new Date(order.completedAt);
  const end = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  if (end.getDate() !== start.getDate()) end.setDate(0); // 31 August + 6 months is 28 February, not 3 March
  return end;
}

export const formatDay = (date) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);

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

/** WhatsApp chat giving the customer a record of their warranty. '' when nothing in the order has one. */
export function warrantyOnWhatsappUrl(order, shopName) {
  const lines = (order.items || []).flatMap((item) => {
    const end = warrantyEnd(order, item);
    if (!end) return [];
    const serials = item.serials?.length ? ` (serial number ${item.serials.join(', ')})` : '';
    return [`${item.name}${serials}: ${item.warrantyMonths} month${item.warrantyMonths === 1 ? '' : 's'}, until ${formatDay(end)}.`];
  });
  if (!lines.length) return '';
  return chatUrl(
    order,
    `Hi ${order.customer?.name}, this is ${shopName}. Thank you for your purchase! Your shop warranty for order ${order.id}:\n${lines.join('\n')}\nPlease keep this message. If you ever need the warranty, send us the order number and the serial number.`
  );
}
