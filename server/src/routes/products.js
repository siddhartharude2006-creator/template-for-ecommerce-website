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

export function createProductsRouter(repository, { requireAdmin }) {
  const router = Router();

  // GET /api/products?category=laptop&brand=Dell&minPrice=...&search=...
  router.get('/', async (req, res, next) => {
    try {
      const products = await repository.list(parseListFilters(req.query));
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
      const incoming = { ...req.body };
      incoming.slug = slugify(incoming.slug || incoming.name);

      const errors = validateProduct(incoming);
      if (!incoming.slug) errors.slug = 'Could not generate a URL slug from the name.';
      if (Object.keys(errors).length) return res.status(400).json({ error: 'Validation failed', errors });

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
      const errors = validateProduct(req.body, { isUpdate: true });
      if (Object.keys(errors).length) return res.status(400).json({ error: 'Validation failed', errors });

      const product = await repository.update(req.params.slug, req.body);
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
        return res.status(400).json({ error: 'Validation failed', errors: { stock: 'Stock must be 0 or higher.' } });
      }
      const product = await repository.updateStock(req.params.slug, qty);
      if (!product) return res.status(404).json({ error: `Product "${req.params.slug}" not found.` });
      res.json(product);
    } catch (err) {
      next(err);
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
  if (err?.name === 'RepositoryValidationError') {
    return res.status(400).json({ error: 'Validation failed', errors: err.errors });
  }
  next(err);
}
