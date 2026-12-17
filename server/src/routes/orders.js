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
 * Orders hold customer contact details, so only creating is public.
 */
import crypto from 'node:crypto';
import { Router } from 'express';
import { normalizeSettings } from '../shopSettings.js';

const MAX_LINES = 20;
const MAX_QTY = 10;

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
    phone: clean(body?.customer?.phone, 20),
    email: clean(body?.customer?.email, 120).toLowerCase(),
  };
  if (!customer.name) errors.name = 'Please enter your name.';
  if (customer.phone.replace(/\D/g, '').length < 10) errors.phone = 'Please enter a valid phone number.';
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
  if (!/^[a-z][a-z-]*$/.test(paymentMethod)) errors.paymentMethod = 'Choose a payment method.';

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  if (!rawItems.length) errors.items = 'Your cart is empty.';
  if (rawItems.length > MAX_LINES) errors.items = `An order can have at most ${MAX_LINES} different items.`;
  const lines = rawItems.slice(0, MAX_LINES).map((i) => ({
    slug: clean(i?.slug, 120),
    qty: Math.floor(Number(i?.qty)),
    image: clean(i?.image, 500),
  }));
  if (lines.some((l) => !l.slug || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY)) {
    errors.items = `Each item needs a quantity from 1 to ${MAX_QTY}.`;
  }

  return { errors, value: { customer, deliveryMethod, address, paymentMethod, lines, idempotencyKey: clean(body?.idempotencyKey, 80) } };
}

export function createOrdersRouter({ orderRepository, productRepository, settingsRepository }, { requireAdmin }) {
  const router = Router();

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
      const paidOnline = !['contact-owner', 'cod', 'pickup'].includes(value.paymentMethod);

      // Take the sold units out of stock atomically (services have no stock).
      // The checks above give friendly messages; this guards against two
      // orders racing for the last unit. On any failure, put stock back.
      const taken = [];
      const putBack = () => Promise.all(taken.map((i) => productRepository.restoreStock(i.slug, i.qty)));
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
          status: paidOnline ? 'Paid & Confirmed' : 'Confirmed (Pay on Delivery/Pickup)',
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
