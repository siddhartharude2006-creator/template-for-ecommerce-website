/**
 * POST   /api/problems — public: a customer's browser reports a script error
 *                        (services/problemReporter.js). Scrubbed, small and
 *                        limited per visitor and in total.
 * GET    /api/problems — admin only: what went wrong in the last 30 days.
 * DELETE /api/problems — admin only: empty the list.
 */
import { Router } from 'express';
import { problemCode, scrub } from '../problems.js';
import { visitorKey } from '../rateLimit.js';
import { describeDevice } from '../signInLog.js';

const HOUR = 60 * 60 * 1000;
const VISITOR_MAX = 20;
const TOTAL_MAX = 300;

/** "https://shop/assets/main-a1.js?x" → "main-a1.js". */
const fileName = (v) => (typeof v === 'string' ? v : '').split(/[?#]/)[0].split('/').pop().replace(/[^\w.-]/g, '').slice(0, 80);
const pagePath = (v) => {
  const path = (typeof v === 'string' ? v : '').split(/[?#]/)[0];
  return /^\/[\w./-]{0,80}$/.test(path) ? path : '/';
};
const position = (v) => (Number.isInteger(v) && v > 0 && v < 1e7 ? v : 0);

export function createProblemsRouter({ problems, limiter }, { requireAdmin }) {
  const router = Router();

  router.post('/', async (req, res, next) => {
    try {
      const message = scrub(typeof req.body?.message === 'string' ? req.body.message : '');
      if (!message) return res.status(400).json({ error: 'Describe the problem in "message".' });
      const visitor = visitorKey(req.ip) || 'unknown';
      const mine = await limiter.hit(`problem-ip:${visitor}`, { windowMs: HOUR });
      // One visitor over their limit must not use up everybody's.
      const all = mine.count > VISITOR_MAX ? null : await limiter.hit('problem-all', { windowMs: HOUR });
      if (!all || all.count > TOTAL_MAX) return res.status(429).json({ error: 'Too many reports. Thank you, we have enough.' });

      const file = fileName(req.body.source);
      const line = position(req.body.line);
      const problem = { kind: 'browser', message, where: pagePath(req.body.page) };
      await problems.record({
        ...problem,
        code: problemCode(problem),
        source: file && line ? `${file}:${line}:${position(req.body.column)}` : file,
        device: describeDevice(req.get('user-agent')),
      });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  router.get('/', requireAdmin, async (_req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      res.json(await problems.list());
    } catch (err) {
      next(err);
    }
  });

  router.delete('/', requireAdmin, async (_req, res, next) => {
    try {
      await problems.clear();
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
