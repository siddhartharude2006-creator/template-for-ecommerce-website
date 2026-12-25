/**
 * Helpers for Admin → Orders that make fake or duplicate orders easy to spot
 * and confirm before a laptop is set aside. Pure, so Node tests can import it.
 */

/** Last ten digits, so "+91 98765 43210" and "9876543210" count as one customer. */
export const phoneKey = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

/** How many orders still to do came from this order's phone number (itself included). */
export function openOrdersFromSamePhone(order, orders) {
  const key = phoneKey(order.customer?.phone);
  if (key.length < 10) return 0;
  return orders.filter((o) => o.fulfilment !== 'done' && phoneKey(o.customer?.phone) === key).length;
}

/** WhatsApp chat with the customer, asking them to confirm. '' without a usable Indian mobile number. */
export function confirmOnWhatsappUrl(order, shopName) {
  const key = phoneKey(order.customer?.phone);
  if (!/^[6-9]\d{9}$/.test(key)) return '';
  const items = (order.items || []).map((i) => `${i.name} × ${i.qty}`).join(', ');
  const how =
    order.deliveryMethod === 'delivery'
      ? 'Please reply YES to confirm, and send your exact address or location for delivery.'
      : 'Please reply YES to confirm, and tell us when you will visit the shop to collect it.';
  const message = `Hi ${order.customer.name}, this is ${shopName}. We received your order ${order.id}: ${items}. Total ₹${Number(order.total).toLocaleString('en-IN')}. ${how}`;
  return `https://wa.me/91${key}?text=${encodeURIComponent(message)}`;
}
