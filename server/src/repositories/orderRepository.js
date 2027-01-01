/**
 * Order storage (MongoDB collection "orders").
 *
 * Called by server/src/routes/orders.js through the injected-repository
 * pattern; tests use tests/fakeRepositories.js. Holds customer PII (name,
 * phone, email, delivery address), so the routes only expose reads to the
 * admin. No credentials or card data are stored.
 */
import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    idempotencyKey: { type: String, index: true, sparse: true },
    // The same key again, but unique, so the database itself refuses a second
    // order for it. A separate field: orders from before it existed don't have
    // it, so the index can always be built, whatever is already stored.
    onceKey: { type: String, unique: true, sparse: true },
    status: { type: String, required: true },
    fulfilment: { type: String, enum: ['open', 'done', 'cancelled'], default: 'open' },
    readyAt: { type: Date, default: null }, // can be collected, or is on its way
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    erasedAt: { type: Date, default: null }, // customer details removed
    highValueConfirmation: { type: Boolean, default: false },
    customer: { name: String, phone: String, email: String },
    deliveryMethod: { type: String, enum: ['pickup', 'delivery'], required: true },
    address: { type: mongoose.Schema.Types.Mixed, default: null },
    paymentMethod: { type: String, required: true },
    note: String, // the owner's own; never sent to customers
    items: [
      {
        _id: false,
        slug: String,
        name: String,
        category: String,
        price: Number,
        qty: Number,
        image: String,
        warrantyMonths: Number, // as promised when it was ordered
        serials: { type: [String], default: undefined },
      },
    ],
    subtotal: Number,
    deliveryCharge: Number,
    total: Number,
  },
  { timestamps: true }
);

// Admin → Orders, newest first: one tab, and the "All" tab.
OrderSchema.index({ fulfilment: 1, createdAt: -1, _id: -1 });
OrderSchema.index({ createdAt: -1, _id: -1 });

const Order = mongoose.models.Order || mongoose.model('Order', OrderSchema);

// Every order placed on the site has a value; an imported one may lack it, and is still to do.
const OPEN = { $in: ['open', null] };
const inTab = (fulfilment) => (fulfilment ? { fulfilment: fulfilment === 'open' ? OPEN : fulfilment } : {});

const iso = (date) => (date ? new Date(date).toISOString() : null);

function toPlain(doc) {
  if (!doc) return null;
  const { _id, __v, onceKey, createdAt, updatedAt, readyAt, completedAt, cancelledAt, erasedAt, ...rest } = doc;
  return { ...rest, createdAt: iso(createdAt), readyAt: iso(readyAt), completedAt: iso(completedAt), cancelledAt: iso(cancelledAt), erasedAt: iso(erasedAt) };
}

const containing = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

/** Orders whose number, customer, serial number or note contains `search`. */
function matching(search) {
  if (!search) return {};
  const text = containing(search);
  const fields = ['id', 'customer.name', 'customer.email', 'items.serials', 'note'].map((field) => ({ [field]: text }));
  // Phone numbers are stored as typed, so ignore spaces, dashes and a leading 0 or +91.
  if (/^[\d\s+()-]+$/.test(search)) {
    const digits = search.replace(/\D/g, '').slice(-10);
    for (const part of new Set([digits, digits.length < 10 ? digits.replace(/^(91|0)/, '') : digits])) {
      if (part.length >= 4) fields.push({ 'customer.phone': new RegExp([...part].join('\\D*')) });
    }
  }
  return { $or: fields };
}

/** Where the next page starts: after the order this was made from. */
const cursorOf = (doc) => `${doc.createdAt.getTime()}_${doc._id}`;
function after(cursor) {
  const [, time, id] = /^(\d{1,15})_([0-9a-f]{24})$/.exec(cursor || '') || [];
  if (!id) return {};
  const at = new Date(Number(time));
  return { createdAt: { $lte: at }, $and: [{ $or: [{ createdAt: { $lt: at } }, { _id: { $lt: new mongoose.Types.ObjectId(id) } }] }] };
}

export class DuplicateOrderError extends Error {
  constructor() {
    super('An order with this key already exists.');
    this.name = 'DuplicateOrderError';
  }
}

