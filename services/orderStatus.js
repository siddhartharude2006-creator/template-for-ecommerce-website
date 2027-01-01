/**
 * Where an order is, in the customer's words: used by the confirmation page,
 * My Orders and Track Your Order. Pure, so Node tests can import it.
 * `order` is a saved order or the answer of POST /api/orders/track.
 */
import { escapeHtml } from './utils.js';
import { formatDay, warrantyEnd } from './warranty.js';

const when = (iso) =>
  iso ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : '';

/** { key, label, tone, text }: one word for the badge and one sentence on what happens next. */
export function describeOrder(order) {
  const delivery = order.deliveryMethod === 'delivery';
  if (order.fulfilment === 'cancelled') {
    return {
      key: 'cancelled',
      label: 'Cancelled',
      tone: 'badge-error',
      text: 'This order was cancelled. Nothing was paid on this website. If you did not expect this, please ask the shop.',
    };
  }
  if (order.fulfilment === 'done') {
    return delivery
      ? { key: 'done', label: 'Delivered', tone: 'badge-success', text: 'This order was delivered. Thank you!' }
      : { key: 'done', label: 'Collected', tone: 'badge-success', text: 'This order was collected. Thank you!' };
  }
  if (order.readyAt) {
    return delivery
      ? { key: 'ready', label: 'On its way', tone: 'badge-success', text: 'Your order is on its way. Keep your phone near you, and pay by cash or UPI on delivery.' }
      : { key: 'ready', label: 'Ready to collect', tone: 'badge-success', text: 'Your order is ready. Visit the shop, check it, and pay by cash or UPI.' };
  }
  // Only the live shop gives an order a state. Without it the order exists in this browser alone.
  if (!order.fulfilment) {
    return { key: 'local', label: 'Saved on this device', tone: 'badge-info', text: 'The shop gets this order when you send it on WhatsApp from the receipt.' };
  }
  return {
    key: 'received',
    label: 'Order received',
    tone: 'badge-info',
    text: delivery
      ? 'The shop has your order and will contact you to confirm the delivery.'
      : 'The shop has your order. Before you travel, check here or ask the shop whether it is ready.',
  };
}

/** The steps of an order that is not cancelled: [{ label, at, state: 'done' | 'now' | 'next' }]. */
export function orderSteps(order) {
  const delivery = order.deliveryMethod === 'delivery';
  const reached = { received: 0, ready: 1, done: 2 }[describeOrder(order).key];
  return [
    ['Order received', order.createdAt],
    [delivery ? 'On its way' : 'Ready to collect', order.readyAt],
    [delivery ? 'Delivered' : 'Collected', order.completedAt],
  ].map(([label, at], i) => ({
    label,
    at: i <= reached ? when(at) : '',
    state: i < reached || reached === 2 ? 'done' : i === reached ? 'now' : 'next',
  }));
}

const STATE_WORDS = { done: 'Finished', now: 'Now', next: 'Not yet' };

/** The badge's sentence and the steps, as HTML. */
export function progressHtml(order) {
  const { key, text } = describeOrder(order);
  const steps =
    ['cancelled', 'local'].includes(key)
      ? ''
      : `<ol class="c-progress">${orderSteps(order)
          .map(
            ({ label, at, state }) => `
        <li class="c-progress__step c-progress__step--${state}"${state === 'now' ? ' aria-current="step"' : ''}>
          <span class="c-progress__label"><span class="visually-hidden">${STATE_WORDS[state]}: </span>${escapeHtml(label)}</span>
          ${at ? `<span class="c-progress__when">${escapeHtml(at)}</span>` : ''}
        </li>`
          )
          .join('')}</ol>`;
  return `<p class="m-0 text-sm">${escapeHtml(text)}</p>${steps}`;
}

/** "Warranty until 2 Jul 2027" for an item that was handed over, or ''. */
export function warrantyText(order, item) {
  const end = warrantyEnd(order, item);
  if (!end) return '';
  const over = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1) <= new Date();
  return `${over ? 'Warranty ended' : 'Warranty until'} ${formatDay(end)}`;
}
