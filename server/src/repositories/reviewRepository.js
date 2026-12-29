/**
 * Customer reviews in MongoDB (collection "reviews"). Tests use
 * tests/fakeRepositories.js. Input is validated by src/reviews.js first.
 */
import crypto from 'node:crypto';
import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema(
  {
    _id: String,
    name: { type: String, required: true },
    rating: { type: Number, required: true },
    text: { type: String, required: true },
    date: { type: String, required: true }, // "2026-12-28"
    source: String,
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Review = mongoose.models.Review || mongoose.model('Review', ReviewSchema);

const plain = (doc) =>
  doc && { id: doc._id, name: doc.name, rating: doc.rating, text: doc.text, date: doc.date, source: doc.source || '', hidden: Boolean(doc.hidden) };

export const mongoReviewRepository = {
  /** Newest first. */
  async list({ visibleOnly = false, limit }) {
    const docs = await Review.find(visibleOnly ? { hidden: false } : {}).sort({ date: -1, createdAt: -1 }).limit(limit).lean();
    return docs.map(plain);
  },
  count() {
    return Review.countDocuments();
  },
  async create(review) {
    return plain(await Review.create({ ...review, _id: crypto.randomUUID() }));
  },
  async update(id, review) {
    return plain(await Review.findOneAndUpdate({ _id: String(id) }, { $set: review }, { returnDocument: 'after' }).lean());
  },
  async remove(id) {
    return (await Review.deleteOne({ _id: String(id) })).deletedCount > 0;
  },
};
