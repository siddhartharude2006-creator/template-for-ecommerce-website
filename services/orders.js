import { api } from './api.js';
import { getDeliveryCharge, requiresHighValueConfirmation } from './config.js';
import { cart } from './cart.js';
import { apiClient, isBackendConfigured } from './apiClient.js';
import { latestStatus } from './orderRefresh.js';

const ORDERS_KEY = 'laptop-shop-orders';
const PRODUCTS_OVERRIDES_KEY = 'admin_products_map';
const LAST_SUBMIT_KEY = 'laptop-shop-last-order-token';

function readOrders() {
  try {
    const raw = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeOrders(list) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
}

function generateOrderId() {
  const datePart = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${datePart}-${randPart}`;
}

export const orders = {
  getAll() {
    return readOrders().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  getById(orderId) {
    return readOrders().find((o) => o.id === orderId) || null;
  },

  /**
   * Ask the shop where these orders are now. Returns the ones it knows, up to
   * date, and keeps them in this browser if there is room.
   */
  async refreshStatus(list) {
    if (!isBackendConfigured()) return [];
    const fresh = await latestStatus(list, (key) => apiClient.findOrder(key));
    const byId = new Map(fresh.map((o) => [o.id, o]));
    try {
      if (fresh.length) writeOrders(readOrders().map((o) => byId.get(o.id) || o));
    } catch {
      // Storage is full: the page still shows the answer.
    }
    return fresh;
  },

  /** Keep a copy in this browser for the confirmation and My Orders pages. */
  remember(order) {
    writeOrders([...readOrders().filter((o) => o.id !== order.id), order]);
  },

  async placeOrder({
    customer,
    deliveryMethod,
    address = null,
    paymentMethod,
    paymentSimulation = 'success',
    idempotencyKey = '',
    expectedTotal,
  }) {
    if (idempotencyKey) {
      const existing = readOrders().find((o) => o.idempotencyKey === idempotencyKey);
      if (existing) return existing;
    }

    const lastSubmit = sessionStorage.getItem(LAST_SUBMIT_KEY);
    if (lastSubmit) {
      const [token, ts] = lastSubmit.split('|');
      if (token === idempotencyKey && Date.now() - Number(ts) < 10000) {
        const recent = readOrders().find((o) => o.idempotencyKey === idempotencyKey);
        if (recent) return recent;
      }
    }

    const items = [...(cart.items || [])];
    if (!items.length) {
      throw new Error('Your cart is empty.');
    }

    // Live mode: the server re-prices the cart, checks stock, takes stock out and
    // saves the order where the shop owner can see it (Admin → Orders). A copy is
    // kept in this browser so the confirmation and My Orders pages keep working.
    if (isBackendConfigured()) {
      const saved = await apiClient.createOrder({
        customer,
        deliveryMethod,
        address,
        paymentMethod,
        idempotencyKey,
        expectedTotal, // what the customer saw; the server refuses if it is now different
        items: items.map((i) => ({ slug: i.slug || i.productId, qty: Number(i.qty || i.quantity || 1), image: i.image })),
      });
      this.remember(saved);
      if (idempotencyKey) sessionStorage.setItem(LAST_SUBMIT_KEY, `${idempotencyKey}|${Date.now()}`);
      await cart.clear();
      return saved;
    }

    // Re-validate stock and fresh prices from catalog before confirming order
    const verifiedItems = [];
    for (const item of items) {
      const slug = item.slug || item.productId;
      const qty = Math.max(1, Number(item.qty || item.quantity || 1));
      const product = await api.getProduct(slug);
      if (!product) {
        throw new Error(`Product "${item.name || slug}" is no longer available.`);
      }
      if (product.category !== 'service') {
        const available = Number(product.stock ?? 0);
        if (available < qty) {
          throw new Error(
            available <= 0
              ? `"${product.name}" just went out of stock.`
              : `Only ${available} unit(s) of "${product.name}" remaining in stock.`
          );
        }
      }
      verifiedItems.push({
        slug: product.slug,
        name: product.name,
        category: product.category,
        price: Number(product.price || 0),
        qty,
        image: item.image,
      });
    }

    if (paymentSimulation === 'fail') {
      throw new Error('Payment authorization was declined (sandbox failure test). No order placed.');
    }

    const subtotal = verifiedItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const deliveryCharge = deliveryMethod === 'delivery' ? getDeliveryCharge(subtotal) : 0;
    const total = subtotal + deliveryCharge;

    // Deduct stock in local catalog overrides
    let overrides = {};
    try {
      overrides = JSON.parse(localStorage.getItem(PRODUCTS_OVERRIDES_KEY) || '{}');
    } catch {
      overrides = {};
    }
    for (const vItem of verifiedItems) {
      if (vItem.category !== 'service') {
        const current = await api.getProduct(vItem.slug);
        if (current) {
          overrides[vItem.slug] = {
            ...current,
            stock: Math.max(0, Number(current.stock ?? 0) - vItem.qty),
          };
        }
      }
    }
    localStorage.setItem(PRODUCTS_OVERRIDES_KEY, JSON.stringify(overrides));

    const order = {
      id: generateOrderId(),
      idempotencyKey,
      createdAt: new Date().toISOString(),
      // Paid in person: the shop has no online payments.
      status: 'Confirmed (Pay on Delivery/Pickup)',
      highValueConfirmation: requiresHighValueConfirmation(subtotal),
      customer,
      deliveryMethod,
      address,
      paymentMethod,
      items: verifiedItems,
      subtotal,
      deliveryCharge,
      total,
    };

    const list = readOrders();
    list.push(order);
    writeOrders(list);

    if (idempotencyKey) {
      sessionStorage.setItem(LAST_SUBMIT_KEY, `${idempotencyKey}|${Date.now()}`);
    }

    await cart.clear();
    return order;
  },
};
