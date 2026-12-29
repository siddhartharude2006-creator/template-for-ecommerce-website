/**
 * Counting limits shared by the admin login lockout, one-time use of
 * two-step codes (src/auth.js) and the order limits (src/routes/orders.js).
 *
 * A limiter has three operations:
 *   hit(key, { windowMs, lockAt }) → { count, resetAt }
 *     Adds one and returns the new total. The count starts again once
 *     `windowMs` has passed since the first hit. When the total reaches
 *     `lockAt`, the window restarts, so a lockout lasts its full length.
 *   undo(key)   takes one hit back
 *   clear(key)  forgets the key
 * `hit` must be atomic: requests sent at the same moment each get a different
 * number, so none of them can slip past the limit together.
 *
 * This file has the in-memory version (one long-running server, and tests).
 * Netlify Functions don't share memory, so they use the MongoDB version in
 * repositories/rateLimitRepository.js.
 */
import net from 'node:net';

export function createMemoryRateLimiter({ now = () => Date.now() } = {}) {
  const rows = new Map();
  let prunedAt = now();
  const prune = () => {
    if (now() - prunedAt < 60 * 1000) return;
    prunedAt = now();
    for (const [key, row] of rows) if (row.resetAt <= now()) rows.delete(key);
  };
  return {
    async hit(key, { windowMs, lockAt = 0 }) {
      prune();
      const old = rows.get(key);
      const active = old && old.resetAt > now();
      const count = active ? old.count + 1 : 1;
      const resetAt = active && count !== lockAt ? old.resetAt : now() + windowMs;
      rows.set(key, { count, resetAt });
      return { count, resetAt };
    },
    async undo(key) {
      const row = rows.get(key);
      if (row && row.count > 0) row.count -= 1;
    },
    async clear(key) {
      rows.delete(key);
    },
  };
}

/** The first four groups (/64) of an IPv6 address, e.g. "2001:db8:0:1::/64". */
function ipv6Network(ip) {
  const [head, tail] = ip.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const missing = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  const groups = [...left, ...Array(missing).fill('0'), ...right].slice(0, 4);
  return `${groups.map((g) => parseInt(g, 16).toString(16)).join(':')}::/64`;
}

/**
 * The part of an IP address that identifies one visitor. One IPv6 connection
 * usually has a whole /64 block and can use a new address for every request,
 * so IPv6 visitors are counted by block. Returns null for a missing address.
 */
export function visitorKey(ip) {
  const address = String(ip || '').split('%')[0];
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return mapped[1];
  if (net.isIPv4(address)) return address;
  return net.isIPv6(address) ? ipv6Network(address) : null;
}
