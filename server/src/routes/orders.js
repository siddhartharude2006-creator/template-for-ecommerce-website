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
 * POST  /api/orders/track            — public: { id, phone } → where the order is
 *                                      now. Needs the order number and the phone
 *                                      number it was placed with; never returns
 *                                      who ordered it or the address.
 * GET   /api/orders/summary          — admin only: { open, newest } for the
 *                                      new-order alert in the admin.
 * GET   /api/orders[?fulfilment=]    — admin only: order history, newest first.
 *                                      With ?limit= one page of it: { orders,
 *                                      next, counts, openContacts }; also takes
 *                                      search and cursor (the last `next`).
 * PATCH /api/orders/:id/details      — admin only: { note, serials: { slug: [..] } }.
 * POST  /api/orders/:id/erase-customer — admin only: remove the name, contact
 *                                      details, address and note from a finished
 *                                      order. Can't be undone.
 * PATCH /api/orders/:id/fulfilment   — admin only: { fulfilment: "open"|"done"|
 *                                      "cancelled" }. Cancelling puts the stock
 *                                      back, once. Moving an order back to done
 *                                      may give the day it was done before
 *                                      ({ completedAt }), so that undoing a
 *                                      reopened order keeps its warranty dates.
 * PATCH /api/orders/:id/ready        — admin only: { ready: true|false }: an open
 *                                      order can be collected, or is on its way.
 * POST  /api/orders/:id/uncancel     — admin only: a cancelled order is open again
 *                                      and takes its stock, or nothing changes.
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
// Wrong order number and phone pairs. Right ones are not counted.
const TRACK_LIMIT = { max: 20, windowMs: 60 * 60 * 1000 };
// While an order is being saved, a repeat of it waits for the result.
const SAME_ORDER = { windowMs: 60 * 1000, checks: 10, waitMs: 500 };
// The shop has no payment gateway: every order is paid in person. A browser
// must never be able to say that an order is already paid.
const PAYMENT_METHODS = ['contact-owner', 'cod', 'pickup'];
const MIN_KEY_LENGTH = 32; // too short to be random: never look an order up by it
const FULFILMENT = ['open', 'done', 'cancelled'];
const MAX_PAGE = 500;
const MAX_NOTE = 1000;
const MAX_SERIAL = 60;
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

/** Checks { note, serials } against the order it is for. */
function validateDetails(body, order) {
  const refuse = (error) => ({ error });
  const { note, serials = {} } = body || {};
  if (note !== undefined && typeof note !== 'string') return refuse('The note must be text.');
  if (note?.trim().length > MAX_NOTE) return refuse(`The note can have at most ${MAX_NOTE} characters.`);
  if (serials === null || typeof serials !== 'object' || Array.isArray(serials)) return refuse('The serial numbers could not be read.');
  const value = { note: note?.trim(), serials: {} };
  for (const [slug, list] of Object.entries(serials)) {
    const item = order.items.find((i) => i.slug === slug);
    if (!item) return refuse('That item is not part of this order.');
    if (!Array.isArray(list) || list.some((s) => typeof s !== 'string')) return refuse('The serial numbers could not be read.');
    const filled = list.map((s) => s.trim()).filter(Boolean);
    if (filled.length > item.qty) return refuse(`"${item.name}" was ordered ${item.qty} time(s), so it can't have more serial numbers than that.`);
    if (filled.some((s) => s.length > MAX_SERIAL)) return refuse(`A serial number can have at most ${MAX_SERIAL} characters.`);
    value.serials[slug] = filled;
  }
  return { value };
}

/** The order as its customer may see it: without the owner's note. */
function forCustomer(order) {
  if (!order) return null;
  const { note: _note, ...rest } = order;
  return rest;
}

const lastTen = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

/** What the tracking page may show: nothing about who ordered, or where it goes. */
function forTracking(order) {
  const { id, fulfilment, createdAt, readyAt, completedAt, cancelledAt, deliveryMethod, subtotal, deliveryCharge, total } = order;
  return {
    id,
    fulfilment: fulfilment || 'open',
    createdAt,
    readyAt: readyAt || null,
    completedAt,
    cancelledAt,
    deliveryMethod,
    items: order.items.map(({ name, qty, price, warrantyMonths }) => ({ name, qty, price, warrantyMonths })),
    subtotal,
    deliveryCharge,
    total,
  };
}

/** The day an order was done before, as the admin page sent it back. Undefined when it can't be right. */
function earlierDate(value, order) {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  return time >= Date.parse(order?.createdAt) && time <= Date.now() ? new Date(time) : undefined;
}

