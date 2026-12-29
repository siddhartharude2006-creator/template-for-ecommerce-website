/**
 * How a product search is read. server/ is deployed on its own, so
 * server/src/search.js is a byte-for-byte copy of this file (tests check it).
 */

export const MAX_QUERY_LENGTH = 100;
export const MAX_WORDS = 6;

/** Specification fields a search word may match. */
export const SPEC_FIELDS = ['processor', 'ram', 'storage', 'graphics', 'display', 'os', 'type', 'compatibility', 'capacity', 'ports'];
export const TEXT_FIELDS = ['name', 'brand', 'model', 'category', 'description', 'tags', 'useCases'];

const FILLER = new Set([
  'a', 'an', 'and', 'the', 'for', 'with', 'in', 'of', 'rs', 'inr', 'rupee', 'rupees', 'price', 'around', 'only',
  'used', 'second', 'hand', 'secondhand', 'refurbished', 'best', 'good', 'cheap', 'buy',
]);
const MONEY = '(?:rs\\.?\\s*|inr\\s*|₹\\s*)?';
const UNIT = '(k\\b|thousand\\b|lakhs?\\b|lacs?\\b)';
const NOT_A_SIZE = '(?!\\.?\\d)(?!\\s*(?:gb|tb|inch|"|wh|hz))';
const AMOUNT = `${MONEY}(\\d+(?:\\.\\d+)?)\\s*${UNIT}?${NOT_A_SIZE}`;
const RANGE = new RegExp(`(\\bbetween\\s+|\\bfrom\\s+)?${AMOUNT}\\s*(?:and|to|-)\\s*${AMOUNT}`);
/** `least` is the smallest amount read as a price: smaller ones are sizes, counts or "4k" screens. */
const PRICE_LIMITS = [
  { key: 'minPrice', least: 500, pattern: new RegExp(`(?:\\babove|\\bover|\\bmore than|\\bmin(?:imum)?|\\bstarting(?: at| from)?)\\s*${AMOUNT}`) },
  { key: 'minPrice', least: 500, pattern: new RegExp(`${AMOUNT}\\s*(?:\\+|and above\\b|or more\\b|onwards\\b)`) },
  { key: 'maxPrice', least: 500, pattern: new RegExp(`(?:\\bunder|\\bbelow|\\bless than|\\bupto|\\bup to|\\bwithin|\\bmax(?:imum)?)\\s*${AMOUNT}`) },
  // An amount on its own, "30k laptop" or "₹30000", is the most someone wants to pay.
  { key: 'maxPrice', least: 10000, pattern: new RegExp(`(?:^|\\s)${MONEY}(\\d+(?:\\.\\d+)?)\\s*${UNIT}${NOT_A_SIZE}`) },
  { key: 'maxPrice', least: 500, pattern: new RegExp(`(?:₹|\\brs\\.?)\\s*(\\d+)\\s*${UNIT}?${NOT_A_SIZE}`) },
  // Five figures or more: four can be a model, such as Latitude 7400.
  { key: 'maxPrice', least: 10000, pattern: new RegExp(`(?:^|\\s)(\\d{5,7})(?![a-z0-9])${NOT_A_SIZE}`) },
];

const rupeesFrom = (number, unit = '') => Number(number) * (/^l/.test(unit) ? 100000 : unit ? 1000 : 1);

