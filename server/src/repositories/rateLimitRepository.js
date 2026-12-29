/**
 * The limiter from src/rateLimit.js, stored in MongoDB (collection
 * "ratelimits") for hosts where memory isn't shared between requests
 * (Netlify Functions). Each row holds a key (an IP or phone number, or a
 * two-step time slot), a counter and an end time, and deletes itself through
 * a TTL index when its window is over. No passwords, codes or tokens.
 */
import mongoose from 'mongoose';

const RateLimitSchema = new mongoose.Schema({
  _id: String, // the key; _id is always unique, so there is one row per key
  count: { type: Number, default: 0 },
  resetAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

const RateLimit = mongoose.models.RateLimit || mongoose.model('RateLimit', RateLimitSchema);

export const mongoRateLimiter = {
  async hit(key, { windowMs, lockAt = 0 }) {
    const now = new Date();
    const end = new Date(now.getTime() + windowMs);
    const active = { $gt: ['$resetAt', now] };
    // One atomic update: the count and its end time are decided by the
    // database from the current row, never from a value read earlier.
    const update = [
      { $set: { count: { $cond: [active, { $add: ['$count', 1] }, 1] }, resetAt: { $cond: [active, '$resetAt', end] } } },
      { $set: { resetAt: { $cond: [{ $eq: ['$count', lockAt] }, end, '$resetAt'] } } },
    ];
    const run = () =>
      RateLimit.findOneAndUpdate({ _id: key }, update, { upsert: true, returnDocument: 'after', updatePipeline: true }).lean();
    let row;
    try {
      row = await run();
    } catch (err) {
      if (err?.code !== 11000) throw err; // two first hits at once: the row exists now
      row = await run();
    }
    return { count: row.count, resetAt: row.resetAt.getTime() };
  },
  async undo(key) {
    await RateLimit.updateOne({ _id: key, count: { $gt: 0 } }, { $inc: { count: -1 } });
  },
  async clear(key) {
    await RateLimit.deleteOne({ _id: key });
  },
};
