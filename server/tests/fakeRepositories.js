/**
 * Test doubles for the settings and upload repositories, same function
 * shape as src/repositories/settingsRepository.js and uploadRepository.js
 * (in-memory, no MongoDB). Used only by server/tests/*.test.js, together
 * with tests/fakeProductRepository.js. Hold synthetic test data only.
 */

export function createFakeSettingsRepository(initial = null) {
  let value = initial;
  return {
    async get() {
      return value ? structuredClone(value) : null;
    },
    async save(next) {
      value = structuredClone(next);
      return structuredClone(value);
    },
  };
}

export function createFakeUploadRepository() {
  const files = new Map();
  let counter = 0;
  return {
    async save({ data, contentType }) {
      counter += 1;
      const id = `up${counter}`;
      files.set(id, { data, contentType });
      return { id };
    },
    async get(id) {
      return files.get(id) || null;
    },
  };
}

export function createFakeOrderRepository() {
  const orders = [];
  return {
    async create(order) {
      const saved = { createdAt: new Date().toISOString(), completedAt: null, cancelledAt: null, ...structuredClone(order) };
      orders.push(saved);
      return structuredClone(saved);
    },
    async findByIdempotencyKey(key) {
      const found = key && orders.find((o) => o.idempotencyKey === key);
      return found ? structuredClone(found) : null;
    },
    async get(id) {
      const found = orders.find((o) => o.id === id);
      return found ? structuredClone(found) : null;
    },
    async list({ fulfilment } = {}) {
      return orders
        .filter((o) => !fulfilment || o.fulfilment === fulfilment)
        .map((o) => structuredClone(o))
        .reverse();
    },
    async setFulfilment(id, fulfilment) {
      const found = orders.find((o) => o.id === id && o.fulfilment !== 'cancelled');
      if (!found) return null;
      found.fulfilment = fulfilment;
      found.completedAt = fulfilment === 'done' ? new Date().toISOString() : null;
      return structuredClone(found);
    },
    async cancel(id) {
      const found = orders.find((o) => o.id === id && o.fulfilment === 'open');
      if (!found) return null;
      found.fulfilment = 'cancelled';
      found.cancelledAt = new Date().toISOString();
      return structuredClone(found);
    },
  };
}

export function createFakeReviewRepository() {
  let rows = [];
  let counter = 0;
  const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.order - a.order;
  const plain = ({ order: _order, ...row }) => structuredClone(row);
  return {
    async list({ visibleOnly = false, limit }) {
      return rows.filter((r) => !visibleOnly || !r.hidden).sort(newestFirst).slice(0, limit).map(plain);
    },
    async count() {
      return rows.length;
    },
    async create(review) {
      counter += 1;
      const row = { ...structuredClone(review), id: `review-${counter}`, order: counter };
      rows.push(row);
      return plain(row);
    },
    async update(id, review) {
      const row = rows.find((r) => r.id === id);
      return row ? plain(Object.assign(row, structuredClone(review))) : null;
    },
    async remove(id) {
      const before = rows.length;
      rows = rows.filter((r) => r.id !== id);
      return rows.length < before;
    },
  };
}