/** "Dell laptops under 30k" → { words: ['dell', 'laptop'], maxPrice: 30000 } */
export function parseQuery(text) {
  const typed = String(text ?? '').slice(0, MAX_QUERY_LENGTH).trim().toLowerCase();
  // Commas inside one number only: "1,00,000" but not "i5,8gb".
  let rest = typed.replace(/(\d),(?=(\d{2},)*\d{3}(?!\d))/g, '$1');
  const parsed = {};
  const range = rest.match(RANGE);
  if (range) {
    const [found, between, lowNumber, lowUnit, highNumber, highUnit] = range;
    const low = rupeesFrom(lowNumber, lowUnit || highUnit);
    const high = rupeesFrom(highNumber, highUnit);
    // Without "between" or "from", only large amounts are clearly a price range.
    if (low >= (between ? 500 : 5000) && high >= low) {
      Object.assign(parsed, { minPrice: low, maxPrice: high });
      rest = rest.replace(found, ' ');
    }
  }
  for (const { key, least, pattern } of PRICE_LIMITS) {
    if (parsed[key] !== undefined) continue;
    const match = rest.match(pattern);
    const amount = match ? rupeesFrom(match[1], match[2]) : 0;
    if (amount >= least) {
      parsed[key] = amount;
      rest = rest.replace(match[0], ' ');
    }
  }
  let words = rest
    .replace(/(\d)\s+(gb|tb)\b/g, '$1$2')
    .replace(/(\d)\s*-?\s*inch(es)?\b/g, '$1inch')
    .split(/[^\p{L}\p{M}\p{N}."+-]+/u)
    .map((word) => word.replace(/^[."+-]+|[."-]+$/g, ''))
    .filter((word) => word && !FILLER.has(word))
    .map(singular);
  // Words that only describe the one next to them: "8gb ram", "i5 processor".
  const has = (pattern) => words.some((word) => pattern.test(word));
  if (has(/^\d+(gb|tb)$/)) words = words.filter((word) => !['ram', 'memory', 'storage'].includes(word));
  if (has(/^(i\d|ryzen)$/)) words = words.filter((word) => word !== 'processor');
  // Nothing to look for in "!!!", which is not the same as asking for everything.
  if (typed && !/[\p{L}\p{N}]/u.test(typed)) words = [typed];
  parsed.words = words.slice(0, MAX_WORDS);
  return parsed;
}

function singular(word) {
  if (word === 'notebook' || word === 'notebooks') return 'laptop';
  if (/^[a-z]{3,}ies$/.test(word)) return `${word.slice(0, -3)}y`;
  return /^[a-z]{4,}s$/.test(word) && !['windows', 'wireless'].includes(word) && !word.endsWith('ss') ? word.slice(0, -1) : word;
}

/**
 * Laptops first for someone who typed "laptop" or only a price. With nothing
 * but "laptop" asked, the bags and chargers that mention one are left out.
 */
export function preferLaptops(products, text) {
  const { words } = parseQuery(text);
  if (words.length && !words.includes('laptop')) return products;
  const isLaptop = (p) => p.category === 'laptop';
  const laptops = products.filter(isLaptop);
  if (words.length === 1 && laptops.length) return laptops;
  return [...laptops, ...products.filter((p) => !isLaptop(p))];
}

/** The pattern one search word has to match somewhere in a product. */
export function wordPattern(word) {
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const size = word.match(/^(\d+)(gb|tb)$/);
  const screen = word.match(/^(\d+(?:\.\d)?)(?:inch|")$/);
  // People type "15 inch" for a 15.6" screen.
  if (screen) return new RegExp(`(^|[^0-9.])${escape(screen[1])}${screen[1].includes('.') ? '' : '(\\.\\d)?'}\\s*-?\\s*("|”|inch)`, 'i');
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
  const isLaptop = (p) => p.category === 'laptop';
  const byPrice = (a, b) => Number(a.product.price) - Number(b.product.price);
  // Among equal matches, someone who typed "laptop" wants a laptop, not a bag that fits one.
  const laptopFirst = (a, b) => (parsed.words.includes('laptop') ? Number(isLaptop(b.product)) - Number(isLaptop(a.product)) : 0);
  const close = scored.filter((s) => s.found > 0);
  const pool = close.length ? close : scored.filter((s) => isLaptop(s.product));
  return pool
    .sort((a, b) => b.found - a.found || laptopFirst(a, b) || Number(b.fits) - Number(a.fits) || byPrice(a, b))
    .slice(0, limit)
    .map((s) => s.product);
}
