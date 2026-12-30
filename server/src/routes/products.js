/**
 * Called by server/src/app.js: `app.use('/api/products', createProductsRouter(repository))`.
 * No existing file serves this purpose — first HTTP layer for the new backend.
 * Reads/writes product documents (see models/Product.js for the field list);
 * no secrets or PII involved.
 * Accepts a repository (see repositories/productRepository.js, or
 * tests/fakeProductRepository.js in tests) via dependency injection so these
 * routes are testable without a running MongoDB instance.
 */
import { Router } from 'express';
import { slugify } from '../utils/slugify.js';

const CATEGORIES = ['laptop', 'accessory', 'service'];

// Fields an admin may set (mirrors models/Product.js). Anything else in the
// body — createdAt, _id, unknown keys — is dropped, so it can't be mass-assigned.
const TEXT_FIELDS = ['slug', 'name', 'category', 'brand', 'model', 'currency', 'condition', 'conditionGrade', 'description'];
const NUMBER_FIELDS = ['price', 'originalPrice', 'warrantyMonths', 'stock'];
const LIST_FIELDS = ['useCases', 'tags'];
const OBJECT_FIELDS = ['specifications', 'images'];
const MAX_TEXT = 5000;
const MAX_WARRANTY = 120; // months

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Returns { value, errors }: only known fields, each of the expected type. */
function pickProductFields(body) {
  const value = {};
  const errors = {};
  const src = isPlainObject(body) ? body : {};
  for (const key of TEXT_FIELDS) {
    if (src[key] === undefined) continue;
    if (typeof src[key] !== 'string' && typeof src[key] !== 'number') errors[key] = `${key} must be text.`;
    else if (String(src[key]).length > MAX_TEXT) errors[key] = `${key} is too long (max ${MAX_TEXT} characters).`;
    else value[key] = String(src[key]);
  }
  for (const key of NUMBER_FIELDS) {
    if (src[key] === undefined) continue;
    if (src[key] !== null && typeof src[key] !== 'string' && typeof src[key] !== 'number') errors[key] = `${key} must be a number.`;
    else value[key] = src[key];
  }
  for (const key of LIST_FIELDS) {
    if (src[key] === undefined) continue;
    if (!Array.isArray(src[key]) || src[key].some((v) => typeof v !== 'string')) errors[key] = `${key} must be a list of text values.`;
    else value[key] = src[key];
  }
  for (const key of OBJECT_FIELDS) {
    if (src[key] === undefined) continue;
    if (!isPlainObject(src[key])) errors[key] = `${key} must be an object.`;
    else value[key] = src[key];
  }
  if (src.featured !== undefined) {
    if (typeof src.featured !== 'boolean') errors.featured = 'featured must be true or false.';
    else value.featured = src.featured;
  }
  return { value, errors };
}

function validateProduct(product, { isUpdate = false } = {}) {
  const errors = {};
  if (!isUpdate || product.name !== undefined) {
    if (!product.name || !String(product.name).trim()) errors.name = 'Please enter a product name.';
  }
  if (!isUpdate || product.category !== undefined) {
    if (!CATEGORIES.includes(product.category)) errors.category = 'Please choose a product type.';
  }
  if (!isUpdate || product.price !== undefined) {
    const price = Number(product.price);
    if (Number.isNaN(price) || price < 0) errors.price = 'Price must be 0 or higher.';
  }
  if (product.warrantyMonths !== undefined) {
    const months = Number(product.warrantyMonths);
    if (!Number.isInteger(months) || months < 0 || months > MAX_WARRANTY) errors.warrantyMonths = `Warranty must be whole months, from 0 to ${MAX_WARRANTY}.`;
  }
  if (product.category !== 'service' && (!isUpdate || product.stock !== undefined)) {
    const stock = Number(product.stock);
    if (Number.isNaN(stock) || stock < 0) errors.stock = 'Stock must be 0 or higher.';
  }
  return errors;
}

