/**
 * Netlify Function that serves the whole Express API (server/src/app.js)
 * on the same origin as the storefront: /api/* and /health are redirected
 * here by netlify.toml. Replaces the separate Render server, so there is no
 * sleeping host and no cross-site CORS.
 *
 * Needs these Netlify environment variables (never committed):
 *   MONGODB_URI, ADMIN_PASSWORD (>= 8 chars), SESSION_SECRET (>= 16 chars).
 * Optional: CORS_ORIGIN (comma-separated; same-origin calls don't need it),
 *   ADMIN_TOTP_SECRET (turns on two-step sign-in; see docs/admin-quickstart.md).
 *
 * The MongoDB connection and the Express app are cached at module level so
 * warm invocations reuse them; the login and order limits live in MongoDB because
 * serverless instances don't share memory.
 */
import serverless from 'serverless-http';
import { createApp } from '../../server/src/app.js';
import { connectDb } from '../../server/src/db.js';
import { applyClientIp } from '../../server/src/clientIp.js';
import { createAuth } from '../../server/src/auth.js';
import { mongoProductRepository } from '../../server/src/repositories/productRepository.js';
import { mongoSettingsRepository } from '../../server/src/repositories/settingsRepository.js';
import { mongoUploadRepository } from '../../server/src/repositories/uploadRepository.js';
import { mongoOrderRepository } from '../../server/src/repositories/orderRepository.js';
import { mongoRateLimiter } from '../../server/src/repositories/rateLimitRepository.js';
import { mongoSignInStore } from '../../server/src/repositories/signInRepository.js';

const BASE_PATH = '/.netlify/functions/api';
let handlerPromise;
let connectionPromise;

function connect() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set in the Netlify environment.');
  if (!connectionPromise) {
    connectionPromise = connectDb(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
      .catch((err) => {
        connectionPromise = undefined; // retry on the next request
        throw err;
      });
  }
  return connectionPromise;
}

function buildHandler() {
  const auth = createAuth({
    password: process.env.ADMIN_PASSWORD,
    secret: process.env.SESSION_SECRET,
    totpSecret: process.env.ADMIN_TOTP_SECRET,
    limiter: mongoRateLimiter,
    signIns: mongoSignInStore,
  });
  const app = createApp(mongoProductRepository, {
    corsOrigins: (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean),
    auth,
    settingsRepository: mongoSettingsRepository,
    uploadRepository: mongoUploadRepository,
    orderRepository: mongoOrderRepository,
    limiter: mongoRateLimiter,
    trustProxy: true, // Netlify's edge sets X-Forwarded-For
  });
  return serverless(app, {
    basePath: BASE_PATH,
    request: applyClientIp,
    binary: ['image/*'], // product photos: sent as bytes, not mangled as UTF-8 text
  });
}

export async function handler(event, context) {
  context.callbackWaitsForEmptyEventLoop = false; // keep the DB connection warm
  try {
    if (event.path.endsWith('/health')) {
      return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: '{"ok":true}' };
    }
    await connect();
    handlerPromise ||= Promise.resolve(buildHandler());
    return await (await handlerPromise)(event, context);
  } catch (err) {
    console.error('API function failed:', err.message);
    handlerPromise = undefined;
    return {
      statusCode: 500,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
}
