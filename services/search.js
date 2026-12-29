/**
 * How a product search is read. server/ is deployed on its own, so
 * server/src/search.js is a byte-for-byte copy of this file (tests check it).
 */

export const MAX_QUERY_LENGTH = 100;
export const MAX_WORDS = 6;

/** Specification fields a search word may match. */
export const SPEC_FIELDS = ['processor', 'ram', 'storage', 'graphics', 'display', 'os', 'type', 'compatibility', 'capacity'];
export const TEXT_FIELDS = ['name', 'brand', 'model', 'category', 'description', 'tags', 'useCases'];

const FILLER = new Set(['a', 'an', 'and', 'the', 'for', 'with', 'in', 'of', 'rs', 'inr']);
const AMOUNT = '(?:rs\\.?\\s*|inr\\s*|₹\\s*)?(\\d+(?:\\.\\d+)?)\\s*(k\\b|thousand\\b)?(?!\\s*(?:gb|tb|inch|"|wh|hz))';
const PRICE_LIMITS = [
  ['maxPrice', new RegExp(`(?:\\bunder|\\bbelow|\\bless than|\\bupto|\\bup to|\\bwithin|\\bmax)\\s*${AMOUNT}`)],
  ['minPrice', new RegExp(`(?:\\babove|\\bover|\\bmore than)\\s*${AMOUNT}`)],
];
/** Smaller numbers are sizes or counts, not prices. */
const LOWEST_PRICE = 500;

/** "Dell laptops under 30k" → { words: ['dell', 'laptop'], maxPrice: 30000 } */
export function parseQuery(text) {
  let rest = String(text ?? '')
    .slice(0, MAX_QUERY_LENGTH)
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1');
  const parsed = {};
  for (const [key, pattern] of PRICE_LIMITS) {
    const match = rest.match(pattern);
    const amount = match ? Number(match[1]) * (match[2] ? 1000 : 1) : 0;
    if (amount >= LOWEST_PRICE) {
      parsed[key] = amount;
      rest = rest.replace(match[0], ' ');
    }
  }
  parsed.words = rest
    .replace(/(\d)\s+(gb|tb)\b/g, '$1$2')
    .split(/[^a-z0-9."+-]+/)
    .map((word) => word.replace(/^[."-]+|[."-]+$/g, ''))
    .filter((word) => word && !FILLER.has(word))
    .map((word) => (/^[a-z]{4,}s$/.test(word) && word !== 'windows' ? word.slice(0, -1) : word))
    .slice(0, MAX_WORDS);
  return parsed;
}

/** The pattern one search word has to match somewhere in a product. */
export function wordPattern(word) {
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const size = word.match(/^(\d+)(gb|tb)$/);
  // "8gb" matches "8 GB" and "8GB", but not "128 GB".
  if (size) return new RegExp(`(^|[^0-9.])${size[1]}\\s*${size[2]}`, 'i');
  // Short words such as "hp" or "i5" must start a word.
  if (word.length <= 3) return new RegExp(`(^|[^a-z0-9])${escape(word)}`, 'i');
  return new RegExp(escape(word), 'i');
}

const valuesOf = (product) =>
  [
    ...TEXT_FIELDS.flatMap((field) => product[field] ?? []),
    ...SPEC_FIELDS.flatMap((field) => product.specifications?.[field] ?? []),
  ].map(String);

const inPriceRange = (product, { minPrice, maxPrice }) =>
  (maxPrice === undefined || Number(product.price) <= maxPrice) && (minPrice === undefined || Number(product.price) >= minPrice);

const wordsFound = (product, words) => {
  const values = valuesOf(product);
  return words.filter((word) => values.some((value) => wordPattern(word).test(value))).length;
};

/** True when every word is somewhere in the product and the price fits. */
export function matchesSearch(product, parsed) {
  return inPriceRange(product, parsed) && wordsFound(product, parsed.words) === parsed.words.length;
}

/**
 * For a search that found nothing: the products that come closest, best first.
 * Those within the asked price that match the most words; if none match any
 * word, the cheapest ones that fit the price or, failing that, come nearest.
 */
export function closestMatches(products, text, limit = 4) {
  const parsed = parseQuery(text);
  const scored = products.map((product) => ({
    product,
    found: wordsFound(product, parsed.words),
    fits: inPriceRange(product, parsed),
  }));
  const byPrice = (a, b) => Number(a.product.price) - Number(b.product.price);
  // Someone who typed "laptop" wants a laptop, not a bag that fits one.
  const laptops = scored.filter((s) => s.product.category === 'laptop');
  const close = (parsed.words.includes('laptop') ? laptops : scored).filter((s) => s.found > 0);
  const pool = close.length ? close : laptops;
  return pool
    .sort((a, b) => b.found - a.found || Number(b.fits) - Number(a.fits) || byPrice(a, b))
    .slice(0, limit)
    .map((s) => s.product);
}
