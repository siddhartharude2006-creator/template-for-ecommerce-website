/**
 * Admin sign-in history in MongoDB (collection "signins"), used on Netlify.
 * Same shape as createMemorySignInStore in src/signInLog.js, which describes
 * what is and isn't kept. Rows delete themselves after 30 days (TTL index).
 */
import mongoose from 'mongoose';
import { KINDS, SHOWN_PER_KIND } from '../signInLog.js';

const SignInSchema = new mongoose.Schema({
  at: { type: Date, required: true, index: { expireAfterSeconds: 30 * 24 * 60 * 60 } },
  result: { type: String, required: true },
  network: String,
  device: String,
});

const SignIn = mongoose.models.SignIn || mongoose.model('SignIn', SignInSchema);

export const mongoSignInStore = {
  async add(entry) {
    await SignIn.create(entry);
  },
  async finish({ since, network, device }) {
    await SignIn.deleteMany({ result: 'no_code', at: { $gte: new Date(since) }, network, device });
  },
  async list() {
    const latest = (kind) => SignIn.find({ result: { $in: kind } }).sort({ at: -1 }).limit(SHOWN_PER_KIND).lean();
    const rows = (await Promise.all(KINDS.map(latest))).flat();
    return rows
      .map(({ at, result, network, device }) => ({ at: at.getTime(), result, network, device }))
      .sort((a, b) => b.at - a.at);
  },
};
