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
      if (order.idempotencyKey && orders.some((o) => o.idempotencyKey === order.idempotencyKey)) {
        throw Object.assign(new Error('An order with this key already exists.'), { name: 'DuplicateOrderError' });
      }
      const saved = { createdAt: new Date().toISOString(), readyAt: null, completedAt: null, cancelledAt: null, erasedAt: null, ...structuredClone(order) };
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
    /** Same answers as the MongoDB one; the cursor here is simply a position. */
    async page({ fulfilment, search = '', cursor, limit }) {
      const has = (value) => String(value || '').toLowerCase().includes(search.toLowerCase());
      const found = orders
        .filter((o) => !search || [o.id, o.customer.name, o.customer.email, o.customer.phone, o.note, ...o.items.flatMap((i) => i.serials || [])].some(has))
        .reverse();
      const tab = found.filter((o) => !fulfilment || o.fulfilment === fulfilment);
      const start = Number(cursor) || 0;
      const count = (f) => found.filter((o) => o.fulfilment === f).length;
      return structuredClone({
        orders: tab.slice(start, start + limit),
        next: tab.length > start + limit ? String(start + limit) : null,
        counts: { open: count('open'), done: count('done'), cancelled: count('cancelled') },
        openContacts: orders.filter((o) => o.fulfilment === 'open').map((o) => ({ id: o.id, phone: o.customer.phone })),
      });
    },
    async setDetails(id, { note, serials }) {
      const found = orders.find((o) => o.id === id);
      if (!found || (note && found.erasedAt)) return null;
      if (note !== undefined) found.note = note;
      for (const item of found.items) if (serials[item.slug]) item.serials = [...serials[item.slug]];
      return structuredClone(found);
    },
    async eraseCustomer(id) {
      const found = orders.find((o) => o.id === id && o.fulfilment !== 'open' && !o.erasedAt);
      if (!found) return null;
      Object.assign(found, { customer: { name: 'Removed', phone: '', email: '' }, address: null, note: '', erasedAt: new Date().toISOString() });
      return structuredClone(found);
    },
    async setFulfilment(id, fulfilment, { completedAt = new Date() } = {}) {
      const found = orders.find((o) => o.id === id && o.fulfilment !== 'cancelled' && !(fulfilment === 'open' && o.erasedAt));
      if (!found) return null;
      if (fulfilment === 'done' && found.fulfilment === 'done') return structuredClone(found);
      found.fulfilment = fulfilment;
      found.completedAt = fulfilment === 'done' ? completedAt.toISOString() : null;
      return structuredClone(found);
    },
    async cancel(id) {
      const found = orders.find((o) => o.id === id && o.fulfilment === 'open');
      if (!found) return null;
      found.fulfilment = 'cancelled';
      found.cancelledAt = new Date().toISOString();
      return structuredClone(found);
    },
    async uncancel(id) {
      const found = orders.find((o) => o.id === id && o.fulfilment === 'cancelled' && !o.erasedAt);
      if (!found) return null;
      Object.assign(found, { fulfilment: 'open', cancelledAt: null });
      return structuredClone(found);
    },
    async setReady(id, ready) {
      const found = orders.find((o) => o.id === id && o.fulfilment === 'open');
      if (!found) return null;
      found.readyAt = ready ? found.readyAt || new Date().toISOString() : null;
      return structuredClone(found);
    },
    async summary() {
      const open = orders.filter((o) => o.fulfilment === 'open');
      const last = open.at(-1);
      return { open: open.length, newest: last ? { id: last.id, createdAt: last.createdAt } : null };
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
