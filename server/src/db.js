/**
 * Called by server/src/index.js (and server/scripts/migrate-json-to-mongo.js)
 * to open/close the one Mongoose connection the process uses.
 * No existing file serves this purpose. Reads MONGODB_URI from the
 * environment (never hardcoded) — the actual connection string/credentials
 * live only in the git-ignored server/.env, never in source.
 */
import mongoose from 'mongoose';

/**
 * Every copy of the Netlify function keeps its own connections, and the free
 * Atlas plan allows 500 in total, so each copy gets few and gives idle ones back.
 */
export const POOL = {
  maxPoolSize: 5, // more requests than this at once wait for a free connection…
  waitQueueTimeoutMS: 10000, // …but not for ever
  // A paused function can wake up with connections that died meanwhile: open new ones instead.
  maxIdleTimeMS: 60000,
  socketTimeoutMS: 30000, // a connection that stops answering is given up
  serverSelectionTimeoutMS: 8000,
};

export async function connectDb(uri, options = {}) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { ...POOL, ...options });
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
