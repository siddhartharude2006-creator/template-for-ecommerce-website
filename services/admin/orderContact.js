/**
 * Helpers for Admin → Orders that make fake or duplicate orders easy to spot
 * and confirm before a laptop is set aside. Pure, so Node tests can import it.
 */

import { formatDay, warrantyEnd } from '../warranty.js';

export { formatDay, warrantyEnd };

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

const chatUrl = (order, message) => {
  const key = phoneKey(order.customer?.phone);
  return /^[6-9]\d{9}$/.test(key) ? `https://wa.me/91${key}?text=${encodeURIComponent(message)}` : '';
};
const itemList = (order) => (order.items || []).map((i) => `${i.name} × ${i.qty}`).join(', ');

/** Where the customer can follow the order; '' while the shop's address on the web is not set. */
const trackLine = (order, siteUrl) => (siteUrl ? `\nFollow your order: ${siteUrl}/track-order.html?id=${encodeURIComponent(order.id)}` : '');

/** WhatsApp chat with the customer, asking them to confirm. '' without a usable Indian mobile number. */
export function confirmOnWhatsappUrl(order, shopName, siteUrl) {
  const how =
    order.deliveryMethod === 'delivery'
      ? 'Please reply YES to confirm, and send your exact address or location for delivery.'
      : 'Please reply YES to confirm, and tell us when you will visit the shop to collect it.';
  return chatUrl(
    order,
    `Hi ${order.customer?.name}, this is ${shopName}. We received your order ${order.id}: ${itemList(order)}. Total ₹${Number(order.total).toLocaleString('en-IN')}. ${how}${trackLine(order, siteUrl)}`
  );
}

/** WhatsApp chat telling the customer to come, or that the order is on its way. `shop`: config.shop. '' without a usable number. */
export function readyOnWhatsappUrl(order, shop) {
  const place = [shop.address, shop.city].filter(Boolean).join(', ');
  const hours = [
    shop.hours?.weekdays && `Mon–Fri ${shop.hours.weekdays}`,
    shop.hours?.saturday && `Sat ${shop.hours.saturday}`,
    shop.hours?.sunday && `Sun ${shop.hours.sunday}`,
  ].filter(Boolean);
  const news =
    order.deliveryMethod === 'delivery'
      ? 'is on its way to you. Please keep your phone near you.'
      : `is ready to collect${place ? ` at ${place}` : ''}.${hours.length ? ` We are open ${hours.join(', ')}.` : ''}`;
  return chatUrl(
    order,
    `Hi ${order.customer?.name}, this is ${shop.name}. Your order ${order.id} (${itemList(order)}) ${news} Please pay ₹${Number(order.total).toLocaleString('en-IN')} by cash or UPI ${order.deliveryMethod === 'delivery' ? 'on delivery' : 'when you have checked it'}.${trackLine(order, shop.siteUrl)}`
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
