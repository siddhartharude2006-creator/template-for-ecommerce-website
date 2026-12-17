/**
 * Called by server/src/index.js (and server/scripts/migrate-json-to-mongo.js)
 * to open/close the one Mongoose connection the process uses.
 * No existing file serves this purpose. Reads MONGODB_URI from the
 * environment (never hardcoded) — the actual connection string/credentials
 * live only in the git-ignored server/.env, never in source.
 */
import mongoose from 'mongoose';

export async function connectDb(uri, options = {}) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, options);
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
