/**
 * The error log from src/problems.js in MongoDB (collection "problems").
 * One row per different problem, with a counter. Rows delete themselves 30
 * days after the problem last happened (TTL index). Holds scrubbed text only.
 */
import mongoose from 'mongoose';
import { MAX_PER_KIND } from '../problems.js';

const ProblemSchema = new mongoose.Schema({
  _id: String, // the problem's code
  kind: { type: String, required: true },
  message: String,
  where: String,
  source: String,
  device: String,
  count: { type: Number, default: 0 },
  firstAt: Date,
  lastAt: { type: Date, required: true, index: { expireAfterSeconds: 30 * 24 * 60 * 60 } },
});

const Problem = mongoose.models.Problem || mongoose.model('Problem', ProblemSchema);

export const mongoProblemStore = {
  async add({ code, count = 1, at, ...rest }) {
    const when = new Date(at);
    const run = () =>
      Problem.findOneAndUpdate(
        { _id: code },
        { $set: { ...rest, lastAt: when }, $inc: { count }, $setOnInsert: { firstAt: when } },
        { upsert: true, returnDocument: 'before' }
      ).lean();
    let before;
    try {
      before = await run();
    } catch (err) {
      if (err?.code !== 11000) throw err; // two first reports at once: the row exists now
      before = await run();
    }
    if (before) return;
    const extra = await Problem.find({ kind: rest.kind }, { _id: 1 }).sort({ lastAt: -1 }).skip(MAX_PER_KIND).lean();
    if (extra.length) await Problem.deleteMany({ _id: { $in: extra.map((r) => r._id) } });
  },
  async list() {
    const rows = await Problem.find().sort({ lastAt: -1 }).limit(2 * MAX_PER_KIND).lean();
    return rows.map(({ _id, __v, firstAt, lastAt, ...rest }) => ({
      ...rest,
      code: _id,
      firstAt: firstAt?.getTime(),
      lastAt: lastAt.getTime(),
    }));
  },
  async clear() {
    await Problem.deleteMany({});
  },
};
