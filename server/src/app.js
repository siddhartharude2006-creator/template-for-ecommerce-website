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

export function createApp(repository, { corsOrigins = [] } = {}) {
  const app = express();

  app.use(
    cors({
      origin: corsOrigins.length ? corsOrigins : true,
    })
  );
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/products', createProductsRouter(repository));

  // 404 for anything else under /api
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // Central error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
