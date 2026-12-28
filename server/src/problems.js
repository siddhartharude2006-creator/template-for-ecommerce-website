/**
 * The shop's own error log: what went wrong on the server or in a customer's
 * browser, shown to the owner under Admin → Dashboard → Website Health.
 *
 * Called by src/app.js (server errors), src/routes/problems.js (browser
 * errors, the admin list) and src/functionHandler.js (database outages).
 * Storage is injected: createMemoryProblemStore below, or
 * repositories/problemRepository.js.
 *
 * Privacy: messages are scrubbed of anything that could identify a customer
 * (see scrub), and no IP address, page query or full browser string is kept.
 * Repeats of one problem share a row with a counter, so a flood stays small.
 */
import crypto from 'node:crypto';

/** Different problems kept per kind, so fake browser reports can't push out server errors. */
export const MAX_PER_KIND = 100;
const MAX_WAITING = 20;
const WRITE_TIMEOUT_MS = 1500;

/** The answer to customers while the database can't be reached (HTTP 503). */
export const UNAVAILABLE = {
  error: 'The shop cannot be reached right now. Please try again in a minute.',
  code: 'unavailable',
};

const DATABASE_DOWN = new Set([
  'MongoServerSelectionError',
  'MongooseServerSelectionError',
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
  'MongoPoolClearedError',
  'MongoNotConnectedError',
  'MongoTopologyClosedError',
  'MongoClientClosedError',
  'MongoWaitQueueTimeoutError',
  'DatabaseBusyError', // repositories/transaction.js
]);

/** True when the database can't be reached, as opposed to a fault in the shop's code. */
export function isDatabaseDown(err) {
  return DATABASE_DOWN.has(err?.name) || /buffering timed out|before initial connection is complete/i.test(err?.message || '');
}

/**
 * Text with everything recognisable as personal taken out: web addresses,
 * emails, phone and PIN numbers however they are written, keys, and quoted
 * values (database errors quote what the customer typed). A field name after
 * a word like "reading" stays, because it says where the fault is. A name in
 * the middle of a sentence can't be recognised, so our own code must never
 * put customer details into an error message.
 */
export function scrub(text, max = 300) {
  return String(text ?? '')
    .slice(0, 2000)
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ') // also stops a message from faking extra log lines
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, '[address]')
    .replace(/"(?:.*"|.*$)/, '"…"') // up to the last quote: a value can contain quotes itself
    .replace(/“[^”]*(”|$)/g, '“…”')
    .replace(/‘[^’]*(’|$)/g, '‘…’')
    .replace(/`[^`]*(`|$)/g, '`…`')
    .replace(/(\b(?:reading|setting|property|path|at) )?'([^']*)'/g, (all, before, inner) =>
      before && /^[A-Za-z_$][\w$.]{0,40}$/.test(inner) ? all : `${before || ''}'…'`
    )
    .replace(/[^\s@]+(@|%40)[^\s@]+/gi, '[email]')
    .replace(/\+?\p{Nd}(?:[^\p{L}\p{N}]{0,3}\p{Nd}){5,}/gu, '[number]')
    .replace(/(?<![\w-])(?!\w+Error\b)[\w-]{25,}/g, '[key]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** "/api/orders/ORD-1/fulfilment" → "/api/orders/…/fulfilment": the route, not whose order. */
export function routeName(method, path) {
  const parts = String(path || '').split('?')[0].split('/').filter(Boolean);
  if (parts[0] === 'api' && parts[1] !== 'auth' && parts.length > 2) parts[2] = '…';
  return `${method} /${parts.slice(0, 5).join('/')}`.slice(0, 120);
}

/** The same problem always gets the same code, so a customer can quote it to the shop. */
export function problemCode({ kind, message, where }) {
  return crypto.createHash('sha256').update(`${kind}|${where}|${message}`).digest('hex').slice(0, 6).toUpperCase();
}

export function describeServerError(err, req) {
  const problem = {
    kind: 'server',
    message: scrub(`${err?.name || 'Error'}: ${err?.message || err}`),
    where: scrub(routeName(req.method, req.originalUrl || req.path), 120),
  };
  return { ...problem, code: problemCode(problem) };
}

export function createMemoryProblemStore() {
  const rows = new Map();
  return {
    async add({ code, count = 1, at, ...rest }) {
      const old = rows.get(code);
      rows.set(code, { ...rest, code, count: (old?.count || 0) + count, firstAt: old?.firstAt ?? at, lastAt: at });
      const same = [...rows.values()].filter((r) => r.kind === rest.kind).sort((a, b) => b.lastAt - a.lastAt);
      for (const row of same.slice(MAX_PER_KIND)) rows.delete(row.code);
    },
    /** Newest first. */
    async list() {
      return [...rows.values()].sort((a, b) => b.lastAt - a.lastAt);
    },
    async clear() {
      rows.clear();
    },
  };
}

const withTimeout = (promise, ms) => {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out.')), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

/**
 * Wraps a store so that logging never breaks or holds up a request. What
 * can't be written (usually because the database is what failed) waits in
 * memory and is written by the next flush; it is lost if the host stops first.
 */
export function createProblemLog(store, { now = () => Date.now(), timeoutMs = WRITE_TIMEOUT_MS } = {}) {
  const waiting = new Map();

  function hold(problem) {
    const old = waiting.get(problem.code);
    if (!old && waiting.size >= MAX_WAITING) return;
    waiting.set(problem.code, { ...problem, at: problem.at ?? now(), count: (old?.count || 0) + (problem.count || 1) });
  }

  async function write(problem) {
    try {
      await withTimeout(store.add(problem), timeoutMs);
      return true;
    } catch {
      hold(problem);
      return false;
    }
  }

  return {
    hold,
    async record(problem) {
      await write({ ...problem, at: now() });
    },
    async flush() {
      const rows = [...waiting.values()];
      waiting.clear();
      for (let i = 0; i < rows.length; i += 1) {
        if (!(await write(rows[i]))) {
          rows.slice(i + 1).forEach(hold); // still down: don't wait for every row
          return;
        }
      }
    },
    list: () => store.list(),
    async clear() {
      waiting.clear();
      await store.clear();
    },
  };
}
