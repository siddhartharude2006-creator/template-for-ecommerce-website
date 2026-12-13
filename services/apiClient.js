/**
 * Thin fetch wrapper for the optional MongoDB-backed product API (server/).
 *
 * Called by services/api.js (storefront reads) and services/admin/products.js
 * (admin create/update/delete/stock writes) — both check
 * `config.backend.apiBaseUrl` first and only use this module's calls when a
 * backend has actually been configured; see server/README.md for what
 * that config looks like. No other module reads or writes product data
 * over HTTP, so this is the one place that needs updating if the API's
 * request/response shape ever changes.
 *
 * Every function returns plain product objects (or arrays of them) in the
 * exact same shape as product-data/*.json, so callers don't need to know
 * whether a product came from the static catalog or from MongoDB.
 */
import { config } from './config.js';

function baseUrl() {
  return (config.backend?.apiBaseUrl || '').replace(/\/+$/, '');
}

export function isBackendConfigured() {
  return Boolean(baseUrl());
}

async function request(path, options = {}) {
  const url = `${baseUrl()}${path}`;
  const res = await fetch(url, {
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    ...options,
  });

  if (res.status === 204) return null;

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const message = data?.error || `Request to ${path} failed (HTTP ${res.status}).`;
    const err = new Error(message);
    err.status = res.status;
    err.errors = data?.errors;
    throw err;
  }

  return data;
}

function toQueryString(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(','));
    } else {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const apiClient = {
  listProducts(filters = {}) {
    return request(`/api/products${toQueryString(filters)}`);
  },
  getProduct(slug) {
    return request(`/api/products/${encodeURIComponent(slug)}`);
  },
  createProduct(product) {
    return request('/api/products', { method: 'POST', body: JSON.stringify(product) });
  },
  updateProduct(slug, product) {
    return request(`/api/products/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    });
  },
  updateStock(slug, stock) {
    return request(`/api/products/${encodeURIComponent(slug)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ stock }),
    });
  },
  deleteProduct(slug) {
    return request(`/api/products/${encodeURIComponent(slug)}`, { method: 'DELETE' });
  },
  getSettings() {
    return request('/api/settings');
  },
  updateSettings(settings) {
    return request('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
  },
};
