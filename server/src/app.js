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
import { createProblemsRouter } from './routes/problems.js';
import { createReviewsRouter } from './routes/reviews.js';
import { withUndo } from './atomically.js';
import { createMemoryRateLimiter } from './rateLimit.js';
import { createMemoryProblemStore, createProblemLog, describeServerError, isDatabaseDown, UNAVAILABLE } from './problems.js';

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
 * @param options.settingsRepository / options.uploadRepository / options.orderRepository / options.reviewRepository
 * @param options.limiter     counts orders per visitor (see src/rateLimit.js);
 *                            serverless hosts must pass the MongoDB one
 * @param options.atomically  all-or-nothing changes (see src/atomically.js)
 * @param options.problems    the error log (see src/problems.js)
 * @param options.databaseWorks async () → boolean, for /health?deep=1
 * @param options.defaultSettings shop settings used until the owner saves some
 */
export function createApp(
  repository,
  {
    corsOrigins = [],
    auth,
    settingsRepository,
    uploadRepository,
    orderRepository,
    reviewRepository,
    atomically = withUndo,
    limiter = createMemoryRateLimiter(),
    problems = createProblemLog(createMemoryProblemStore()),
    databaseWorks = async () => true,
    defaultSettings,
    trustProxy = false,
  } = {}
) {
  if (!auth) throw new Error('createApp requires an auth object (see src/auth.js).');
  if (!settingsRepository || !uploadRepository || !orderRepository || !reviewRepository) {
    throw new Error('createApp requires settingsRepository, uploadRepository, orderRepository and reviewRepository.');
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

  // The Netlify Function answers /health itself (src/functionHandler.js).
  app.get('/health', async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      if (req.query.deep === undefined) return res.json({ ok: true });
      const db = await databaseWorks();
      res.status(db ? 200 : 503).json({ ok: db, db, settings: true });
    } catch (err) {
      next(err);
    }
  });
  app.use('/api/auth', (_req, res, next) => {
    res.set('Cache-Control', 'no-store'); // login responses carry a token
    next();
  });
  app.use('/api/auth', auth.createAuthRouter());
  app.use('/api/products', createProductsRouter(repository, auth));
  app.use('/api/settings', createSettingsRouter(settingsRepository, auth));
  app.use(
    '/api/orders',
    createOrdersRouter({ orderRepository, productRepository: repository, settingsRepository, atomically, limiter, defaultSettings }, auth)
  );
  app.use('/api/reviews', createReviewsRouter(reviewRepository, auth));
  app.use('/api/problems', createProblemsRouter({ problems, limiter }, auth));

  // 404 for anything else under /api
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // Requests that can't be read are the client's fault, not a server error.
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large.' });
    if (err instanceof URIError) return res.status(400).json({ error: 'That address is not valid.' });
    // Anything else Express or its body parser refuses, e.g. an unknown charset.
    if (err?.expose && err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: 'The request could not be read.' });
    }
    next(err);
  });

  // Central error handler: a clear answer for the customer, the cause for the owner.
  app.use(async (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const problem = describeServerError(err, req);
    const frames = String(err?.stack || '').split('\n').filter((l) => /^\s+at /.test(l)).slice(0, 8).join('\n');
    console.error(`[${problem.code}] ${problem.where}: ${problem.message}\n${frames}`);
    if (isDatabaseDown(err)) {
      problems.hold(problem); // can't be written now
      return res.status(503).set('Retry-After', '30').json(UNAVAILABLE);
    }
    await problems.record(problem);
    res.status(500).json({
      error: `Something went wrong on our side. Please try again. If it happens again, tell the shop this code: ${problem.code}.`,
      code: 'server_error',
      ref: problem.code,
    });
  });

  return app;
}
