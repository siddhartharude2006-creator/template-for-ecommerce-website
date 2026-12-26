/**
 * The real health check behind /health?deep=1. Plain /health only says that
 * the API is running; this one asks the database.
 *
 * Used by src/app.js (Node server) and src/functionHandler.js (Netlify).
 * The answer never says why something failed: anyone can call it. It is
 * reused for a few seconds, so calling it often doesn't load the database.
 */
import mongoose from 'mongoose';

/** Resolves when the connected database answers. */
export async function pingDatabase() {
  if (mongoose.connection.readyState !== 1) throw new Error('Not connected.');
  await mongoose.connection.db.admin().ping();
}

/** @param check rejects when the database can't be used. Returns () → Promise<boolean>. */
export function createDatabaseCheck(check, { timeoutMs = 5000, reuseMs = 5000, now = () => Date.now() } = {}) {
  let last; // { at, result }: `result` is a promise, so calls at the same moment share one ping
  return () => {
    if (last && now() - last.at < reuseMs) return last.result;
    let timer;
    const late = new Promise((resolve) => {
      timer = setTimeout(() => resolve(false), timeoutMs);
    });
    const asked = Promise.resolve().then(check).then(() => true, () => false);
    last = { at: now(), result: Promise.race([asked, late]).finally(() => clearTimeout(timer)) };
    return last.result;
  };
}
