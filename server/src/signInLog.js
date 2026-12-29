/**
 * What the shop owner sees under Admin → Settings → Recent sign-ins: when
 * someone tried to sign in, whether it worked, and roughly from where.
 *
 * Called by src/auth.js. Storage is injected: createMemorySignInStore below,
 * or repositories/signInRepository.js on Netlify. Only a shortened network
 * address and a "Chrome on Android" style label are kept, never the full IP
 * address, browser string, password or code.
 */
import { visitorKey } from './rateLimit.js';

export const SHOWN_PER_KIND = 10;

/**
 * Kinds are listed (and capped, in src/auth.js) separately, so a flood of
 * guesses can't push out the lines that matter: a sign-in that worked, or
 * someone who had the right password.
 */
export const KINDS = [['success'], ['wrong_code', 'no_code'], ['wrong_password']];
export const kindOf = (result) => KINDS.findIndex((kind) => kind.includes(result));

export function createMemorySignInStore() {
  const rows = [];
  const latest = (kind) => rows.filter((r) => kind.includes(r.result)).slice(-SHOWN_PER_KIND);
  return {
    async add(entry) {
      rows.push(entry);
      if (rows.length > 500) rows.shift();
    },
    /** Forget the unfinished two-step sign-ins that `success` has just completed. */
    async finish({ since, network, device }) {
      const done = (r) => r.result === 'no_code' && r.at >= since && r.network === network && r.device === device;
      rows.splice(0, rows.length, ...rows.filter((r) => !done(r)));
    },
    /** Newest first. */
    async list() {
      return KINDS.flatMap(latest).sort((a, b) => b.at - a.at);
    },
  };
}

/** "203.0.113.*" or "2001:db8:0:1::/64"; '' when unknown. */
export function shortNetwork(ip) {
  return (visitorKey(ip) || '').replace(/^(\d+\.\d+\.\d+)\.\d+$/, '$1.*');
}

export function describeDevice(userAgent) {
  const ua = String(userAgent || '');
  const pick = (pairs) => pairs.find(([pattern]) => pattern.test(ua))?.[1];
  const browser = pick([
    [/Edg/, 'Edge'],
    [/OPR|Opera/, 'Opera'],
    [/SamsungBrowser/, 'Samsung Internet'],
    [/Firefox|FxiOS/, 'Firefox'],
    [/Chrome|CriOS/, 'Chrome'],
    [/Safari/, 'Safari'],
  ]);
  const system = pick([
    [/Android/, 'Android'],
    [/iPhone|iPad/, 'iPhone or iPad'],
    [/Windows/, 'Windows'],
    [/Mac OS X/, 'Mac'],
    [/Linux|CrOS/, 'Linux'],
  ]);
  if (!browser) return system || 'Unknown device';
  return system ? `${browser} on ${system}` : browser;
}
