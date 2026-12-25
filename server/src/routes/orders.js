/**
 * POST  /api/orders                  — public: the storefront checkout sends the
 *                                      cart here. Prices, stock and delivery
 *                                      charge are re-checked on the server from
 *                                      the product database and saved settings;
 *                                      nothing price-related is trusted from the
 *                                      browser.
 * GET   /api/orders[?fulfilment=]    — admin only: order history, newest first.
 * PATCH /api/orders/:id/fulfilment   — admin only: { fulfilment: "open"|"done" }.
 *
 * Orders hold customer contact details, so only creating is public. Creating
 * takes stock, so it is limited per visitor and per phone number; otherwise
 * a script (or a prankster) could mark the whole shop sold out.
 */
import crypto from 'node:crypto';
import { Router } from 'express';
import { normalizeSettings } from '../shopSettings.js';
import { visitorKey } from '../rateLimit.js';

const MAX_LINES = 20;
const MAX_QTY = 10;
// Mobile networks put many customers behind one IP address, so that limit is looser.
const VISITOR_LIMIT = { max: 10, windowMs: 60 * 60 * 1000 };
const PHONE_LIMIT = { max: 5, windowMs: 24 * 60 * 60 * 1000 };
// The shop has no payment gateway: every order is paid in person. A browser
// must never be able to say that an order is already paid.
const PAYMENT_METHODS = ['contact-owner', 'cod', 'pickup'];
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

  return { errors, value: { customer, deliveryMethod, address, paymentMethod, lines, idempotencyKey: clean(body?.idempotencyKey, 80) } };
}

export function createOrdersRouter({ orderRepository, productRepository, settingsRepository, limiter }, { requireAdmin }) {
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

  router.post('/', async (req, res, next) => {
    try {
      const { errors, value } = validateOrderInput(req.body);
      if (Object.keys(errors).length) return res.status(400).json({ error: Object.values(errors)[0], errors });

      // A double-clicked "Place order" must not create two orders.
      const existing = await orderRepository.findByIdempotencyKey(value.idempotencyKey);
      if (existing) return res.json(existing);

      const saved = await settingsRepository.get();
      const delivery = normalizeSettings(saved || {}).delivery;
      if (value.deliveryMethod === 'delivery' && saved) {
        if (!delivery.enabled || !delivery.pinCodes.includes(value.address.pinCode)) {
          return res.status(400).json({ error: 'Sorry, we do not deliver to that PIN code. Please choose store pickup.' });
        }
      }

      const items = [];
      for (const line of value.lines) {
        const product = await productRepository.getBySlug(line.slug);
        if (!product) return res.status(400).json({ error: `"${line.slug}" is no longer available.` });
        if (product.category !== 'service' && Number(product.stock ?? 0) < line.qty) {
          const left = Number(product.stock ?? 0);
          return res.status(409).json({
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

      const { blocked, release } = await countOrder(req.ip, value.customer.phone);
      if (blocked) {
        const phone = clean(saved?.shop?.phone, 20);
        res.set('Retry-After', String(blocked.retryAfter));
        return res.status(429).json({
          error: `You have already placed several orders. To order more, please contact the shop${phone ? ` on ${phone}` : ''}.`,
        });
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
          return res.status(409).json({ error: `"${item.name}" just went out of stock.` });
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
          total: subtotal + deliveryCharge,
        });
      } catch (err) {
        await putBack();
        throw err;
      }

      res.status(201).json(order);
    } catch (err) {
      next(err);
    }
  });

  router.get('/', requireAdmin, async (req, res, next) => {
    try {
      const fulfilment = ['open', 'done'].includes(req.query.fulfilment) ? req.query.fulfilment : undefined;
      res.set('Cache-Control', 'no-store');
      res.json(await orderRepository.list({ fulfilment }));
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/fulfilment', requireAdmin, async (req, res, next) => {
    try {
      const fulfilment = req.body?.fulfilment;
      if (!['open', 'done'].includes(fulfilment)) {
        return res.status(400).json({ error: 'fulfilment must be "open" or "done".' });
      }
      const updated = await orderRepository.setFulfilment(req.params.id, fulfilment);
      if (!updated) return res.status(404).json({ error: 'Order not found.' });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
