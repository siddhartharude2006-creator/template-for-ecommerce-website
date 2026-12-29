/**
 * Admin authentication for the API.
 *
 * Called by: server/src/app.js (mounts the /api/auth router and hands
 * requireAdmin to the product, settings, order and upload routers), and by
 * server/src/index.js and netlify/functions/api.mjs, which build it from
 * ADMIN_PASSWORD / SESSION_SECRET / ADMIN_TOTP_SECRET. The browser-side check
 * in services/admin/auth.js only guards the admin *pages*, not the API.
 *
 * The password and secrets come from environment variables only — never from
 * source or the repo. Tokens are stateless: base64url({exp}) + "." + HMAC,
 * signed with a key made from all three values, so changing any of them signs
 * every old session out. Login is limited per visitor (5 failures → 15 min
 * lock; src/rateLimit.js).
 *
 * Two-step sign-in is off until ADMIN_TOTP_SECRET is set. A value that isn't
 * a valid key is reported in Admin → Settings and otherwise ignored: refusing
 * it would lock the owner out or take the whole shop API down over a typo.
 */
import crypto from 'node:crypto';
import { Router } from 'express';
import { createMemoryRateLimiter, visitorKey } from './rateLimit.js';
import { createMemorySignInStore, describeDevice, kindOf, shortNetwork } from './signInLog.js';
import { STEP_MS, decodeSecret, decodeSetting, generateSecret, matchingStep, normalizeSecret, settingFor } from './totp.js';

const b64url = (input) => Buffer.from(input).toString('base64url');

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_LOGGED_FAILURES_PER_DAY = 200; // of each kind
const CODE_WAIT_MS = 10 * 60 * 1000;
const WRONG_CODES = { max: 20, windowMs: 60 * 60 * 1000 };

