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
