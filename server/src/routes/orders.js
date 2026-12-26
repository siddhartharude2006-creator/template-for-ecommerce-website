/**
 * POST  /api/orders                  — public: the storefront checkout sends the
 *                                      cart here. Prices, stock and delivery
 *                                      charge are re-checked on the server from
 *                                      the product database and saved settings;
 *                                      nothing price-related is trusted from the
 *                                      browser.
 * POST  /api/orders/check            — public: { idempotencyKey } → { order } or
 *                                      { order: null }. After a lost connection
 *                                      the checkout asks whether its order
 *                                      arrived. Only the browser that made the
 *                                      long random key knows it.
 * GET   /api/orders[?fulfilment=]    — admin only: order history, newest first.
 * PATCH /api/orders/:id/fulfilment   — admin only: { fulfilment: "open"|"done"|
 *                                      "cancelled" }. Cancelling puts the stock
 *                                      back, once, and can't be undone.
 *
 * Orders hold customer contact details, so only creating is public. Creating
 * takes stock, so it is limited per visitor and per phone number; otherwise
 * a script (or a prankster) could mark the whole shop sold out.
 */
import crypto from 'node:crypto';
import { Router } from 'express';
import { normalizeSettings } from '../shopSettings.js';
import { visitorKey } from '../rateLimit.js';
import { isDatabaseDown } from '../problems.js';

const MAX_LINES = 20;
const MAX_QTY = 10;
// Mobile networks put many customers behind one IP address, so that limit is looser.
const VISITOR_LIMIT = { max: 10, windowMs: 60 * 60 * 1000 };
const PHONE_LIMIT = { max: 5, windowMs: 24 * 60 * 60 * 1000 };
// While an order is being saved, a repeat of it waits for the result.
const SAME_ORDER = { windowMs: 60 * 1000, checks: 10, waitMs: 500 };
// The shop has no payment gateway: every order is paid in person. A browser
// must never be able to say that an order is already paid.
const PAYMENT_METHODS = ['contact-owner', 'cod', 'pickup'];
const MIN_KEY_LENGTH = 32; // too short to be random: never look an order up by it
const FULFILMENT = ['open', 'done', 'cancelled'];
const ORDER_STATUS = 'Confirmed (Pay on Delivery/Pickup)';

// Only text or numbers are accepted; an object would otherwise be stored as "[object Object]".
const clean = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').trim().slice(0, max);

function generateOrderId() {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const rand = crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase();
  return `ORD-${date}-${rand}`;
}

function validateOrderInput(body) {
  const errors = {};
  const customer = {
    name: clean(body?.customer?.name, 100),
    phone: clean(body?.customer?.phone, 30),
    email: clean(body?.customer?.email, 120).toLowerCase(),
  };
  if (!customer.name) errors.name = 'Please enter your name.';
  if (!/^(00)?(91)?0?[6-9]\d{9}$/.test(customer.phone.replace(/\D/g, ''))) errors.phone = 'Please enter a valid 10-digit Indian phone number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) errors.email = 'Please enter a valid email address.';

  const deliveryMethod = body?.deliveryMethod;
  if (!['pickup', 'delivery'].includes(deliveryMethod)) errors.deliveryMethod = 'Choose store pickup or delivery.';

  let address = null;
  if (deliveryMethod === 'delivery') {
    address = {
      pinCode: clean(body?.address?.pinCode, 6),
      city: clean(body?.address?.city, 80),
      street: clean(body?.address?.street, 200),
    };
    if (!/^\d{6}$/.test(address.pinCode)) errors.pinCode = 'Enter a valid 6-digit PIN code.';
    if (!address.city) errors.city = 'Please enter your city/area.';
    if (!address.street) errors.street = 'Please enter your street address.';
  }

  const paymentMethod = clean(body?.paymentMethod, 30);
  if (!PAYMENT_METHODS.includes(paymentMethod)) errors.paymentMethod = 'Choose a payment method.';

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  if (!rawItems.length) errors.items = 'Your cart is empty.';
  if (rawItems.length > MAX_LINES) errors.items = `An order can have at most ${MAX_LINES} different items.`;
  // The same product on several lines counts as one line, so the quantity limit holds.
  const bySlug = new Map();
  for (const i of rawItems.slice(0, MAX_LINES)) {
    const line = { slug: clean(i?.slug, 120), qty: Math.floor(Number(i?.qty)), image: clean(i?.image, 500) };
    const same = bySlug.get(line.slug);
    if (same) same.qty = line.qty >= 1 ? same.qty + line.qty : NaN;
    else bySlug.set(line.slug, line);
  }
  const lines = [...bySlug.values()];
  if (lines.some((l) => !l.slug || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY)) {
    errors.items = `Each item needs a quantity from 1 to ${MAX_QTY}.`;
  }

  // The total the customer saw. Optional: pages opened before this existed don't send it.
  const expectedTotal = typeof body?.expectedTotal === 'number' ? body.expectedTotal : undefined;
  return { errors, value: { customer, deliveryMethod, address, paymentMethod, lines, expectedTotal, idempotencyKey: clean(body?.idempotencyKey, 80) } };
}

