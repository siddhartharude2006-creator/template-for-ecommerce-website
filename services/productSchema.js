/**
 * Builds schema.org `Product` structured data (JSON-LD) for a product detail
 * page from the loaded product record. Pure functions — no DOM access — so
 * they can be unit-tested in Node.
 *
 * Only facts we actually have are emitted. There is deliberately no
 * `aggregateRating` / `review`: the shop has no real review data, and
 * invented ratings violate Google's structured-data policies.
 */

const SCHEMA = 'https://schema.org/';

function toAbsoluteUrl(value, baseUrl) {
  if (!value) return '';
  try {
    return new URL(String(value), baseUrl).href;
  } catch {
    return '';
  }
}

function itemConditionFor(product) {
  if (product.category === 'laptop') return `${SCHEMA}RefurbishedCondition`;
  const condition = String(product.condition || product.conditionGrade || '').toLowerCase();
  if (!condition || condition === 'new') return `${SCHEMA}NewCondition`;
  if (condition.includes('refurb')) return `${SCHEMA}RefurbishedCondition`;
  return `${SCHEMA}UsedCondition`;
}

/**
 * @param {object} product  product record (product-data/<slug>.json shape)
 * @param {object} opts
 * @param {string} opts.baseUrl   site origin used to make URLs absolute
 * @param {string} [opts.imageUrl] resolved image URL (may be site-relative)
 * @param {string} [opts.pageUrl]  canonical URL of the detail page (may be site-relative)
 * @returns {object|null}
 */
export function buildProductJsonLd(product, { baseUrl, imageUrl, pageUrl } = {}) {
  if (!product || !product.name) return null;

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: String(product.name),
  };

  const image = toAbsoluteUrl(imageUrl, baseUrl);
  if (/^https?:\/\//.test(image)) data.image = [image];

  if (product.description) data.description = String(product.description);
  if (product.slug) data.sku = String(product.slug);

  const brand = String(product.brand || '').trim();
  if (brand && brand.toLowerCase() !== 'generic') {
    data.brand = { '@type': 'Brand', name: brand };
  }

  const price = Number(product.price);
  if (Number.isFinite(price) && price > 0) {
    const stock = Number(product.stock);
    const offer = {
      '@type': 'Offer',
      price: String(price),
      priceCurrency: 'INR',
      availability: `${SCHEMA}${Number.isFinite(stock) && stock > 0 ? 'InStock' : 'OutOfStock'}`,
      itemCondition: itemConditionFor(product),
    };
    const url = toAbsoluteUrl(pageUrl, baseUrl);
    if (/^https?:\/\//.test(url)) offer.url = url;
    data.offers = offer;
  }

  return data;
}

/**
 * JSON for embedding in a <script type="application/ld+json"> element.
 * `<` is escaped so a product field containing `</script>` cannot end the tag.
 */
export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
