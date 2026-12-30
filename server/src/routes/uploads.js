/**
 * POST /api/uploads      — admin only. Body: { dataUrl: "data:image/webp;base64,..." }
 *                          Returns { url: "/api/uploads/<id>" }.
 * GET  /api/uploads/:id  — public, cached for a year (ids never change).
 *
 * Only WebP/PNG/JPEG, decoded size ≤ 400 KB (the admin panel compresses
 * photos to ≤150 KB first). Declared type is checked against the file's
 * magic bytes, so a renamed non-image can't be stored and served back.
 */
import express, { Router } from 'express';

const MAX_BYTES = 400 * 1024;
const TYPES = {
  'image/webp': (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  'image/png': (b) => b.length > 8 && b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG',
  'image/jpeg': (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
};

export function parseDataUrl(dataUrl) {
  const m = /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(String(dataUrl || ''));
  if (!m) return { error: 'Send the photo as a base64 data URL.' };
  const contentType = m[1].toLowerCase();
  if (!TYPES[contentType]) return { error: 'Only WebP, PNG or JPEG photos are allowed.' };
  const data = Buffer.from(m[2], 'base64');
  if (data.length > MAX_BYTES) return { error: 'Photo is too large (max 400 KB after compression).' };
  if (!TYPES[contentType](data)) return { error: 'File contents do not match its image type.' };
  return { data, contentType };
}

export function createUploadsRouter(uploadRepository, { requireAdmin }) {
  const router = Router();

  router.post('/', requireAdmin, express.json({ limit: '700kb' }), async (req, res, next) => {
    try {
      const parsed = parseDataUrl(req.body?.dataUrl);
      if (parsed.error) return res.status(400).json({ error: parsed.error });
      const { id } = await uploadRepository.save(parsed);
      res.status(201).json({ url: `/api/uploads/${id}` });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const file = await uploadRepository.get(req.params.id);
      if (!file) return res.status(404).json({ error: 'Photo not found.' });
      res.set({
        'Content-Type': file.contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        // Without this Netlify runs the function and reads the database for
        // every new visitor. "durable" shares one copy between its regions.
        'Netlify-CDN-Cache-Control': 'public, durable, max-age=31536000, immutable',
        'Cross-Origin-Resource-Policy': 'cross-origin',
        'X-Content-Type-Options': 'nosniff',
      });
      res.send(file.data);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