// Express parses ?category[$ne]=x into an object and ?a=1&a=2 into an array;
// either could reach MongoDB as a query operator, so only plain strings pass.
function parseListFilters(query) {
  const filters = {};
  for (const [key, value] of Object.entries(query)) {
    if (typeof value !== 'string') {
      const err = new Error(`Invalid value for filter "${key}".`);
      err.status = 400;
      throw err;
    }
    filters[key] = value;
  }
  if (typeof query.useCases === 'string') {
    filters.useCases = query.useCases.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (query.featured !== undefined) filters.featured = query.featured === 'true';
  return filters;
}

/** 400 with the first problem in words, plus all of them by field. */
const invalid = (res, errors) => res.status(400).json({ error: Object.values(errors)[0] || 'Please check the product details.', errors });

/** Optional: the stock number the admin was looking at. Older admin pages don't send it. */
function readExpectedStock(body) {
  const value = body?.expectedStock;
  if (value === undefined || value === null) return { expectedStock: undefined };
  if (!Number.isInteger(value) || value < 0) return { errors: { expectedStock: 'expectedStock must be a whole number, 0 or higher.' } };
  return { expectedStock: value };
}

export function createProductsRouter(repository, { requireAdmin }) {
  const router = Router();

  // GET /api/products?category=laptop&brand=Dell&minPrice=...&search=...
  router.get('/', async (req, res, next) => {
    try {
      // `fresh` is how the admin panel asks for a list the CDN has not kept.
      const { fresh, ...query } = req.query;
      const products = await repository.list(parseListFilters(query));
      // Netlify's CDN may answer the next visitors for a minute; browsers always
      // ask. Orders re-check price and stock, so a minute-old list can't oversell.
      // Not for other origins: their CORS header must not be served to others.
      res.set('Cache-Control', 'public, max-age=0, must-revalidate');
      if (fresh === undefined && !req.get('Origin')) res.set({ 'Netlify-CDN-Cache-Control': 'public, max-age=60', 'Netlify-Vary': 'query,header=Origin' }); // one copy per filter and origin
      res.json(products);
    } catch (err) {
      if (err.status === 400) return res.status(400).json({ error: err.message });
      next(err);
    }
  });

  // GET /api/products/:slug
  router.get('/:slug', async (req, res, next) => {
    try {
      const product = await repository.getBySlug(req.params.slug);
      if (!product) return res.status(404).json({ error: `Product "${req.params.slug}" not found.` });
      res.json(product);
    } catch (err) {
      next(err);
    }
  });

  // POST /api/products  — (admin only) owner adds a new product from the admin panel
  router.post('/', requireAdmin, async (req, res, next) => {
    try {
      const { value: incoming, errors: typeErrors } = pickProductFields(req.body);
      incoming.slug = slugify(incoming.slug || incoming.name);

      const errors = { ...validateProduct(incoming), ...typeErrors };
      if (!incoming.slug) errors.slug = 'Could not generate a URL slug from the name.';
      if (Object.keys(errors).length) return invalid(res, errors);

      if (await repository.slugExists(incoming.slug)) {
        return res.status(409).json({ error: `A product with slug "${incoming.slug}" already exists.` });
      }

      const product = await repository.create(incoming);
      res.status(201).json(product);
    } catch (err) {
      handleRepositoryError(err, res, next);
    }
  });

  // PUT /api/products/:slug — owner edits an existing product
  router.put('/:slug', requireAdmin, async (req, res, next) => {
    try {
      const { value: changes, errors: typeErrors } = pickProductFields(req.body);
      const { expectedStock, errors: stockErrors } = readExpectedStock(req.body);
      const errors = { ...validateProduct(changes, { isUpdate: true }), ...typeErrors, ...stockErrors };
      if (Object.keys(errors).length) return invalid(res, errors);

      const product = await repository.update(req.params.slug, changes, { expectedStock });
      if (!product) return res.status(404).json({ error: `Product "${req.params.slug}" not found.` });
      res.json(product);
    } catch (err) {
      handleRepositoryError(err, res, next);
    }
  });

  // PATCH /api/products/:slug/stock  — quick stock adjustment (admin "Quick Stock" page)
  router.patch('/:slug/stock', requireAdmin, async (req, res, next) => {
    try {
      const qty = Number(req.body?.stock);
      if (Number.isNaN(qty) || qty < 0) {
        return invalid(res, { stock: 'Stock must be 0 or higher.' });
      }
      const { expectedStock, errors } = readExpectedStock(req.body);
      if (errors) return invalid(res, errors);
      const product = await repository.updateStock(req.params.slug, qty, { expectedStock });
      if (!product) return res.status(404).json({ error: `Product "${req.params.slug}" not found.` });
      res.json(product);
    } catch (err) {
      handleRepositoryError(err, res, next);
    }
  });

  // DELETE /api/products/:slug
  router.delete('/:slug', requireAdmin, async (req, res, next) => {
    try {
      const deleted = await repository.remove(req.params.slug);
      if (!deleted) return res.status(404).json({ error: `Product "${req.params.slug}" not found.` });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

function handleRepositoryError(err, res, next) {
  if (err?.name === 'DuplicateSlugError') return res.status(409).json({ error: err.message });
  if (err?.name === 'StockChangedError') {
    return res.status(409).json({ error: err.message, code: 'stock_changed', stock: err.stock });
  }
  if (err?.name === 'RepositoryValidationError') {
    return invalid(res, err.errors);
  }
  next(err);
}
