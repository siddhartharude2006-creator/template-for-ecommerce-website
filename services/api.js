import { config } from './config.js';
import { apiClient, isBackendConfigured } from './apiClient.js';

const productModules = import.meta.glob('../product-data/*.json', { eager: true });
const BASE_PRODUCTS = Object.values(productModules).map((mod) => mod.default || mod);

function getMergedProducts() {
  try {
    const overrides = JSON.parse(localStorage.getItem('admin_products_map') || '{}');
    const deleted = new Set(JSON.parse(localStorage.getItem('admin_products_deleted') || '[]'));
    const map = new Map();
    for (const p of BASE_PRODUCTS) {
      if (!deleted.has(p.slug)) map.set(p.slug, p);
    }
    for (const [slug, p] of Object.entries(overrides)) {
      if (!deleted.has(slug)) map.set(slug, p);
    }
    return Array.from(map.values());
  } catch {
    return [...BASE_PRODUCTS];
  }
}

// API wrapper module
export const api = {
  baseUrl: config.baseUrl || '/',

  async fetchJson(endpoint, options = {}) {
    const url = new URL(endpoint, window.location.origin);

    const fetchOptions = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    };

    const response = await fetch(url, fetchOptions);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  },

  async getProducts(filters = {}) {
    // When a MongoDB-backed server/ is configured (config.backend.apiBaseUrl),
    // read the live catalog from it instead of the static product-data/*.json
    // files; the API implements the same filters, so nothing below changes.
    if (isBackendConfigured()) {
      return apiClient.listProducts(filters);
    }

    let list = getMergedProducts();

    if (filters.category) {
      list = list.filter((p) => p.category === filters.category);
    }
    if (filters.featured !== undefined) {
      list = list.filter((p) => Boolean(p.featured) === Boolean(filters.featured));
    }
    if (filters.brand) {
      const b = String(filters.brand).toLowerCase();
      list = list.filter((p) => p.brand && p.brand.toLowerCase() === b);
    }
    if (filters.condition) {
      const c = String(filters.condition).toLowerCase();
      list = list.filter(
        (p) =>
          (p.conditionGrade && p.conditionGrade.toLowerCase() === c) ||
          (p.condition && p.condition.toLowerCase() === c)
      );
    }
    if (filters.useCase) {
      const u = String(filters.useCase).toLowerCase();
      list = list.filter(
        (p) => Array.isArray(p.useCases) && p.useCases.some((item) => item.toLowerCase() === u)
      );
    }
    if (Array.isArray(filters.useCases) && filters.useCases.length) {
      const wanted = filters.useCases.map((u) => String(u).toLowerCase());
      list = list.filter(
        (p) =>
          Array.isArray(p.useCases) &&
          p.useCases.some((item) => wanted.includes(item.toLowerCase()))
      );
    }
    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      const min = Number(filters.minPrice);
      if (!Number.isNaN(min)) list = list.filter((p) => Number(p.price) >= min);
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      const max = Number(filters.maxPrice);
      if (!Number.isNaN(max)) list = list.filter((p) => Number(p.price) <= max);
    }
    if (filters.ram) {
      const ram = String(filters.ram).toLowerCase();
      list = list.filter(
        (p) => p.specifications?.ram && p.specifications.ram.toLowerCase().includes(ram)
      );
    }
    if (filters.storage) {
      const storage = String(filters.storage).toLowerCase();
      list = list.filter(
        (p) => p.specifications?.storage && p.specifications.storage.toLowerCase().includes(storage)
      );
    }
    if (filters.search) {
      const q = String(filters.search).trim().toLowerCase();
      if (q) {
        list = list.filter((p) => {
          const haystack = [
            p.name,
            p.brand,
            p.model,
            p.category,
            p.description,
            ...(p.tags || []),
            ...(p.useCases || []),
            ...Object.values(p.specifications || {}).flat(),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        });
      }
    }

    return list;
  },

  async getProduct(slug) {
    if (isBackendConfigured()) {
      try {
        return await apiClient.getProduct(slug);
      } catch (err) {
        if (err.status === 404) return null;
        throw err;
      }
    }

    const found = getMergedProducts().find((p) => p.slug === slug);
    if (found) return found;
    return null;
  },

  async getCart() {
    try {
      const cartJson = localStorage.getItem('laptop-shop-cart') || localStorage.getItem('cart');
      const parsed = cartJson ? JSON.parse(cartJson) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  async saveCart(cart) {
    localStorage.setItem('laptop-shop-cart', JSON.stringify(cart));
    localStorage.removeItem('cart');
  },
};
