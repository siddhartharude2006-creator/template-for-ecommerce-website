/**
 * Backup and restore (Admin → Settings & Backup), without the page: what goes
 * into the ZIP, reading one back, and working out what a restore would change.
 *
 * Used by services/admin/pages/settings.js. Pure, so Node tests can import it:
 * the API client and the product save function are passed in.
 */
import { normalizeSettings, validateSettings } from '../shopSettings.js';
import { createZipBlob, parseZipArrayBuffer } from './storage.js';

const ORDERS_PER_PAGE = 200; // the server allows 500; smaller answers are safer on a slow connection
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/* ---------- Spreadsheet (CSV) ---------- */

// A cell starting with one of these (also full-width) can run as a formula in Excel.
const FORMULA_START = /^\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|^[\t\r\n]/;

/** One CSV cell. Customers type names and addresses, so text is made harmless first. */
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = String(value);
  if (FORMULA_START.test(text)) text = `'${text}`;
  return /[",;\t\r\n]|^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Indian mobile numbers as "98765 43210": Excel would read +91… as a sum and
 * 919876543210 as 9.19877E+11. Anything else stays as the customer typed it.
 */
export function phoneForSheet(phone) {
  const text = String(phone ?? '').trim();
  const digits = text.replace(/\D/g, '');
  if (!/^[\d\s+().-]+$/.test(text) || !/^(00)?(91)?0?[6-9]\d{9}$/.test(digits)) return text;
  return `${digits.slice(-10, -5)} ${digits.slice(-5)}`;
}

/** "2026-12-31 18:05" in India, wherever the computer is. India has no summer time. */
function indiaTime(iso) {
  const time = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(time) ? '' : new Date(time + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 16).replace('T', ' ');
}

const STATUS = { open: 'To do', done: 'Done', cancelled: 'Cancelled' };
const PAYMENT = { 'contact-owner': 'Arrange with shop', cod: 'Cash on delivery', pickup: 'Pay at pickup' };
const items = (order) => order.items || [];

const ORDER_COLUMNS = [
  ['Order number', (o) => o.id],
  ['Ordered on (India time)', (o) => indiaTime(o.createdAt)],
  ['Status', (o) => ((o.fulfilment || 'open') === 'open' && o.readyAt ? 'Ready or on its way' : STATUS[o.fulfilment || 'open'] || o.fulfilment)],
  ['Customer', (o) => o.customer?.name],
  ['Phone', (o) => phoneForSheet(o.customer?.phone)],
  ['Email', (o) => o.customer?.email],
  ['Pickup or delivery', (o) => (o.deliveryMethod === 'delivery' ? 'Delivery' : 'Pickup')],
  ['Street', (o) => o.address?.street],
  ['City', (o) => o.address?.city],
  ['PIN code', (o) => o.address?.pinCode],
  ['Items', (o) => items(o).map((i) => `${i.name} × ${i.qty} (₹${i.price} each)`).join('\n')],
  ['Serial numbers', (o) => items(o).flatMap((i) => (i.serials?.length ? [`${i.name}: ${i.serials.join(', ')}`] : [])).join('\n')],
  ['Items total (₹)', (o) => o.subtotal],
  ['Delivery charge (₹)', (o) => o.deliveryCharge],
  ['Total (₹)', (o) => o.total],
  ['Payment', (o) => PAYMENT[o.paymentMethod] || o.paymentMethod],
  ['Done on', (o) => indiaTime(o.completedAt)],
  ['Cancelled on', (o) => indiaTime(o.cancelledAt)],
  ['Customer details removed on', (o) => indiaTime(o.erasedAt)],
  ['Your note', (o) => o.note],
];

/** One row per order, so the Total column can be added up. The first character tells Excel it is UTF-8 (₹, हिन्दी). */
export function ordersCsv(orders) {
  const rows = [ORDER_COLUMNS.map(([title]) => title), ...orders.map((o) => ORDER_COLUMNS.map(([, read]) => read(o)))];
  return `\uFEFF${rows.map((row) => `${row.map(csvCell).join(',')}\r\n`).join('')}`;
}

/* ---------- Making a backup ---------- */

/** Every order, newest first. Throws rather than return only some of them. */
export async function fetchAllOrders(api, onProgress = () => {}) {
  const byId = new Map();
  const seen = new Set();
  let cursor;
  let expected;
  do {
    const page = await api.listOrders({ limit: ORDERS_PER_PAGE, cursor });
    if (!Array.isArray(page?.orders)) throw new Error('The orders could not be read. Please try again.');
    expected ??= Object.values(page.counts || {}).reduce((sum, n) => sum + n, 0);
    for (const order of page.orders) byId.set(order.id, order);
    onProgress(byId.size);
    cursor = page.next;
    if (cursor && seen.has(cursor)) throw new Error('The list of orders did not come to an end. Please try again.');
    seen.add(cursor);
  } while (cursor);
  if (byId.size < expected) throw new Error(`Only ${byId.size} of ${expected} orders could be read. Please try again.`);
  return [...byId.values()];
}

/**
 * Everything a live backup needs, straight from the database. Any failure
 * throws, so a backup with something missing is never made.
 * `builtInSettings`: used when the owner has never saved shop details.
 */
export async function fetchLiveData(api, builtInSettings, onProgress) {
  const products = await api.listProducts({ fresh: 1 }); // never a CDN copy
  if (!Array.isArray(products)) throw new Error('The products could not be read. Please try again.');
  const settings = normalizeSettings((await api.getSettings()) || builtInSettings);
  const orders = await fetchAllOrders(api, onProgress);
  return { products, settings, orders };
}

const json = (data) => `${JSON.stringify(data, null, 2)}\n`;

/** The ZIP. content: [{ name, text }]. Without `orders` (no live database) it has no order files. */
export function createBackupZip({ products, content, settings, orders }) {
  const files = [
    ...products.map((p) => ({ name: `product-data/${p.slug}.json`, content: json(p) })),
    ...content.map(({ name, text }) => ({ name: `content/${name}`, content: text })),
    { name: 'content/shop-settings.json', content: json(settings) },
  ];
  if (orders) {
    // The key lets whoever has it look the order up; nobody needs it in a file.
    const kept = orders.map(({ idempotencyKey: _key, ...order }) => order);
    files.push({ name: 'orders.json', content: json(kept) }, { name: 'orders.csv', content: ordersCsv(kept) });
  }
  return createZipBlob(files);
}

/** laptop-shop-backup-2027-01-31.zip, by this computer's date. */
export function backupFileName(now = new Date()) {
  const two = (n) => String(n).padStart(2, '0');
  return `laptop-shop-backup-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.zip`;
}

/* ---------- Reading a backup ---------- */

function parseJson(text, name) {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error(`"${name}" is damaged and cannot be read.`);
  }
}