export function createOrdersRouter({ orderRepository, productRepository, settingsRepository, limiter, defaultSettings }, { requireAdmin }) {
  const router = Router();

  /** Count this order. Returns { blocked, release }; `release` un-counts an order that wasn't saved. */
  async function countOrder(ip, phone) {
    const visitor = visitorKey(ip); // unknown address: only the phone limit applies
    const limits = [[`order-phone:${phone.replace(/\D/g, '').slice(-10)}`, PHONE_LIMIT]];
    if (visitor) limits.unshift([`order-ip:${visitor}`, VISITOR_LIMIT]);
    const counted = [];
    const release = () => Promise.all(counted.map((key) => limiter.undo(key)));
    for (const [key, { max, windowMs }] of limits) {
      const { count, resetAt } = await limiter.hit(key, { windowMs });
      counted.push(key);
      if (count > max) {
        await release();
        return { blocked: { retryAfter: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)) } };
      }
    }
    return { release };
  }

  /** Put a cancelled order's units back. Returns the names that could not be, e.g. deleted products. */
  async function returnStock(order) {
    const lines = order.items.filter((i) => i.category !== 'service');
    const results = await Promise.allSettled(lines.map((i) => productRepository.restoreStock(i.slug, i.qty)));
    return lines.filter((_, n) => !results[n].value).map((i) => i.name);
  }

  const refuse = (status, body, headers) => ({ status, body, headers });

  /** Check, take stock and save. Returns { status, body, headers }. */
  async function placeOrder(value, ip) {
    const saved = await settingsRepository.get();
    const settings = normalizeSettings(saved || defaultSettings || {});
    const { delivery } = settings;
    if (value.deliveryMethod === 'delivery') {
      if (!delivery.enabled || !delivery.pinCodes.includes(value.address.pinCode)) {
        return refuse(400, { error: 'Sorry, we do not deliver to that PIN code. Please choose store pickup.' });
      }
    }

    const items = [];
    for (const line of value.lines) {
      const product = await productRepository.getBySlug(line.slug);
      if (!product) return refuse(400, { error: `"${line.slug}" is no longer available.`, code: 'stock_changed' });
      if (product.category !== 'service' && Number(product.stock ?? 0) < line.qty) {
        const left = Number(product.stock ?? 0);
        return refuse(409, {
          code: 'stock_changed',
          error: left <= 0 ? `"${product.name}" just went out of stock.` : `Only ${left} unit(s) of "${product.name}" remaining in stock.`,
        });
      }
      items.push({
        slug: product.slug,
        name: product.name,
        category: product.category,
        price: Number(product.price || 0),
        qty: line.qty,
        image: line.image,
        stock: Number(product.stock ?? 0),
      });
    }

    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const deliveryCharge =
      value.deliveryMethod === 'delivery' && delivery.enabled && subtotal < delivery.freeDeliveryThreshold
        ? delivery.charge
        : 0;
    const total = subtotal + deliveryCharge;

    // Never sell at a total the customer has not seen.
    if (value.expectedTotal !== undefined && Math.abs(value.expectedTotal - total) >= 1) {
      return refuse(409, {
        code: 'price_changed',
        error: `The total is now ₹${total.toLocaleString('en-IN')}. Please check your order and place it again.`,
        subtotal,
        deliveryCharge,
        total,
      });
    }

    const { blocked, release } = await countOrder(ip, value.customer.phone);
    if (blocked) {
      const { phone } = settings.shop;
      return refuse(
        429,
        { error: `You have already placed several orders. To order more, please contact the shop${phone ? ` on ${phone}` : ''}.` },
        { 'Retry-After': String(blocked.retryAfter) }
      );
    }

    // Take the sold units out of stock atomically (services have no stock).
    // The checks above give friendly messages; this guards against two
    // orders racing for the last unit. On any failure, put stock back.
    const taken = [];
    const putBack = () => Promise.all([release(), ...taken.map((i) => productRepository.restoreStock(i.slug, i.qty))]);
    for (const item of items) {
      if (item.category === 'service') continue;
      if (!(await productRepository.decrementStock(item.slug, item.qty))) {
        await putBack();
        return refuse(409, { error: `"${item.name}" just went out of stock.`, code: 'stock_changed' });
      }
      taken.push(item);
    }

    let order;
    try {
      order = await orderRepository.create({
        id: generateOrderId(),
        idempotencyKey: value.idempotencyKey || undefined,
        status: ORDER_STATUS,
        fulfilment: 'open',
        highValueConfirmation: subtotal >= delivery.highValueThreshold,
        customer: value.customer,
        deliveryMethod: value.deliveryMethod,
        address: value.address,
        paymentMethod: value.paymentMethod,
        items: items.map(({ stock: _stock, ...rest }) => rest),
        subtotal,
        deliveryCharge,
        total,
      });
    } catch (err) {
      await putBack();
      throw err;
    }
    return { status: 201, body: order };
  }

  /** The order a repeated request is asking about, once the first request has saved it. */
  async function waitForSameOrder(key) {
    for (let i = 0; i < SAME_ORDER.checks; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, SAME_ORDER.waitMs));
      const order = await orderRepository.findByIdempotencyKey(key);
      if (order) return order;
    }
    return null;
  }

  /**
   * Pressing "Place order" twice, or again after a lost connection, must not
   * create two orders: only the first request with a key places it. The claim
   * is released before the answer is sent (a serverless host may stop right
   * after it), also for a refusal, so the customer can correct the order.
   */
  const earlierOrder = (order) =>
    order.fulfilment === 'cancelled'
      ? refuse(409, { code: 'order_cancelled', error: `Your earlier order ${order.id} was cancelled. If you still want these items, press Place Order again.` })
      : { status: 200, body: order };

  async function placeOnce(value, ip) {
    const key = value.idempotencyKey;
    if (!key) return placeOrder(value, ip);
    const claim = `order-key:${key}`;
    const saved = await orderRepository.findByIdempotencyKey(key);
    if (saved) return earlierOrder(saved);
    const { count } = await limiter.hit(claim, { windowMs: SAME_ORDER.windowMs });
    if (count > 1) {
      const same = await waitForSameOrder(key);
      if (same) return earlierOrder(same);
      return refuse(409, {
        code: 'in_progress',
        error: 'Your order is still being saved. Please wait a minute, then press Place Order again. It will not be ordered twice.',
      });
    }
    const release = () => limiter.clear(claim).catch(() => {}); // it also expires by itself
    try {
      // The first request may have finished since the check above.
      const justSaved = await orderRepository.findByIdempotencyKey(key);
      const result = justSaved ? earlierOrder(justSaved) : await placeOrder(value, ip);
      await release();
      return result;
    } catch (err) {
      if (!isDatabaseDown(err)) await release();
      throw err;
    }
  }

  router.post('/', async (req, res, next) => {
    try {
      const { errors, value } = validateOrderInput(req.body);
      if (Object.keys(errors).length) return res.status(400).json({ error: Object.values(errors)[0], errors });
      const { status, body, headers = {} } = await placeOnce(value, req.ip);
      res.status(status).set(headers).json(body);
    } catch (err) {
      next(err);
    }
  });

  router.post('/check', async (req, res, next) => {
    try {
      const key = clean(req.body?.idempotencyKey, 80);
      res.set('Cache-Control', 'no-store');
      res.json({ order: key.length >= MIN_KEY_LENGTH ? await orderRepository.findByIdempotencyKey(key) : null });
    } catch (err) {
      next(err);
    }
  });

  router.get('/', requireAdmin, async (req, res, next) => {
    try {
      const fulfilment = FULFILMENT.includes(req.query.fulfilment) ? req.query.fulfilment : undefined;
      res.set('Cache-Control', 'no-store');
      res.json(await orderRepository.list({ fulfilment }));
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/fulfilment', requireAdmin, async (req, res, next) => {
    try {
      const fulfilment = req.body?.fulfilment;
      if (!FULFILMENT.includes(fulfilment)) {
        return res.status(400).json({ error: 'fulfilment must be "open", "done" or "cancelled".' });
      }
      const cancelling = fulfilment === 'cancelled';
      const updated = cancelling
        ? await orderRepository.cancel(req.params.id)
        : await orderRepository.setFulfilment(req.params.id, fulfilment);
      if (!updated) {
        const order = await orderRepository.get(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found.' });
        return res.status(409).json({
          error:
            order.fulfilment === 'cancelled'
              ? 'This order was already cancelled. Refresh the page to see it.'
              : 'This order is marked as done. Reopen it first if you want to cancel it.',
        });
      }
      res.json(cancelling ? { ...updated, stockNotReturned: await returnStock(updated) } : updated);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
