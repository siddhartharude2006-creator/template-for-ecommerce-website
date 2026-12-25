/**
 * Called by server/src/index.js (real server) and server/tests/*.test.js
 * (in-process, via supertest, with a fake repository — no network/DB needed).
 * No existing file serves this purpose — Express app factory for the new backend.
 * No secrets handled directly here (CORS origin list only); DB access is
 * delegated entirely to the injected repository.
 */
import express from 'express';
import cors from 'cors';
import { createProductsRouter } from './routes/products.js';
import { createSettingsRouter } from './routes/settings.js';
import { createUploadsRouter } from './routes/uploads.js';
import { createOrdersRouter } from './routes/orders.js';
import { createMemoryRateLimiter } from './rateLimit.js';

const UNSAFE_KEY = /^\$|^(__proto__|constructor|prototype)$/;

/** True when any key at any depth is a Mongo operator ($...) or a prototype key. */
export function hasUnsafeKeys(value, depth = 0) {
  if (depth > 20) return true;
  if (Array.isArray(value)) return value.some((v) => hasUnsafeKeys(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.keys(value).some((k) => UNSAFE_KEY.test(k) || hasUnsafeKeys(value[k], depth + 1));
  }
  return false;
}

// JSON bodies go to MongoDB (products, settings, orders); keys like "$set" or
// "__proto__" are never legitimate there, so refuse them up front.
function rejectUnsafeKeys(req, res, next) {
  if (hasUnsafeKeys(req.body)) return res.status(400).json({ error: 'Request contains field names that are not allowed.' });
  next();
}

/**
 * @param repository          product repository (see repositories/productRepository.js)
 * @param options.auth        required — from createAuth(); there is no way to
 *                            build the app with unprotected write routes
 * @param options.settingsRepository / options.uploadRepository / options.orderRepository
 * @param options.limiter     counts orders per visitor (see src/rateLimit.js);
 *                            serverless hosts must pass the MongoDB one
 */
export function createApp(
  repository,
  {
    corsOrigins = [],
    auth,
    settingsRepository,
    uploadRepository,
    orderRepository,
    limiter = createMemoryRateLimiter(),
    trustProxy = false,
  } = {}
) {
  if (!auth) throw new Error('createApp requires an auth object (see src/auth.js).');
  if (!settingsRepository || !uploadRepository || !orderRepository) {
    throw new Error('createApp requires settingsRepository, uploadRepository and orderRepository.');
  }
  const app = express();
  if (trustProxy) app.set('trust proxy', 1); // so login and order limits see the real client IP
  app.disable('x-powered-by');

  // netlify.toml's [[headers]] rules don't apply to Function responses, so
  // the API sets its own baseline security headers.
  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });

  app.use(cors({ origin: corsOrigins.length ? corsOrigins : true }));

  // Uploads parse their own (larger) JSON body, so mount before the global 100 KB parser.
  app.use('/api/uploads', createUploadsRouter(uploadRepository, auth));

  app.use(express.json());
  app.use(rejectUnsafeKeys);

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', (_req, res, next) => {
    res.set('Cache-Control', 'no-store'); // login responses carry a token
    next();
  });
  app.use('/api/auth', auth.createAuthRouter());
  app.use('/api/products', createProductsRouter(repository, auth));
  app.use('/api/settings', createSettingsRouter(settingsRepository, auth));
  app.use(
    '/api/orders',
    createOrdersRouter({ orderRepository, productRepository: repository, settingsRepository, limiter }, auth)
  );

  // 404 for anything else under /api
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // Malformed JSON bodies are the client's fault, not a server error.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, next) => {
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large.' });
    next(err);
  });

  // Central error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
