/**
 * Called only by server/tests/*.test.js, in place of
 * src/repositories/productRepository.js, so the HTTP routes (app.js/routes/
 * products.js) can be exercised end-to-end without a running MongoDB.
 * It implements the exact same function shape (list/getBySlug/create/
 * update/remove/updateStock/decrementStock/restoreStock/slugExists) as the real Mongoose repository,
 * backed by a plain in-memory array instead of a database.
 * Holds only the synthetic fixture data passed in by the test file — no
 * real product or customer data, no secrets.
 */
import { DuplicateSlugError, RepositoryValidationError, StockChangedError } from '../src/repositories/productRepository.js';
import { matchesSearch, parseQuery } from '../src/search.js';

const CATEGORIES = ['laptop', 'accessory', 'service'];

export function createFakeProductRepository(seed = []) {
  let products = seed.map((p) => ({ ...p }));

  function validate(data) {
    const errors = {};
    if (!data.name) errors.name = 'name is required';
    if (!CATEGORIES.includes(data.category)) errors.category = 'invalid category';
    if (data.price === undefined || Number(data.price) < 0) errors.price = 'price must be 0 or higher';
    if (Object.keys(errors).length) throw new RepositoryValidationError('Validation failed', errors);
  }

  function checkStock(product, expectedStock) {
    const stock = Number(product.stock ?? 0);
    if (expectedStock !== undefined && stock !== expectedStock) throw new StockChangedError(stock);
  }

  return {
    async list(filters = {}) {
      let list = [...products];
      if (filters.category) list = list.filter((p) => p.category === filters.category);
      if (filters.featured !== undefined) {
        const wanted = filters.featured === true || filters.featured === 'true';
        list = list.filter((p) => Boolean(p.featured) === wanted);
      }
      if (filters.brand) list = list.filter((p) => (p.brand || '').toLowerCase() === String(filters.brand).toLowerCase());
      if (filters.search) {
        const parsed = parseQuery(filters.search);
        list = list.filter((p) => matchesSearch(p, parsed));
      }
      return list.map((p) => ({ ...p }));
    },
    async getBySlug(slug) {
      const found = products.find((p) => p.slug === slug);
      return found ? { ...found } : null;
    },
    async create(data) {
      validate(data);
      if (products.some((p) => p.slug === data.slug)) throw new DuplicateSlugError(data.slug);
      const now = new Date().toISOString();
      const product = { stock: 0, featured: false, tags: [], useCases: [], specifications: {}, ...data, createdAt: now, updatedAt: now };
      products.push(product);
      return { ...product };
    },
    async update(slug, data, { expectedStock } = {}) {
      const idx = products.findIndex((p) => p.slug === slug);
      if (idx === -1) return null;
      checkStock(products[idx], expectedStock);
      const merged = { ...products[idx], ...data, slug, updatedAt: new Date().toISOString() };
      validate(merged);
      products[idx] = merged;
      return { ...merged };
    },
    async remove(slug) {
      const before = products.length;
      products = products.filter((p) => p.slug !== slug);
      return products.length < before;
    },
    async updateStock(slug, quantity, { expectedStock } = {}) {
      const idx = products.findIndex((p) => p.slug === slug);
      if (idx === -1) return null;
      checkStock(products[idx], expectedStock);
      products[idx] = { ...products[idx], stock: Math.max(0, Math.floor(Number(quantity) || 0)) };
      return { ...products[idx] };
    },
    async decrementStock(slug, qty) {
      const idx = products.findIndex((p) => p.slug === slug);
      if (idx === -1 || Number(products[idx].stock ?? 0) < qty) return null;
      products[idx] = { ...products[idx], stock: Number(products[idx].stock ?? 0) - qty };
      return { ...products[idx] };
    },
    async restoreStock(slug, qty) {
      const idx = products.findIndex((p) => p.slug === slug);
      if (idx === -1) return null;
      products[idx] = { ...products[idx], stock: Number(products[idx].stock ?? 0) + qty };
      return { ...products[idx] };
    },
    async slugExists(slug) {
      return products.some((p) => p.slug === slug);
    },
    _dump() {
      return products.map((p) => ({ ...p }));
    },
  };
}