export function createOrdersRouter({ orderRepository, productRepository, settingsRepository, atomically, limiter, defaultSettings }, { requireAdmin }) {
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

  /**
   * Cancel an open order and put its units back. Returns the order with the
   * names that could not be put back (deleted products), or null when it isn't open.
   */
  const cancelOrder = (id) =>
    atomically(async ({ session }) => {
      const order = await orderRepository.cancel(id, { session });
      if (!order) return null;
      const stockNotReturned = [];
      for (const { slug, name, qty, category } of order.items) {
        if (category === 'service') continue;
        try {
          if (!(await productRepository.restoreStock(slug, qty, { session }))) stockNotReturned.push(name);
        } catch (err) {
          if (session) throw err; // nothing was cancelled, so the owner can simply try again
          stockNotReturned.push(name);
        }
      }
      return { ...order, stockNotReturned };
    });

  /**
   * Open a cancelled order again. Its units were put back in stock, so they
   * have to be there still. Returns { order }, { missing: name } or {} when
   * the order isn't cancelled (any more).
   */
  async function uncancelOrder(id) {
    let missing;
    try {
      const order = await atomically(async ({ session, onUndo }) => {
        missing = undefined;
        const cancelled = await orderRepository.get(id);
        if (cancelled?.fulfilment !== 'cancelled' || cancelled.erasedAt) return null;
        for (const { slug, name, qty, category } of cancelled.items) {
          if (category === 'service') continue;
          if (!(await productRepository.decrementStock(slug, qty, { session }))) {
            missing = name;
            throw new Error('Not in stock.');
          }
          onUndo(() => productRepository.restoreStock(slug, qty));
        }
        const opened = await orderRepository.uncancel(id, { session });
        if (!opened) throw new Error('Someone else was first.'); // puts the stock back
        return opened;
      });
      return { order };
    } catch (err) {
      // A second click, or another tab, may have brought it back in the meantime.
      const now = await orderRepository.get(id);
      if (now && now.fulfilment !== 'cancelled') return {};
      if (missing) return { missing };
      throw err;
    }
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
        warrantyMonths: product.category === 'service' ? undefined : Number(product.warrantyMonths || 0),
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

    // Take the units out of stock and save the order, together or not at all.
    // The checks above give friendly messages; this guards against two
    // orders racing for the last unit.
    let soldOut;
    try {
      const order = await atomically(async ({ session, onUndo }) => {
        soldOut = undefined;
        for (const item of items) {
          if (item.category === 'service') continue; // services have no stock
          if (!(await productRepository.decrementStock(item.slug, item.qty, { session }))) {
            soldOut = item.name;
            throw new Error('Sold out.');
          }
          onUndo(() => productRepository.restoreStock(item.slug, item.qty));
        }
        return orderRepository.create(
          {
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
          },
          { session }
        );
      });
      return { status: 201, body: order };
    } catch (err) {
      await release().catch(() => {}); // the cause matters more; the count also expires by itself
      if (soldOut) return refuse(409, { error: `"${soldOut}" just went out of stock.`, code: 'stock_changed' });
      throw err;
    }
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
      // Sold out, perhaps to this very order: a first try so slow that its claim had ended.
      if (result.body.code === 'stock_changed') {
        const first = await orderRepository.findByIdempotencyKey(key);
        if (first) {
          await release();
          return earlierOrder(first);
        }
      }
      await release();
      return result;
    } catch (err) {
      if (!isDatabaseDown(err)) await release();
      // That slow first try was saved while this one was running: the database refused the second.
      if (err?.name === 'DuplicateOrderError') return earlierOrder(await orderRepository.findByIdempotencyKey(key));
      throw err;
    }
  }

  router.post('/', async (req, res, next) => {
    try {
      const { errors, value } = validateOrderInput(req.body);
      if (Object.keys(errors).length) return res.status(400).json({ error: Object.values(errors)[0], errors });
      const { status, body, headers = {} } = await placeOnce(value, req.ip);
      res.status(status).set(headers).json(body.id ? forCustomer(body) : body);
    } catch (err) {
      next(err);
    }
  });

  router.post('/check', async (req, res, next) => {
    try {
      const key = clean(req.body?.idempotencyKey, 80);
      res.set('Cache-Control', 'no-store');
      res.json({ order: key.length >= MIN_KEY_LENGTH ? forCustomer(await orderRepository.findByIdempotencyKey(key)) : null });
    } catch (err) {
      next(err);
    }
  });

  router.post('/track', async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const id = clean(req.body?.id, 40).replace(/^#/, '').toUpperCase();
      const phone = lastTen(clean(req.body?.phone, 30));
      if (!id || phone.length < 10) {
        return res.status(400).json({ error: 'Enter your order number and the 10-digit phone number you ordered with.' });
      }
      // Counted first and taken back when right, so guesses sent together can't slip past.
      const key = `track:${visitorKey(req.ip) || 'unknown'}`;
      const { count, resetAt } = await limiter.hit(key, { windowMs: TRACK_LIMIT.windowMs });
      if (count > TRACK_LIMIT.max) {
        await limiter.undo(key);
        return res
          .status(429)
          .set('Retry-After', String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))))
          .json({ error: 'Too many tries. Please wait an hour, or ask the shop.' });
      }
      const order = await orderRepository.get(id);
      // The same answer for a wrong number and a wrong phone: it must not say which orders exist.
      if (!order || lastTen(order.customer?.phone) !== phone) {
        return res.status(404).json({ error: 'We found no order with this number and phone. Check both, or ask the shop.', code: 'order_not_found' });
      }
      await limiter.undo(key);
      res.json(forTracking(order));
    } catch (err) {
      next(err);
    }
  });

  router.get('/summary', requireAdmin, async (_req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      res.json(await orderRepository.summary());
    } catch (err) {
      next(err);
    }
  });

  router.get('/', requireAdmin, async (req, res, next) => {
    try {
      const fulfilment = FULFILMENT.includes(req.query.fulfilment) ? req.query.fulfilment : undefined;
      res.set('Cache-Control', 'no-store');
      if (req.query.limit === undefined) return res.json(await orderRepository.list({ fulfilment }));
      const limit = Math.min(MAX_PAGE, Math.max(1, Math.floor(Number(req.query.limit)) || 50));
      res.json(await orderRepository.page({ fulfilment, limit, search: clean(req.query.search, 100).replaceAll('\0', ''), cursor: clean(req.query.cursor, 60) }));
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
      const before = fulfilment === 'done' ? await orderRepository.get(req.params.id) : null;
      const completedAt = req.body.completedAt ? earlierDate(req.body.completedAt, before) : undefined;
      const updated = cancelling
        ? await cancelOrder(req.params.id)
        : await orderRepository.setFulfilment(req.params.id, fulfilment, { completedAt });
      if (!updated) {
        const order = await orderRepository.get(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found.' });
        return res.status(409).json({
          error:
            order.fulfilment === 'cancelled'
              ? 'This order was already cancelled. Refresh the page to see it.'
              : order.erasedAt
                ? 'The customer details of this order were removed, so it cannot be reopened.'
                : 'This order is marked as done. Reopen it first if you want to cancel it.',
        });
      }
      // Told apart, so the page doesn't offer to undo what someone else did.
      res.json(before?.fulfilment === 'done' ? { ...updated, alreadyDone: true } : updated);
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/ready', requireAdmin, async (req, res, next) => {
    try {
      const ready = req.body?.ready;
      if (typeof ready !== 'boolean') return res.status(400).json({ error: 'ready must be true or false.' });
      const updated = await orderRepository.setReady(req.params.id, ready);
      if (updated) return res.json(updated);
      if (!(await orderRepository.get(req.params.id))) return res.status(404).json({ error: 'Order not found.' });
      res.status(409).json({ error: 'This order is no longer open. Refresh the page to see it.' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/uncancel', requireAdmin, async (req, res, next) => {
    try {
      const { order, missing } = await uncancelOrder(req.params.id);
      if (order) return res.json(order);
      if (missing) {
        return res.status(409).json({
          code: 'stock_changed',
          error: `"${missing}" is not in stock any more, so this order can't be brought back. Nothing was changed. If you still have it, correct its stock first.`,
        });
      }
      const now = await orderRepository.get(req.params.id);
      if (!now) return res.status(404).json({ error: 'Order not found.' });
      res.status(409).json({
        error: now.erasedAt ? 'The customer details of this order were removed, so it cannot be brought back.' : 'This order is not cancelled. Refresh the page to see it.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/details', requireAdmin, async (req, res, next) => {
    try {
      const order = await orderRepository.get(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      const { error, value } = validateDetails(req.body, order);
      if (error) return res.status(400).json({ error });
      const updated = await orderRepository.setDetails(req.params.id, value);
      if (!updated) return res.status(409).json({ error: 'The customer details of this order were removed, so it cannot have a note any more. Nothing was saved. Refresh the page.' });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/erase-customer', requireAdmin, async (req, res, next) => {
    try {
      const erased = await orderRepository.eraseCustomer(req.params.id);
      if (erased) return res.json(erased);
      const order = await orderRepository.get(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      res.status(409).json({
        error: order.erasedAt ? 'The customer details were already removed.' : 'This order is still open. Mark it as done or cancel it first.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
