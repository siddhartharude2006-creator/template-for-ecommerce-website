/**
 * Login-lockout storage in MongoDB, for hosts where memory isn't shared
 * between requests (Netlify Functions). Same get/set/delete shape as the
 * in-memory store in src/auth.js. Rows delete themselves via a TTL index
 * one hour after their last update. Holds only an IP, a counter and a
 * timestamp — no passwords or tokens.
 */
import mongoose from 'mongoose';

const LoginAttemptSchema = new mongoose.Schema({
  ip: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  lockedUntil: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

const LoginAttempt = mongoose.models.LoginAttempt || mongoose.model('LoginAttempt', LoginAttemptSchema);

export const mongoLoginAttemptStore = {
  async get(ip) {
    const doc = await LoginAttempt.findOne({ ip }).lean();
    return doc ? { count: doc.count, lockedUntil: doc.lockedUntil } : null;
  },
  async set(ip, { count, lockedUntil }) {
    await LoginAttempt.updateOne(
      { ip },
      { ip, count, lockedUntil, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
      { upsert: true }
    );
  },
  async delete(ip) {
    await LoginAttempt.deleteOne({ ip });
  },
};
