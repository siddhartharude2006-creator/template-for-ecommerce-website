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
    status: { type: String, required: true },
    fulfilment: { type: String, enum: ['open', 'done', 'cancelled'], default: 'open', index: true },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    highValueConfirmation: { type: Boolean, default: false },
    customer: { name: String, phone: String, email: String },
    deliveryMethod: { type: String, enum: ['pickup', 'delivery'], required: true },
    address: { type: mongoose.Schema.Types.Mixed, default: null },
    paymentMethod: { type: String, required: true },
    items: [
      {
        _id: false,
        slug: String,
        name: String,
        category: String,
        price: Number,
        qty: Number,
        image: String,
      },
    ],
    subtotal: Number,
    deliveryCharge: Number,
    total: Number,
  },
  { timestamps: true }
);

const Order = mongoose.models.Order || mongoose.model('Order', OrderSchema);

function toPlain(doc) {
  if (!doc) return null;
  const { _id, __v, createdAt, updatedAt, completedAt, cancelledAt, ...rest } = doc;
  return {
    ...rest,
    createdAt: createdAt ? new Date(createdAt).toISOString() : null,
    completedAt: completedAt ? new Date(completedAt).toISOString() : null,
    cancelledAt: cancelledAt ? new Date(cancelledAt).toISOString() : null,
  };
}

export const mongoOrderRepository = {
  async create(order) {
    const doc = await Order.create(order);
    return toPlain(doc.toObject());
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
    const query = fulfilment ? { fulfilment } : {};
    const docs = await Order.find(query).sort({ createdAt: -1 }).limit(500).lean();
    return docs.map(toPlain);
  },
  /** 'open' or 'done'. Null when there is no such order, or it was cancelled. */
  async setFulfilment(id, fulfilment) {
    const doc = await Order.findOneAndUpdate(
      { id, fulfilment: { $ne: 'cancelled' } },
      { fulfilment, completedAt: fulfilment === 'done' ? new Date() : null },
      { returnDocument: 'after' }
    ).lean();
    return toPlain(doc);
  },
  /**
   * Cancel an order that is still open. Returns it, or null when it isn't
   * open; one atomic update, so only one caller gets the order and puts its
   * stock back.
   */
  async cancel(id) {
    const doc = await Order.findOneAndUpdate(
      { id, fulfilment: 'open' },
      { fulfilment: 'cancelled', cancelledAt: new Date() },
      { returnDocument: 'after' }
    ).lean();
    return toPlain(doc);
  },
};
