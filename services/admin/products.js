import { saveJsonFile } from './storage.js';
import { apiClient, isBackendConfigured } from '../apiClient.js';

const STORAGE_MAP_KEY = 'admin_products_map';
const STORAGE_DELETED_KEY = 'admin_products_deleted';

const baseModules = import.meta.glob('../../product-data/*.json', { eager: true });
const BASE_PRODUCTS = Object.values(baseModules).map((m) => structuredClone(m.default || m));

function readOverrides() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_MAP_KEY) || '{}');
  } catch {
    return {};
  }
}

function readDeleted() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_DELETED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

/**
 * Backend mode: make this browser's admin lists match the live database.
 * The admin pages read products synchronously from a local copy, so on
 * page load we replace that copy with what the API returns (and hide
 * bundled products that are no longer in the database). No-op without a
 * backend. Returns true if the local copy was refreshed.
 */
export async function syncFromBackend() {
  if (!isBackendConfigured()) return false;
  const live = await apiClient.listProducts({ fresh: 1 }); // never a CDN copy
  const overrides = {};
  for (const product of live) overrides[product.slug] = product;
  const liveSlugs = new Set(live.map((p) => p.slug));
  const deleted = BASE_PRODUCTS.map((p) => p.slug).filter((slug) => !liveSlugs.has(slug));
  localStorage.setItem(STORAGE_MAP_KEY, JSON.stringify(overrides));
  localStorage.setItem(STORAGE_DELETED_KEY, JSON.stringify(deleted));
  return true;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function loadAll() {
  const overrides = readOverrides();
  const deleted = readDeleted();
  const merged = new Map();

  for (const product of BASE_PRODUCTS) {
    if (!deleted.has(product.slug)) {
      merged.set(product.slug, structuredClone(product));
    }
  }

  for (const [slug, product] of Object.entries(overrides)) {
    if (!deleted.has(slug)) {
      merged.set(slug, structuredClone(product));
    }
  }

  return Array.from(merged.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export function getBySlug(slug) {
  return loadAll().find((p) => p.slug === slug) || null;
}

export function ensureUniqueSlug(desiredSlug, existingSlug = null) {
  const clean = slugify(desiredSlug) || 'product';
  if (existingSlug && clean === existingSlug) return clean;

  const existing = new Set(loadAll().map((p) => p.slug));
  if (!existing.has(clean)) return clean;

  let index = 2;
  while (existing.has(`${clean}-${index}`)) {
    index += 1;
  }
  return `${clean}-${index}`;
}

export function validateProduct(product) {
  const errors = {};
  if (!product.name || !String(product.name).trim()) {
    errors.name = 'Please enter a product name.';
  }
  if (!['laptop', 'accessory', 'service'].includes(product.category)) {
    errors.category = 'Please choose a product type.';
  }
  const price = Number(product.price);
  if (Number.isNaN(price) || price < 0) {
    errors.price = 'Price must be 0 or higher.';
  }
  if (product.category !== 'service') {
    const stock = Number(product.stock);
    if (Number.isNaN(stock) || stock < 0) {
      errors.stock = 'Stock must be 0 or higher.';
    }
  }
  return errors;
}

export function saveToLocalStore(product) {
  const overrides = readOverrides();
  const deleted = readDeleted();
  deleted.delete(product.slug);
  overrides[product.slug] = structuredClone(product);
  localStorage.setItem(STORAGE_MAP_KEY, JSON.stringify(overrides));
  localStorage.setItem(STORAGE_DELETED_KEY, JSON.stringify([...deleted]));
}

/**
 * Backend mode: photos picked in the admin arrive as compressed `data:` URLs.
 * Upload each to the API and swap in its public URL, so products store a
 * short link instead of ~200 KB of inline text.
 */
async function uploadInlinePhotos(images = {}) {
  const cache = new Map();
  const toUrl = async (value) => {
    if (typeof value !== 'string' || !value.startsWith('data:')) return value;
    if (!cache.has(value)) cache.set(value, apiClient.uploadPhoto(value));
    return cache.get(value);
  };
  return {
    ...images,
    main: await toUrl(images.main),
    thumbnail: await toUrl(images.thumbnail),
    gallery: await Promise.all((images.gallery || []).map(toUrl)),
  };
}

export async function save(product, { exportFile = true } = {}) {
  const errors = validateProduct(product);
  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0];
    throw new Error(firstMsg);
  }

  const normalized = structuredClone(product);
  const originalSlug = normalized._originalSlug || null;
  normalized.slug = ensureUniqueSlug(normalized.slug || normalized.name, originalSlug);
  delete normalized._originalSlug;
  // The stock the form was opened with, so saving can't undo a sale made since.
  const loadedStock = normalized._loadedStock;
  delete normalized._loadedStock;

  // When a MongoDB-backed server/ is configured, this is the real write:
  // the owner's "Save" in the admin panel creates/updates the product in
  // the live database, and it appears on the storefront within a minute
  // (the CDN's copy of the list; no rebuild). Errors here propagate — the caller shows them via showToast,
  // so the owner knows the save didn't reach the database, rather than
  // silently only saving the local copy below.
  if (isBackendConfigured()) {
    if (normalized.images) normalized.images = await uploadInlinePhotos(normalized.images);
    if (originalSlug && originalSlug === normalized.slug) {
      const changes = { ...normalized };
      if (Number.isInteger(loadedStock)) {
        if (normalized.stock === loadedStock) delete changes.stock;
        else changes.expectedStock = loadedStock;
      }
      const saved = await apiClient.updateProduct(normalized.slug, changes);
      if (saved?.stock !== undefined) normalized.stock = saved.stock;
    } else if (originalSlug) {
      // Renamed slug: the API has no rename endpoint, so re-create under
      // the new slug, then remove the old document.
      await apiClient.createProduct(normalized);
      await apiClient.deleteProduct(originalSlug).catch(() => {});
    } else {
      await apiClient.createProduct(normalized);
    }
  }

  saveToLocalStore(normalized);

  let saveResult = { method: 'local', path: `product-data/${normalized.slug}.json` };
  if (isBackendConfigured()) {
    saveResult = { method: 'live' }; // already in the database — no file to download
  } else if (exportFile) {
    saveResult = await saveJsonFile(`product-data/${normalized.slug}.json`, normalized);
  }

  return { product: normalized, saveResult };
}

/** Returns the product as it was just before, for restoreProduct(). */
export async function deleteProduct(slug) {
  let removed = getBySlug(slug);
  if (isBackendConfigured()) {
    // The copy here may be older than the last sale.
    removed = await apiClient.getProduct(slug);
    await apiClient.deleteProduct(slug);
  }

  const overrides = readOverrides();
  delete overrides[slug];
  localStorage.setItem(STORAGE_MAP_KEY, JSON.stringify(overrides));

  const deleted = readDeleted();
  deleted.add(slug);
  localStorage.setItem(STORAGE_DELETED_KEY, JSON.stringify([...deleted]));
  return removed;
}

/** Undo deleteProduct(): the same product, at a new address if another product uses the old one by now. */
export async function restoreProduct(product) {
  const again = () => ({ ...product, slug: ensureUniqueSlug(product.slug) });
  let back = again();
  if (isBackendConfigured()) {
    try {
      back = await apiClient.createProduct(back);
    } catch (err) {
      if (err.status !== 409) throw err;
      await syncFromBackend(); // added on another device
      back = await apiClient.createProduct(again());
    }
  }
  saveToLocalStore(back);
  return back;
}

/**
 * `seen`: the stock number the admin was looking at when typing. If it has
 * changed since (a sale), nothing is written, the local copy takes the new
 * number, and the error has code 'stock_changed' and `stock`.
 */
export async function updateStock(slug, qty, { exportFile = false, seen } = {}) {
  const product = getBySlug(slug);
  if (!product) {
    throw new Error(`Product "${slug}" not found.`);
  }
  const nextQty = Math.max(0, Math.floor(Number(qty) || 0));
  product.stock = nextQty;

  if (isBackendConfigured()) {
    try {
      await apiClient.updateStock(slug, nextQty, seen);
    } catch (err) {
      if (err.code === 'stock_changed') {
        err.stock = err.data.stock;
        saveToLocalStore({ ...product, stock: err.stock });
      }
      throw err;
    }
  }

  saveToLocalStore(product);

  let saveResult = null;
  if (exportFile && !isBackendConfigured()) {
    saveResult = await saveJsonFile(`product-data/${product.slug}.json`, product);
  }
  return { product, saveResult };
}

export function resetAllProductOverrides() {
  localStorage.removeItem(STORAGE_MAP_KEY);
  localStorage.removeItem(STORAGE_DELETED_KEY);
}
