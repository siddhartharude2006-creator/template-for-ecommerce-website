/**
 * GET    /api/reviews      — public: the reviews the owner shows, newest first.
 * GET    /api/reviews/all  — admin only: hidden ones too.
 * POST   /api/reviews      — admin only: add one (also used to undo a delete).
 * PUT    /api/reviews/:id  — admin only: change, hide or show one.
 * DELETE /api/reviews/:id  — admin only.
 */
import { Router } from 'express';
import { MAX_REVIEWS, readReview } from '../reviews.js';

const PUBLIC_MAX = 12;
const NOT_FOUND = { error: 'That review no longer exists. Refresh the page.' };

export function createReviewsRouter(reviewRepository, { requireAdmin }) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const shown = await reviewRepository.list({ visibleOnly: true, limit: PUBLIC_MAX });
      res.set('Cache-Control', 'no-cache');
      res.json(shown.map(({ name, rating, text, date, source }) => ({ name, rating, text, date, source })));
    } catch (err) {
      next(err);
    }
  });

  router.get('/all', requireAdmin, async (_req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      res.json(await reviewRepository.list({ limit: MAX_REVIEWS }));
    } catch (err) {
      next(err);
    }
  });

  /** The review in the request, or null after answering with what is wrong. */
  const validReview = (req, res) => {
    const { review, errors } = readReview(req.body);
    if (!Object.keys(errors).length) return review;
    res.status(400).json({ error: Object.values(errors)[0], errors });
    return null;
  };

  router.post('/', requireAdmin, async (req, res, next) => {
    try {
      const review = validReview(req, res);
      if (!review) return;
      if ((await reviewRepository.count()) >= MAX_REVIEWS) {
        return res.status(409).json({ error: `There are already ${MAX_REVIEWS} reviews. Delete an old one first.` });
      }
      res.status(201).json(await reviewRepository.create(review));
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', requireAdmin, async (req, res, next) => {
    try {
      const review = validReview(req, res);
      if (!review) return;
      const saved = await reviewRepository.update(req.params.id, review);
      if (!saved) return res.status(404).json(NOT_FOUND);
      res.json(saved);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireAdmin, async (req, res, next) => {
    try {
      if (!(await reviewRepository.remove(req.params.id))) return res.status(404).json(NOT_FOUND);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
