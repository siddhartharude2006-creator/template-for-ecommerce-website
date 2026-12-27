/**
 * Warranty and discount claims, worked out from the laptops in stock, so the
 * site never promises more than the products give. The pages mark the places
 * with data-claim="…"; the text written there is a neutral fallback that is
 * true for any stock. Called by services/catalog.js.
 */

/** Whole percent off, or 0 when there is no real discount. */
export function discountPercent({ price, originalPrice } = {}) {
  const now = Number(price);
  const before = Number(originalPrice);
  return now > 0 && before > now ? Math.round(((before - now) / before) * 100) : 0;
}

/** { months, same, discount } for the laptops a customer can buy now. */
export function stockClaims(laptops) {
  const inStock = laptops.filter((l) => Number(l.stock) > 0);
  const months = inStock.map((l) => Math.max(0, Number(l.warrantyMonths) || 0));
  const longest = Math.max(0, ...months);
  return {
    months: longest,
    same: longest > 0 && months.every((m) => m === longest),
    discount: Math.max(0, ...inStock.map(discountPercent)),
  };
}

const plural = (n) => `${n} month${n === 1 ? '' : 's'}`;

/** data-claim key → text, or null to keep the fallback written in the page. */
export function claimTexts({ months, same, discount }) {
  const some = months > 0;
  return {
    warranty: some ? (same ? `a ${months}-month shop warranty on every laptop` : `a shop warranty of up to ${plural(months)}, shown on each laptop`) : null,
    'warranty-title': some ? (same ? `${months}-Month Warranty` : `Up to ${months === 1 ? '1 Month' : `${months} Months`} Warranty`) : null,
    'warranty-scope': some ? (same ? 'On every laptop' : 'Shown on each laptop') : null,
    'warranty-label': some && !same ? 'Longest shop warranty' : null,
    discount: discount > 0 ? `up to ${discount}% off original prices` : null,
  };
}

export function applyClaims(laptops, root = document) {
  const texts = claimTexts(stockClaims(laptops));
  root.querySelectorAll('[data-claim]').forEach((el) => {
    const text = texts[el.dataset.claim];
    if (text) el.textContent = text;
  });
}
