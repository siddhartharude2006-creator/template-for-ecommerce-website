/**
 * MongoDB-backed product repository.
 *
 * This is the only module that talks to Mongoose directly; routes.js
 * depends on the *shape* of this module (list/getBySlug/create/update/
 * remove/updateStock/decrementStock/restoreStock), not on Mongoose itself, so routes can be tested
 * against server/tests/fakeProductRepository.js without a real database.
 *
 * Filters mirror services/api.js's getProducts() on the frontend, so the
 * storefront can switch from static JSON to this API with no filter-logic
 * changes on its side (see server/README.md).
 */
import { Product } from '../models/Product.js';
import { SPEC_FIELDS, TEXT_FIELDS, parseQuery, wordPattern } from '../search.js';

export class RepositoryValidationError extends Error {
  constructor(message, errors = {}) {
    super(message);
    this.name = 'RepositoryValidationError';
    this.errors = errors;
  }
}

export class StockChangedError extends Error {
  constructor(stock) {
    super(`Stock changed to ${stock} while you were editing.`);
    this.name = 'StockChangedError';
    this.stock = stock;
  }
}

export class DuplicateSlugError extends Error {
  constructor(slug) {
    super(`A product with slug "${slug}" already exists.`);
    this.name = 'DuplicateSlugError';
    this.slug = slug;
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildQuery(filters = {}) {
  const query = {};

  // String() so an object such as { $ne: 'x' } can never become a query operator.
  if (filters.category) query.category = String(filters.category);
  if (filters.featured !== undefined) query.featured = filters.featured === true || filters.featured === 'true';
  if (filters.brand) query.brand = new RegExp(`^${escapeRegExp(filters.brand)}$`, 'i');
  if (filters.condition) {
    query.$or = [
      { conditionGrade: new RegExp(`^${escapeRegExp(filters.condition)}$`, 'i') },
      { condition: new RegExp(`^${escapeRegExp(filters.condition)}$`, 'i') },
    ];
  }
  if (filters.useCase) query.useCases = new RegExp(`^${escapeRegExp(filters.useCase)}$`, 'i');
  if (Array.isArray(filters.useCases) && filters.useCases.length) {
    query.useCases = { $in: filters.useCases.map((u) => new RegExp(`^${escapeRegExp(u)}$`, 'i')) };
  }
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    const min = Number(filters.minPrice);
    if (!Number.isNaN(min)) query.price = { ...query.price, $gte: min };
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    const max = Number(filters.maxPrice);
    if (!Number.isNaN(max)) query.price = { ...query.price, $lte: max };
  }
  if (filters.ram) query['specifications.ram'] = new RegExp(escapeRegExp(filters.ram), 'i');
  if (filters.storage) query['specifications.storage'] = new RegExp(escapeRegExp(filters.storage), 'i');
  if (filters.search) {
    // Every word must be somewhere in the product; "under 30k" is a price limit.
    const { words, minPrice, maxPrice } = parseQuery(filters.search);
    if (minPrice !== undefined) query.price = { ...query.price, $gte: Math.max(minPrice, query.price?.$gte ?? 0) };
    if (maxPrice !== undefined) query.price = { ...query.price, $lte: Math.min(maxPrice, query.price?.$lte ?? Infinity) };
    const fields = [...TEXT_FIELDS, ...SPEC_FIELDS.map((f) => `specifications.${f}`)];
    for (const word of words) {
      const pattern = wordPattern(word);
      query.$and = [...(query.$and || []), { $or: fields.map((field) => ({ [field]: pattern })) }];
    }
  }

  return query;
}

export async function list(filters = {}) {
  const docs = await Product.find(buildQuery(filters)).sort({ name: 1 }).lean({ virtuals: false });
  return docs.map(toPlain);
}

export async function getBySlug(slug) {
  const doc = await Product.findOne({ slug }).lean();
  return doc ? toPlain(doc) : null;
}

export async function create(data) {
  try {
    const doc = await Product.create(data);
    return toPlain(doc.toObject());
  } catch (err) {
    throw translateMongooseError(err, data.slug);
  }
}

/**
 * `expectedStock` (optional, also for updateStock): change the product only
 * if this many are still in stock; otherwise throws StockChangedError, so an
 * edit can't undo a sale made in the meantime.
 */
export async function update(slug, data, { expectedStock } = {}) {
  try {
    const payload = { ...data };
    delete payload.slug; // slug changes go through a dedicated rename, not a plain update
    const doc = await Product.findOneAndUpdate(matching(slug, expectedStock), payload, {
      returnDocument: 'after',
      runValidators: true,
      context: 'query',
    }).lean();
    if (!doc) await refuseIfStockChanged(slug, expectedStock);
    return doc ? toPlain(doc) : null;
  } catch (err) {
    throw translateMongooseError(err, slug);
  }
}

export async function remove(slug) {
  const res = await Product.deleteOne({ slug });
  return res.deletedCount > 0;
}

const matching = (slug, expectedStock) => (expectedStock === undefined ? { slug } : { slug, stock: expectedStock });

async function refuseIfStockChanged(slug, expectedStock) {
  if (expectedStock === undefined) return;
  const doc = await Product.findOne({ slug }, { stock: 1 }).lean();
  if (doc) throw new StockChangedError(Number(doc.stock ?? 0));
}

export async function updateStock(slug, quantity, { expectedStock } = {}) {
  const stock = Math.max(0, Math.floor(Number(quantity) || 0));
  const doc = await Product.findOneAndUpdate(matching(slug, expectedStock), { stock }, { returnDocument: 'after' }).lean();
  if (!doc) await refuseIfStockChanged(slug, expectedStock);
  return doc ? toPlain(doc) : null;
}

/**
 * Atomically take `qty` units out of stock, only if at least that many are
 * left. Returns the updated product, or null when there isn't enough stock
 * (so two simultaneous orders can never both buy the last unit).
 * `session` (also for restoreStock): see src/atomically.js.
 */
export async function decrementStock(slug, qty, { session } = {}) {
  const doc = await Product.findOneAndUpdate(
    { slug: String(slug), stock: { $gte: qty } },
    { $inc: { stock: -qty } },
    { returnDocument: 'after', session }
  ).lean();
  return doc ? toPlain(doc) : null;
}

/** Put `qty` units back (undo a decrementStock when the order can't be saved). */
export async function restoreStock(slug, qty, { session } = {}) {
  const doc = await Product.findOneAndUpdate({ slug: String(slug) }, { $inc: { stock: qty } }, { returnDocument: 'after', session }).lean();
  return doc ? toPlain(doc) : null;
}

export async function slugExists(slug) {
  const count = await Product.countDocuments({ slug });
  return count > 0;
}

function toPlain(doc) {
  const { _id, __v, ...rest } = doc;
  return rest;
}

function translateMongooseError(err, slug) {
  if (err?.code === 11000) {
    return new DuplicateSlugError(slug);
  }
  if (err?.name === 'ValidationError') {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors || {})) {
      errors[field] = detail.message;
    }
    return new RepositoryValidationError('Validation failed', errors);
  }
  return err;
}

export const mongoProductRepository = {
  list,
  getBySlug,
  create,
  update,
  remove,
  updateStock,
  decrementStock,
  restoreStock,
  slugExists,
};
