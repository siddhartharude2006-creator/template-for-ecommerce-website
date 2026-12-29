import { adminConfig } from '../admin-config.js';
import { apiClient, isBackendConfigured, getAuthToken, getAuthTokenExpiry, clearAuthToken } from '../apiClient.js';

const SESSION_KEY = 'admin_session';
const SESSION_EXPIRES_KEY = 'admin_session_expires';
const ATTEMPTS_KEY = 'admin_attempts';
const LOCKOUT_KEY = 'admin_lockout_until';
const PASSWORD_HASH_KEY = 'admin_password_hash';

/**
 * Pure-JS SHA-256 fallback for non-HTTPS origins where crypto.subtle is unavailable
 */
function sha256Fallback(bytes) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((n) => n.toString(16).padStart(8, '0')).join('');
}

/**
 * Hash a plaintext password with SHA-256 (hex)
 */
export async function hashPassword(password) {
  const data = new TextEncoder().encode(String(password));
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Fallback(data);
}

export function getStoredPasswordHash() {
  return localStorage.getItem(PASSWORD_HASH_KEY) || adminConfig.passwordHash;
}

export function isLockedOut() {
  const until = Number(localStorage.getItem(LOCKOUT_KEY) || 0);
  if (until > Date.now()) {
    return true;
  }
  if (until && until <= Date.now()) {
    localStorage.removeItem(LOCKOUT_KEY);
    localStorage.removeItem(ATTEMPTS_KEY);
  }
  return false;
}

export function getLockoutRemainingMs() {
  const until = Number(localStorage.getItem(LOCKOUT_KEY) || 0);
  return Math.max(0, until - Date.now());
}

export function getFailedAttempts() {
  return Number(localStorage.getItem(ATTEMPTS_KEY) || 0);
}

/**
 * Attempt admin login with password (and, with two-step sign-in on, the
 * 6-digit code: the server answers `otp_required` when it needs one)
 */
export async function login(password, code) {
  // Backend mode: the server checks the password (and rate-limits attempts).
  // The browser-side hash below is only for the static, no-server setup.
  if (isBackendConfigured()) {
    const { expiresAt } = await apiClient.login(password, code);
    const token = crypto.randomUUID?.() || String(Date.now());
    localStorage.setItem(SESSION_KEY, token);
    localStorage.setItem(SESSION_EXPIRES_KEY, String(Math.min(Date.now() + adminConfig.sessionTTL, expiresAt)));
    return token;
  }

  if (isLockedOut()) {
    const mins = Math.ceil(getLockoutRemainingMs() / 60000);
    throw new Error(`Too many attempts. Please wait ${mins} minute(s) before trying again.`);
  }

  const candidateHash = await hashPassword(password);
  const expectedHash = getStoredPasswordHash();

  if (candidateHash !== expectedHash) {
    const attempts = getFailedAttempts() + 1;
    localStorage.setItem(ATTEMPTS_KEY, String(attempts));
    if (attempts >= adminConfig.maxAttempts) {
      localStorage.setItem(LOCKOUT_KEY, String(Date.now() + adminConfig.lockoutMs));
      throw new Error('Too many attempts. Login locked for 15 minutes.');
    }
    const remaining = adminConfig.maxAttempts - attempts;
    throw new Error(`Invalid password. ${remaining} attempt(s) left.`);
  }

  const token =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  localStorage.setItem(SESSION_KEY, token);
  localStorage.setItem(SESSION_EXPIRES_KEY, String(Date.now() + adminConfig.sessionTTL));
  localStorage.removeItem(ATTEMPTS_KEY);
  localStorage.removeItem(LOCKOUT_KEY);

  return token;
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_EXPIRES_KEY);
  clearAuthToken();
}

export function checkSession() {
  const token = localStorage.getItem(SESSION_KEY);
  const expires = Number(localStorage.getItem(SESSION_EXPIRES_KEY) || 0);
  if (!token || !expires || expires <= Date.now()) {
    logout();
    return false;
  }
  // Backend mode: the page session is only valid while the API token is.
  if (isBackendConfigured() && !getAuthToken()) {
    logout();
    return false;
  }
  return true;
}

export function refreshSession() {
  if (checkSession()) {
    const next = Date.now() + adminConfig.sessionTTL;
    // Backend mode: never outlive the API token.
    localStorage.setItem(SESSION_EXPIRES_KEY, String(isBackendConfigured() ? Math.min(next, getAuthTokenExpiry()) : next));
  }
}

export async function changePassword(currentPassword, newPassword) {
  if (isBackendConfigured()) {
    throw new Error('With the live server, the admin password is set on the server (ADMIN_PASSWORD in its settings), not here.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }
  const currentHash = await hashPassword(currentPassword);
  if (currentHash !== getStoredPasswordHash()) {
    throw new Error('Current password is incorrect.');
  }
  const newHash = await hashPassword(newPassword);
  localStorage.setItem(PASSWORD_HASH_KEY, newHash);
  localStorage.removeItem(ATTEMPTS_KEY);
  localStorage.removeItem(LOCKOUT_KEY);
  adminConfig.passwordHash = newHash;

  if (typeof fetch === 'function' && typeof window !== 'undefined' && window.location?.origin?.startsWith('http')) {
    try {
      await fetch('/__admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentHash, newHash }),
      });
    } catch {
      // Production static hosting does not expose dev endpoint; localStorage still persists
    }
  }

  return newHash;
}

export function requireAuth() {
  if (!checkSession()) {
    const currentPage = window.location.pathname;
    if (!currentPage.endsWith('/index.html') && !currentPage.endsWith('/admin/')) {
      sessionStorage.setItem('admin_redirect_after_login', window.location.href);
      window.location.replace('/admin/index.html?reason=expired');
    }
    return false;
  }
  refreshSession();
  return true;
}
