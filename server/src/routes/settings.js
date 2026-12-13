/**
 * GET /api/settings  — public: the storefront loads shop name, address, PIN
 * codes, hours etc. from here at startup (services/apiClient.js getSettings).
 * PUT /api/settings  — admin only: Admin → Settings saves here.
 *
 * Validation uses src/shopSettings.js (a copy of the storefront's
 * services/shopSettings.js, kept identical by a test), so the server rejects
 * exactly what the admin form rejects, and never stores unvalidated input.
 */
import { Router } from 'express';
import { normalizeSettings, validateSettings } from '../shopSettings.js';

export function createSettingsRouter(settingsRepository, { requireAdmin }) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const saved = await settingsRepository.get();
      // 204 = nothing saved yet; the storefront then keeps its built-in file.
      if (!saved) return res.status(204).end();
      res.set('Cache-Control', 'no-cache');
      res.json(normalizeSettings(saved));
    } catch (err) {
      next(err);
    }
  });

  router.put('/', requireAdmin, async (req, res, next) => {
    try {
      const errors = validateSettings(req.body);
      if (Object.keys(errors).length) {
        return res.status(400).json({ error: Object.values(errors)[0], errors });
      }
      const saved = await settingsRepository.save(normalizeSettings(req.body));
      res.json(normalizeSettings(saved));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