export function createAuth({
  password,
  secret,
  totpSecret = '',
  ttlMs = 8 * 60 * 60 * 1000,
  maxAttempts = 5,
  lockoutMs = 15 * 60 * 1000,
  now = () => Date.now(),
  // Serverless hosts (Netlify Functions) don't share memory between requests,
  // so they pass database-backed versions of these two.
  limiter = createMemoryRateLimiter({ now }),
  signIns = createMemorySignInStore(),
} = {}) {
  if (!password || String(password).length < 8) {
    throw new Error('ADMIN_PASSWORD must be set to at least 8 characters.');
  }
  if (!secret || String(secret).length < 16) {
    throw new Error('SESSION_SECRET must be set to at least 16 characters.');
  }

  const totpKey = decodeSetting(totpSecret);
  const twoFactor = totpKey ? 'on' : normalizeSecret(totpSecret) ? 'invalid' : 'off';
  if (twoFactor === 'invalid') {
    console.error('ADMIN_TOTP_SECRET is not a valid setup key, so two-step sign-in is OFF.');
  }

  const signingKey = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify([String(password), totpKey ? normalizeSecret(totpSecret) : '']))
    .digest();
  const sign = (payload) => crypto.createHmac('sha256', signingKey).update(payload).digest('base64url');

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
    if (!safeEqual(sig, expected)) {
      return false;
    }
    try {
      const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return Number.isFinite(exp) && exp > now();
    } catch {
      return false;
    }
  }

  /** Keep a line for the owner's sign-in history. Never stops a login. */
  async function record(result, ip, userAgent) {
    try {
      if (result !== 'success') {
        const { count } = await limiter.hit(`signin-log:${kindOf(result)}`, { windowMs: DAY_MS });
        if (count > MAX_LOGGED_FAILURES_PER_DAY) return;
      }
      const from = { network: shortNetwork(ip), device: describeDevice(userAgent) };
      // Every two-step sign-in starts as "no code yet"; only unfinished ones stay listed.
      if (totpKey && result === 'success') await signIns.finish({ since: now() - CODE_WAIT_MS, ...from });
      await signIns.add({ at: now(), result, ...from });
    } catch (err) {
      console.error('Could not record a sign-in:', err.message);
    }
  }

  /** True once per code: a used code, and any older one, is refused (RFC 6238 §5.2). */
  async function useCode(code) {
    const step = matchingStep(totpKey, code, now());
    if (step === null) return false;
    const keep = { windowMs: 10 * STEP_MS };
    const { count } = await limiter.hit(`totp:${step}`, keep);
    if (count > 1) return false;
    // Up to two older codes are still inside the accepted time range.
    await limiter.hit(`totp:${step - 1}`, keep);
    await limiter.hit(`totp:${step - 2}`, keep);
    return true;
  }

  // Wrong codes from everywhere together. The limit per visitor is not enough:
  // someone who has the password could guess codes from thousands of addresses.
  // Only a person with the right password gets this far, so strangers can't use
  // it to keep the owner out, and a new password starts the count again.
  const wrongCodesKey = `totp-wrong:${sign('wrong-codes').slice(0, 16)}`;

  async function login(candidate, ip, { code = '', userAgent = '' } = {}) {
    const key = `login:${visitorKey(ip) || 'unknown'}`;
    // Count the attempt before looking at the password, so many guesses sent
    // at the same moment can't all be checked.
    const { count, resetAt } = await limiter.hit(key, { windowMs: lockoutMs, lockAt: maxAttempts });
    const waitMinutes = Math.max(1, Math.ceil((resetAt - now()) / 60000));
    if (count > maxAttempts) {
      return { ok: false, status: 429, error: `Too many attempts. Try again in ${waitMinutes} minute(s).` };
    }

    const fail = async (result, message, extra) => {
      await record(result, ip, userAgent);
      if (count >= maxAttempts) {
        return { ok: false, status: 429, error: `Too many attempts. Login locked for ${waitMinutes} minutes.` };
      }
      return { ok: false, status: 401, error: `${message} ${maxAttempts - count} attempt(s) left.`, ...extra };
    };

    if (!safeEqual(candidate ?? '', password)) return fail('wrong_password', 'Invalid password.');
    if (totpKey) {
      if (!String(code ?? '').trim()) {
        await limiter.undo(key); // right password, no code yet: not a failed guess
        const { count: asked } = await limiter.hit(`no-code:${key}`, { windowMs: CODE_WAIT_MS });
        if (asked === 1) await record('no_code', ip, userAgent);
        return { ok: false, status: 401, code: 'otp_required', error: 'Enter the 6-digit code from your authenticator app.' };
      }
      const all = await limiter.hit(wrongCodesKey, { windowMs: WRONG_CODES.windowMs });
      if (all.count > WRONG_CODES.max) {
        await record('wrong_code', ip, userAgent);
        const minutes = Math.max(1, Math.ceil((all.resetAt - now()) / 60000));
        return {
          ok: false,
          status: 429,
          error: `Too many wrong codes. If they were not yours, someone knows your password: change ADMIN_PASSWORD where your site is hosted and redeploy, then sign in. Otherwise try again in ${minutes} minute(s).`,
        };
      }
      if (!(await useCode(code))) {
        return fail('wrong_code', 'That code is wrong or was already used. Wait for the next one.', { code: 'otp_invalid' });
      }
    }
    if (totpKey) {
      await limiter.undo(wrongCodesKey);
      await limiter.clear(`no-code:${key}`);
    }
    await limiter.clear(key);
    await record('success', ip, userAgent);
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
        const result = await login(req.body?.password, req.ip, {
          code: req.body?.code,
          userAgent: req.get('user-agent'),
        });
        if (!result.ok) return res.status(result.status).json({ error: result.error, code: result.code });
        res.json({ token: result.token, expiresAt: result.expiresAt });
      } catch (err) {
        next(err);
      }
    });
    router.get('/me', requireAdmin, (_req, res) => res.json({ ok: true, twoFactor }));

    router.get('/sign-ins', requireAdmin, async (_req, res, next) => {
      try {
        res.json(await signIns.list());
      } catch (err) {
        next(err);
      }
    });

    // Setting up two-step sign-in. Nothing is stored here: the owner tests a
    // code first, then saves `setting` as ADMIN_TOTP_SECRET where the site is
    // hosted.
    router.post('/two-factor/new-key', requireAdmin, (_req, res) => {
      const secret = generateSecret();
      res.json({ secret, setting: settingFor(secret) });
    });
    router.post('/two-factor/test', requireAdmin, (req, res) => {
      const key = decodeSecret(req.body?.secret);
      if (!key) return res.status(400).json({ error: 'That is not a valid setup key.' });
      res.json({ ok: matchingStep(key, req.body?.code, now()) !== null });
    });
    return router;
  }

  return { login, verifyToken, requireAdmin, createAuthRouter };
}
