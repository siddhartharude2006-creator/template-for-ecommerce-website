/** Warranty dates, the same for the owner (Admin → Orders) and the customer. Pure, so Node tests can import it. */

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