/** Shop details in any backup we have ever made, as { shop, delivery, social }, or null. */
function readSettings(data) {
  const pins = Array.isArray(data.deliveryPinCodes) ? { pinCodes: data.deliveryPinCodes } : null;
  if (isObject(data.shop)) return { ...data, delivery: isObject(data.delivery) ? data.delivery : pins };
  // Older backups: { shopInfo, deliveryPinCodes }
  if (isObject(data.shopInfo) || pins) return { shop: data.shopInfo, delivery: pins };
  return null;
}

/**
 * Read a backup file: a ZIP (also one that was unpacked and zipped again) or an
 * older JSON backup. Returns { products, content, settings, orderCount }, or
 * throws before anything is changed. `settings` may be incomplete: see mergeSettings().
 */
export async function readBackup(name, buffer) {
  const found = { products: new Map(), content: [], settings: null, orderCount: 0 };
  const addProduct = (product) => isObject(product) && product.slug && found.products.set(String(product.slug), product);

  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    let olderSettings = null;
    for (const entry of await parseZipArrayBuffer(buffer)) {
      const path = `/${entry.name.replaceAll('\\', '/')}`;
      if (path.includes('/__MACOSX/')) continue; // added when a Mac makes the ZIP
      const file = path.split('/').pop();
      if (/\/product-data\/[^/]+\.json$/.test(path)) addProduct(parseJson(entry.text, file));
      else if (/\/content\/[^/]+\.md$/.test(path)) found.content.push({ name: file, text: entry.text });
      else if (file === 'shop-settings.json') found.settings = readSettings(Object(parseJson(entry.text, file)));
      else if (file === 'shop-backup.json') olderSettings = readSettings(Object(parseJson(entry.text, file)));
      else if (file === 'orders.json') {
        const orders = parseJson(entry.text, file);
        found.orderCount = Array.isArray(orders) ? orders.length : 0;
      }
    }
    found.settings ??= olderSettings;
  } else {
    const data = Object(parseJson(new TextDecoder().decode(bytes), name));
    if (Array.isArray(data.products)) data.products.forEach(addProduct);
    else if (data.slug && data.name) addProduct(data);
    found.settings = readSettings(data);
  }

  if (!found.products.size && !found.content.length && !found.settings) {
    throw new Error('There are no products or shop details in this file. Choose a backup file you downloaded from this page.');
  }
  return { ...found, products: [...found.products.values()] };
}

