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
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const expires = Number(localStorage.getItem(TOKEN_EXPIRES_KEY) || 0);
    return token && expires > Date.now() ? token : null;
  } catch {
    return null; // the browser blocks storage: a customer can still ask about an order
  }
}

export function getAuthTokenExpiry() {
  return Number(localStorage.getItem(TOKEN_EXPIRES_KEY) || 0);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRES_KEY);
}

/** An error in words for a request that got no answer at all. */
export function connectionError(err, { offline = false } = {}) {
  const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
  let code = 'network';
  let message = 'We could not reach the shop. Check your internet connection and try again.';
  if (offline) {
    code = 'offline';
    message = 'You are offline. Connect to the internet and try again.';
  } else if (timedOut) {
    code = 'timeout';
    message = 'The shop is taking too long to answer. Please try again.';
  }
  return Object.assign(new Error(message), { code });
}

const TIMEOUT_MS = 30 * 1000;

async function request(path, options = {}) {
  const url = `${baseUrl()}${path}`;
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}) };

  // Reads are public; every write carries the admin token. Private reads
  // (order history) opt in with `auth: true`.
  const token = method === 'GET' && !options.auth ? null : getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const { auth: _auth, timeoutMs = TIMEOUT_MS, ...fetchOptions } = options;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  let res;
  let text;
  try {
    res = await fetch(url, { ...fetchOptions, method, headers, signal: abort.signal });
    if (res.status === 204) return null;
    text = await res.text(); // the connection can also drop here
  } catch (err) {
    throw connectionError(err, { offline: globalThis.navigator?.onLine === false });
  } finally {
    clearTimeout(timer);
  }

  let data = null;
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
        : data?.error || (res.status >= 500 ? 'The shop has a problem right now. Please try again in a minute.' : `Request to ${path} failed (HTTP ${res.status}).`);
    const err = new Error(message);
    err.status = res.status;
    err.errors = data?.errors;
    err.code = data?.code;
    err.data = data;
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
  /** `expectedStock`: the number the admin was looking at; the server refuses (409) if it changed since. */
  updateStock(slug, stock, expectedStock) {
    return request(`/api/products/${encodeURIComponent(slug)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ stock, expectedStock }),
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
    const { url } = await request('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
      timeoutMs: 90 * 1000, // a photo over a slow mobile connection
    });
    return `${baseUrl()}${url}`;
  },
  /** Public: the checkout sends the cart; the server re-prices it and returns the saved order. */
  createOrder(order) {
    return request('/api/orders', { method: 'POST', body: JSON.stringify(order) });
  },
  /** Public: the order placed with this key, or null when it never arrived. */
  async findOrder(idempotencyKey) {
    return (await request('/api/orders/check', { method: 'POST', body: JSON.stringify({ idempotencyKey }) })).order;
  },
  /** Public: where an order is now. 404 (code order_not_found) unless number and phone belong together. */
  trackOrder(id, phone) {
    return request('/api/orders/track', { method: 'POST', body: JSON.stringify({ id, phone }) });
  },
  /** Admin: { open, newest: { id, createdAt } | null }. */
  getOrderSummary() {
    return request('/api/orders/summary', { auth: true });
  },
  /** Admin: an open order can be collected (or is on its way), or not after all. */
  setOrderReady(id, ready) {
    return request(`/api/orders/${encodeURIComponent(id)}/ready`, { method: 'PATCH', body: JSON.stringify({ ready }), auth: true });
  },
  /** Admin: open a cancelled order again; takes its stock. */
  uncancelOrder(id) {
    return request(`/api/orders/${encodeURIComponent(id)}/uncancel`, { method: 'POST', auth: true });
  },
  /**
   * Admin: one page of orders, newest first: { orders, next, counts, openContacts }.
   * fulfilment: 'open' | 'done' | 'cancelled' | undefined (all); cursor: `next` of the page before.
   */
  listOrders({ fulfilment, search, cursor, limit = 50 } = {}) {
    return request(`/api/orders${toQueryString({ fulfilment, search, cursor, limit })}`, { auth: true });
  },
  /** Admin: { note, serials: { slug: ['5CD…'] } }. */
  setOrderDetails(id, details) {
    return request(`/api/orders/${encodeURIComponent(id)}/details`, { method: 'PATCH', body: JSON.stringify(details), auth: true });
  },
  /** Admin: remove the customer's details from a finished order. Final. */
  eraseOrderCustomer(id) {
    return request(`/api/orders/${encodeURIComponent(id)}/erase-customer`, { method: 'POST', auth: true });
  },
  /** Admin: 'done', back to 'open', or 'cancelled' (puts the stock back). `completedAt`: the day it was done before. */
  setOrderFulfilment(id, fulfilment, { completedAt } = {}) {
    return request(`/api/orders/${encodeURIComponent(id)}/fulfilment`, {
      method: 'PATCH',
      body: JSON.stringify({ fulfilment, completedAt }),
      auth: true,
    });
  },
  /** { ok, db, settings }. Throws when not healthy; the answer is then in err.data. */
  getHealth() {
    return request('/health?deep=1');
  },
  /** Admin: website problems of the last 30 days, newest first. */
  listProblems() {
    return request('/api/problems', { auth: true });
  },
  clearProblems() {
    return request('/api/problems', { method: 'DELETE' });
  },
  /** Fire and forget: a failed report must never cause another error. No login is sent. */
  reportProblem(report) {
    fetch(`${baseUrl()}/api/problems`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
      keepalive: true, // also when the customer is leaving the page
    }).catch(() => {});
  },
  /** Public: the reviews the owner chose to show, newest first. */
  listReviews() {
    return request('/api/reviews');
  },
  /** Admin: every review, hidden ones too. */
  listAllReviews() {
    return request('/api/reviews/all', { auth: true });
  },
  createReview(review) {
    return request('/api/reviews', { method: 'POST', body: JSON.stringify(review) });
  },
  updateReview(id, review) {
    return request(`/api/reviews/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(review) });
  },
  deleteReview(id) {
    return request(`/api/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  getSettings() {
    return request('/api/settings');
  },
  updateSettings(settings) {
    return request('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
  },
};
