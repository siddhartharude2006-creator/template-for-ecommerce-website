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
 * The connection, the app and /health are handled in
 * server/src/functionHandler.js; the login and order limits live in MongoDB because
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
import { mongoReviewRepository } from '../../server/src/repositories/reviewRepository.js';
import { mongoAtomically } from '../../server/src/repositories/transaction.js';
import { mongoRateLimiter } from '../../server/src/repositories/rateLimitRepository.js';
import { mongoSignInStore } from '../../server/src/repositories/signInRepository.js';
import { mongoProblemStore } from '../../server/src/repositories/problemRepository.js';
import { createFunctionHandler } from '../../server/src/functionHandler.js';
import { createProblemLog } from '../../server/src/problems.js';
import { pingDatabase } from '../../server/src/health.js';
// What the storefront shows until the owner saves Admin → Settings.
import builtInSettings from '../../content/shop-settings.json';

const BASE_PATH = '/.netlify/functions/api';
const problems = createProblemLog(mongoProblemStore);

function connect() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set in the Netlify environment.');
  return connectDb(process.env.MONGODB_URI);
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
    reviewRepository: mongoReviewRepository,
    atomically: mongoAtomically,
    limiter: mongoRateLimiter,
    problems,
    defaultSettings: builtInSettings,
    trustProxy: true, // Netlify's edge sets X-Forwarded-For
  });
  return serverless(app, {
    basePath: BASE_PATH,
    request: applyClientIp,
    binary: ['image/*'], // product photos: sent as bytes, not mangled as UTF-8 text
  });
}

export const handler = createFunctionHandler({ connect, buildHandler, ping: pingDatabase, problems, basePath: BASE_PATH });
