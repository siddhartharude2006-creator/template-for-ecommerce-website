/**
 * Mirrors slugify() in services/admin/products.js (frontend) so a product's
 * slug is generated the same way whether it's created from the admin UI
 * (local/static mode) or through this API (MongoDB mode).
 */
export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
