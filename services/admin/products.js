import { saveJsonFile } from './storage.js';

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

export async function save(product, { exportFile = true } = {}) {
  const errors = validateProduct(product);
  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0];
    throw new Error(firstMsg);
  }

  const normalized = structuredClone(product);
  normalized.slug = ensureUniqueSlug(normalized.slug || normalized.name, normalized._originalSlug || null);
  delete normalized._originalSlug;

  saveToLocalStore(normalized);

  let saveResult = { method: 'local', path: `product-data/${normalized.slug}.json` };
  if (exportFile) {
    saveResult = await saveJsonFile(`product-data/${normalized.slug}.json`, normalized);
  }

  return { product: normalized, saveResult };
}

export function deleteProduct(slug) {
  const overrides = readOverrides();
  delete overrides[slug];
  localStorage.setItem(STORAGE_MAP_KEY, JSON.stringify(overrides));

  const deleted = readDeleted();
  deleted.add(slug);
  localStorage.setItem(STORAGE_DELETED_KEY, JSON.stringify([...deleted]));
}

export async function updateStock(slug, qty, { exportFile = false } = {}) {
  const product = getBySlug(slug);
  if (!product) {
    throw new Error(`Product "${slug}" not found.`);
  }
  const nextQty = Math.max(0, Math.floor(Number(qty) || 0));
  product.stock = nextQty;
  saveToLocalStore(product);

  let saveResult = null;
  if (exportFile) {
    saveResult = await saveJsonFile(`product-data/${product.slug}.json`, product);
  }
  return { product, saveResult };
}

export function resetAllProductOverrides() {
  localStorage.removeItem(STORAGE_MAP_KEY);
  localStorage.removeItem(STORAGE_DELETED_KEY);
}