// `session` in the methods below: see src/atomically.js.
export const mongoOrderRepository = {
  /** Throws DuplicateOrderError when an order with the same idempotencyKey exists. */
  async create(order, { session } = {}) {
    try {
      const [doc] = await Order.create([{ ...order, onceKey: order.idempotencyKey }], { session });
      return toPlain(doc.toObject());
    } catch (err) {
      if (err?.code === 11000 && err.keyPattern?.onceKey) throw new DuplicateOrderError();
      throw err;
    }
  },
  async findByIdempotencyKey(key) {
    if (!key) return null;
    return toPlain(await Order.findOne({ idempotencyKey: key }).lean());
  },
  async get(id) {
    return toPlain(await Order.findOne({ id }).lean());
  },
  /** Newest first. filters.fulfilment: 'open' | 'done' | 'cancelled'. */
  async list({ fulfilment } = {}) {
    const docs = await Order.find(inTab(fulfilment)).sort({ createdAt: -1 }).limit(500).lean();
    return docs.map(toPlain);
  },
  /**
   * One page, newest first. `next` is the cursor of the following page, or
   * null; `counts` covers every order that matches the search; `openContacts`
   * is the phone number of every open order, to spot repeats.
   */
  async page({ fulfilment, search, cursor, limit }) {
    const found = matching(search);
    const [docs, groups, open] = await Promise.all([
      Order.find({ ...found, ...inTab(fulfilment), ...after(cursor) })
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1)
        .lean(),
      Order.aggregate([{ $match: found }, { $group: { _id: '$fulfilment', count: { $sum: 1 } } }]),
      Order.find({ fulfilment: OPEN }, { id: 1, 'customer.phone': 1 }).lean(),
    ]);
    const shown = docs.slice(0, limit);
    const counts = { open: 0, done: 0, cancelled: 0 };
    for (const { _id, count } of groups) counts[_id ?? 'open'] += count;
    return {
      orders: shown.map(toPlain),
      next: docs.length > limit ? cursorOf(shown.at(-1)) : null,
      counts,
      openContacts: open.map((o) => ({ id: o.id, phone: o.customer?.phone || '' })),
    };
  },
  /**
   * 'open' or 'done'. Null when there is no such order, it was cancelled, or
   * it should be reopened but its customer details are gone. An order that is
   * already done keeps its date, because its warranty runs from there.
   * `completedAt`: the day it was done before, when a reopening is undone.
   */
  async setFulfilment(id, fulfilment, { completedAt = new Date() } = {}) {
    if (fulfilment === 'open') {
      const query = { id, fulfilment: { $ne: 'cancelled' }, erasedAt: null };
      return toPlain(await Order.findOneAndUpdate(query, { fulfilment, completedAt: null }, { returnDocument: 'after' }).lean());
    }
    const query = { id, fulfilment: { $nin: ['cancelled', 'done'] } };
    const doc = await Order.findOneAndUpdate(query, { fulfilment, completedAt }, { returnDocument: 'after' }).lean();
    return toPlain(doc || (await Order.findOne({ id, fulfilment: 'done' }).lean()));
  },
  /**
   * Cancel an order that is still open. Returns it, or null when it isn't
   * open; one atomic update, so only one caller gets the order and puts its
   * stock back.
   */
  async cancel(id, { session } = {}) {
    const doc = await Order.findOneAndUpdate(
      { id, fulfilment: OPEN },
      { fulfilment: 'cancelled', cancelledAt: new Date() },
      { returnDocument: 'after', session }
    ).lean();
    return toPlain(doc);
  },
  /** A cancelled order is open again. Null when it isn't cancelled, or its customer details are gone. */
  async uncancel(id, { session } = {}) {
    const query = { id, fulfilment: 'cancelled', erasedAt: null };
    return toPlain(await Order.findOneAndUpdate(query, { fulfilment: 'open', cancelledAt: null }, { returnDocument: 'after', session }).lean());
  },
  /** An open order is ready (keeps its first date), or not after all. Null when it isn't open. */
  async setReady(id, ready) {
    const query = { id, fulfilment: OPEN };
    if (!ready) return toPlain(await Order.findOneAndUpdate(query, { readyAt: null }, { returnDocument: 'after' }).lean());
    const doc = await Order.findOneAndUpdate({ ...query, readyAt: null }, { readyAt: new Date() }, { returnDocument: 'after' }).lean();
    return toPlain(doc || (await Order.findOne(query).lean()));
  },
  /** { open: how many orders are still to do, newest: { id, createdAt } | null }. */
  async summary() {
    const [open, newest] = await Promise.all([
      Order.countDocuments({ fulfilment: OPEN }),
      Order.findOne({ fulfilment: OPEN }, { id: 1, createdAt: 1 }).sort({ createdAt: -1, _id: -1 }).lean(),
    ]);
    return { open, newest: newest ? { id: newest.id, createdAt: iso(newest.createdAt) } : null };
  },
  /**
   * The owner's note, and serial numbers as { slug: [..] }; what is left out
   * stays. Null when a note is given but the customer details were removed: a
   * page opened before that must not bring them back.
   */
  async setDetails(id, { note, serials }) {
    const $set = note === undefined ? {} : { note };
    const arrayFilters = Object.entries(serials).map(([slug, list], n) => {
      $set[`items.$[item${n}].serials`] = list;
      return { [`item${n}.slug`]: slug };
    });
    return toPlain(await Order.findOneAndUpdate({ id, ...(note ? { erasedAt: null } : {}) }, { $set }, { returnDocument: 'after', arrayFilters }).lean());
  },
  /** Remove who the customer was from an order that is finished. Null when it isn't, or was erased before. */
  async eraseCustomer(id) {
    const doc = await Order.findOneAndUpdate(
      { id, fulfilment: { $in: ['done', 'cancelled'] }, erasedAt: null },
      { $set: { customer: { name: 'Removed', phone: '', email: '' }, address: null, note: '', erasedAt: new Date() } },
      { returnDocument: 'after' }
    ).lean();
    return toPlain(doc);
  },
};