/** Shop details from a backup on top of today's, so what an older backup doesn't have stays. */
export function mergeSettings(current, saved) {
  const now = normalizeSettings(current);
  return {
    shop: { ...now.shop, ...saved.shop, hours: { ...now.shop.hours, ...saved.shop?.hours } },
    delivery: { ...now.delivery, ...saved.delivery },
    social: { ...now.social, ...saved.social },
  };
}

/* ---------- Restoring into the live shop ---------- */

const isAmount = (v) => v !== null && v !== '' && v !== undefined && Number(v) >= 0;

/** Why the live shop would refuse this product, or null. Same rules as server/src/routes/products.js. */
function productProblem(product, isNew) {
  if (!SLUG.test(product.slug)) return 'its web address name (slug) is not valid';
  if (!String(product.name || '').trim()) return 'it has no name';
  if (!['laptop', 'accessory', 'service'].includes(product.category)) return 'its type is not laptop, accessory or service';
  if (!isAmount(product.price)) return 'its price is not valid';
  if (isNew && product.category !== 'service' && !isAmount(product.stock)) return 'its stock number is not valid';
  return null;
}

const label = (product) => String(product.name || product.slug);

/**
 * What restoring would change in the live shop. Changes nothing itself.
 * { create, overwrite: [product], skipped: [{ name, reason }], settings }
 * where `settings` is null when there is nothing to replace.
 */
export function planRestore(backup, { products, settings }) {
  const live = new Map(products.map((p) => [p.slug, p]));
  const plan = { create: [], overwrite: [], skipped: [], settings: null };

  for (const product of backup.products) {
    const current = live.get(product.slug);
    const reason = productProblem(product, !current);
    if (reason) plan.skipped.push({ name: label(product), reason });
    else if (!current) plan.create.push(product);
    // A "was" price added since the backup would otherwise stay, as a discount nobody meant.
    else if (isAmount(current.originalPrice) && product.originalPrice === undefined) plan.overwrite.push({ ...product, originalPrice: null });
    else plan.overwrite.push(product);
  }

  if (backup.settings) {
    const merged = mergeSettings(settings, backup.settings);
    const [problem] = Object.values(validateSettings(merged));
    const next = normalizeSettings(merged);
    if (problem) plan.skipped.push({ name: 'Shop details', reason: problem });
    else if (JSON.stringify(next) !== JSON.stringify(normalizeSettings(settings))) plan.settings = next;
  }
  return plan;
}

// After one of these, every further change would fail too.
const STOPS = ['offline', 'network', 'timeout'];

/**
 * Carry out a plan, one change at a time. Never deletes, never touches orders.
 * saveProduct: save() of services/admin/products.js. saveSettings(settings).
 * Returns { done, settingsDone, failed: [{ name, reason }] }.
 */
export async function runRestore(plan, { saveProduct, saveSettings, onProgress = () => {} }) {
  const steps = [
    ...plan.create.map((product) => ({ name: label(product), run: () => saveProduct(product) })),
    ...plan.overwrite.map((product) => ({
      name: label(product),
      // The same stock as "when the form was opened" means: leave today's stock alone.
      run: () => saveProduct({ ...product, _originalSlug: product.slug, stock: 0, _loadedStock: 0 }),
    })),
  ];
  if (plan.settings) steps.push({ name: 'Shop details', settings: true, run: () => saveSettings(plan.settings) });

  const result = { done: 0, settingsDone: false, failed: [] };
  let stopped = false;
  for (const [index, step] of steps.entries()) {
    if (stopped) {
      result.failed.push({ name: step.name, reason: 'Not tried, because of the problem above.' });
      continue;
    }
    onProgress(index + 1, steps.length);
    try {
      await step.run();
      if (step.settings) result.settingsDone = true;
      else result.done += 1;
    } catch (err) {
      result.failed.push({ name: step.name, reason: err.message || 'Could not be saved.' });
      stopped = err.status === 401 || STOPS.includes(err.code);
    }
  }
  return result;
}
