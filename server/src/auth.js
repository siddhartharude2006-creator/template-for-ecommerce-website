/**
 * Admin authentication for the API.
 *
 * Called by: server/src/app.js (mounts the /api/auth router and hands
 * requireAdmin to the product, settings and upload routers) and
 * server/src/index.js (builds it from ADMIN_PASSWORD / SESSION_SECRET).
 * No existing file serves this purpose; the browser-side check in
 * services/admin/auth.js only guards the admin *pages*, not the API.
 *
 * Reads no database. The password and signing secret come from environment
 * variables only — never from source or the repo. Tokens are stateless:
 * base64url({exp}) + "." + HMAC-SHA256(secret). Built on node:crypto, so no
 * extra dependency. Login is rate-limited per IP (5 failures → 15 min lock).
 */
import crypto from 'node:crypto';
import { Router } from 'express';

const b64url = (input) => Buffer.from(input).toString('base64url');

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** Default lockout store: process memory (fine for one long-running server). */
export function createMemoryAttemptStore() {
  const map = new Map();
  return {
    async get(ip) {
      return map.get(ip) || null;
    },
    async set(ip, entry) {
      map.set(ip, entry);
    },
    async delete(ip) {
      map.delete(ip);
    },
  };
}

export function createAuth({
  password,
  secret,
  ttlMs = 8 * 60 * 60 * 1000,
  maxAttempts = 5,
  lockoutMs = 15 * 60 * 1000,
  now = () => Date.now(),
  // Serverless hosts (Netlify Functions) don't share memory between requests,
  // so they pass a database-backed store with the same get/set/delete shape.
  attemptStore = createMemoryAttemptStore(),
} = {}) {
  if (!password || String(password).length < 8) {
    throw new Error('ADMIN_PASSWORD must be set to at least 8 characters.');
  }
  if (!secret || String(secret).length < 16) {
    throw new Error('SESSION_SECRET must be set to at least 16 characters.');
  }

  const sign = (payload) => crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  function issueToken() {
    const exp = now() + ttlMs;
    const payload = b64url(JSON.stringify({ exp }));
    return { token: `${payload}.${sign(payload)}`, expiresAt: exp };
  }

  function verifyToken(token) {
    if (typeof token !== 'string') return false;
    const [payload, sig, extra] = token.split('.');
    if (!payload || !sig || extra !== undefined) return false;
    const expected = sign(payload);
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return false;
    }
    try {
      const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return Number.isFinite(exp) && exp > now();
    } catch {
      return false;
    }
  }

  async function lockRemainingMs(ip) {
    const entry = await attemptStore.get(ip);
    return entry?.lockedUntil && entry.lockedUntil > now() ? entry.lockedUntil - now() : 0;
  }

  async function login(candidate, ip = 'unknown') {
    const remaining = await lockRemainingMs(ip);
    if (remaining) {
      return { ok: false, status: 429, error: `Too many attempts. Try again in ${Math.ceil(remaining / 60000)} minute(s).` };
    }
    if (!safeEqual(candidate ?? '', password)) {
      const entry = (await attemptStore.get(ip)) || { count: 0, lockedUntil: 0 };
      entry.count += 1;
      if (entry.count >= maxAttempts) {
        entry.lockedUntil = now() + lockoutMs;
        entry.count = 0;
        await attemptStore.set(ip, entry);
        return { ok: false, status: 429, error: `Too many attempts. Login locked for ${Math.round(lockoutMs / 60000)} minutes.` };
      }
      await attemptStore.set(ip, entry);
      return { ok: false, status: 401, error: `Invalid password. ${maxAttempts - entry.count} attempt(s) left.` };
    }
    await attemptStore.delete(ip);
    return { ok: true, ...issueToken() };
  }

  function requireAdmin(req, res, next) {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!verifyToken(token)) {
      return res.status(401).json({ error: 'Admin login required. Please sign in again.' });
    }
    next();
  }

  function createAuthRouter() {
    const router = Router();
    router.post('/login', async (req, res, next) => {
      try {
        const result = await login(req.body?.password, req.ip);
        if (!result.ok) return res.status(result.status).json({ error: result.error });
        res.json({ token: result.token, expiresAt: result.expiresAt });
      } catch (err) {
        next(err);
      }
    });
    router.get('/me', requireAdmin, (_req, res) => res.json({ ok: true }));
    return router;
  }

  return { login, verifyToken, requireAdmin, createAuthRouter };
}
