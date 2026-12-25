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

const TOKEN_KEY = 'admin_api_token';
const TOKEN_EXPIRES_KEY = 'admin_api_token_expires';

/** Admin API token (backend mode). Null when missing or expired. */
export function getAuthToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  const expires = Number(localStorage.getItem(TOKEN_EXPIRES_KEY) || 0);
  return token && expires > Date.now() ? token : null;
}

export function getAuthTokenExpiry() {
  return Number(localStorage.getItem(TOKEN_EXPIRES_KEY) || 0);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRES_KEY);
}

async function request(path, options = {}) {
  const url = `${baseUrl()}${path}`;
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}) };

  // Reads are public; every write carries the admin token. Private reads
  // (order history) opt in with `auth: true`.
  const token = method === 'GET' && !options.auth ? null : getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const { auth: _auth, ...fetchOptions } = options;
  const res = await fetch(url, { ...fetchOptions, method, headers });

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
    // An expired/missing admin token: drop it so the admin panel asks for a new login.
    // (Not for the login call itself — a wrong password is also a 401.)
    const isLogin = path === '/api/auth/login';
    if (res.status === 401 && !isLogin) clearAuthToken();
    const message =
      res.status === 401 && !isLogin
        ? 'Your admin session expired. Please sign in again.'
        : data?.error || `Request to ${path} failed (HTTP ${res.status}).`;
    const err = new Error(message);
    err.status = res.status;
    err.errors = data?.errors;
    err.code = data?.code;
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
  /** Sign in; stores the token used by every later write. `code` is only needed with two-step sign-in on. */
  async login(password, code) {
    const { token, expiresAt } = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password, code }),
    });
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_EXPIRES_KEY, String(expiresAt));
    return { token, expiresAt };
  },
  /** Admin: { twoFactor: 'on' | 'off' | 'invalid' }. */
  getSignInStatus() {
    return request('/api/auth/me', { auth: true });
  },
  /** Admin: recent sign-ins and failed attempts, newest first. */
  listSignIns() {
    return request('/api/auth/sign-ins', { auth: true });
  },
  /** Admin: a new authenticator-app key. The server doesn't keep it. */
  newTwoFactorKey() {
    return request('/api/auth/two-factor/new-key', { method: 'POST' });
  },
  /** Admin: does this code match this key? */
  testTwoFactorCode(secret, code) {
    return request('/api/auth/two-factor/test', { method: 'POST', body: JSON.stringify({ secret, code }) });
  },
  /**
   * Upload a product photo (data URL from the admin's WebP compressor).
   * Returns the full, public URL to store on the product.
   */
  async uploadPhoto(dataUrl) {
    const { url } = await request('/api/uploads', { method: 'POST', body: JSON.stringify({ dataUrl }) });
    return `${baseUrl()}${url}`;
  },
  /** Public: the checkout sends the cart; the server re-prices it and returns the saved order. */
  createOrder(order) {
    return request('/api/orders', { method: 'POST', body: JSON.stringify(order) });
  },
  /** Admin: order history, newest first. fulfilment: 'open' | 'done' | undefined (all). */
  listOrders(fulfilment) {
    return request(`/api/orders${toQueryString({ fulfilment })}`, { auth: true });
  },
  /** Admin: mark an order 'done' (or back to 'open'). */
  setOrderFulfilment(id, fulfilment) {
    return request(`/api/orders/${encodeURIComponent(id)}/fulfilment`, {
      method: 'PATCH',
      body: JSON.stringify({ fulfilment }),
      auth: true,
    });
  },
  getSettings() {
    return request('/api/settings');
  },
  updateSettings(settings) {
    return request('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
  },
};
