/**
 * Product-photo storage in MongoDB.
 *
 * Called by server/src/routes/uploads.js (POST /api/uploads, GET
 * /api/uploads/:id). Photos arrive already compressed to ≤150 KB WebP by the
 * admin panel (services/admin/image.js), so storing the bytes in a normal
 * collection is simple and needs no third-party image host or account.
 * Document: { data: Buffer, contentType: string, size: number }. No PII.
 */
import mongoose from 'mongoose';

const UploadSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

const Upload = mongoose.models.Upload || mongoose.model('Upload', UploadSchema);

export const mongoUploadRepository = {
  /** Store bytes, return { id }. */
  async save({ data, contentType }) {
    const doc = await Upload.create({ data, contentType, size: data.length });
    return { id: String(doc._id) };
  },
  /** Returns { data, contentType } or null when the id is unknown/invalid. */
  async get(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await Upload.findById(id).lean();
    return doc ? { data: Buffer.from(doc.data.buffer ?? doc.data), contentType: doc.contentType } : null;
  },
};
