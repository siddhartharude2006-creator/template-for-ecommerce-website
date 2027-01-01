/**
 * Behaviour under test: Admin → Settings & Backup. A live backup has every
 * order or is not made at all, orders.csv is safe to open in Excel, every older
 * backup can still be read, and a restore keeps today's stock.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import {
  createBackupZip, csvCell, fetchAllOrders, fetchLiveData, mergeSettings, ordersCsv, phoneForSheet, planRestore, readBackup, runRestore,
} from '../../services/admin/backup.js';
import { createZipBlob, parseZipArrayBuffer } from '../../services/admin/storage.js';
import { normalizeSettings } from '../../services/shopSettings.js';

const settings = normalizeSettings({
  shop: { name: 'Pune Laptops', phone: '+91 98765 43210', city: 'Pune' },
  delivery: { pinCodes: ['411001', '411002'], charge: 99 },
});
const laptop = (over = {}) => ({ slug: 'hp-15s', name: 'HP 15s', category: 'laptop', price: 32000, stock: 5, ...over });
const order = (over = {}) => ({
  id: 'ORD-1',
  idempotencyKey: 'a-secret-key',
  fulfilment: 'open',
  createdAt: '2026-12-31T20:00:00.000Z',
  customer: { name: 'आशा, "Asha"', phone: '+919876543210', email: 'asha@example.com' },
  deliveryMethod: 'delivery',
  address: { street: '1 MG Road', city: 'Pune', pinCode: '411001' },
  paymentMethod: 'cod',
  items: [{ name: 'HP 15s', qty: 1, price: 32000 }],
  subtotal: 32000,
  deliveryCharge: 99,
  total: 32099,
  ...over,
});
const zipBuffer = (files) => createZipBlob(files).arrayBuffer();
const textBuffer = (data) => new TextEncoder().encode(typeof data === 'string' ? data : JSON.stringify(data)).buffer;
const fail = (message, over) => Promise.reject(Object.assign(new Error(message), over));

/** Orders in pages of two, like GET /api/orders?limit=. */
const pagedApi = (orders, over = {}) => ({
  listProducts: async () => [laptop()],
  getSettings: async () => settings,
  listOrders: async ({ cursor = 0 }) => {
    const end = Number(cursor) + 2;
    return { orders: orders.slice(Number(cursor), end), next: end < orders.length ? String(end) : null, counts: { open: orders.length, done: 0 } };
  },
  ...over,
});

test('CSV cells cannot run as formulas, and quotes, commas and new lines survive', () => {
  for (const start of ['=', '+', '-', '@', '\t', '\r', '\n', '＝', '＋', '－', '＠', ' =']) {
    assert.ok(csvCell(`${start}1+1`).replace(/^"/, '').startsWith("'"), JSON.stringify(start));
  }
  assert.equal(csvCell('=HYPERLINK("http://x","y")'), `"'=HYPERLINK(""http://x"",""y"")"`);
  assert.equal(csvCell('Flat 2, "A" wing'), '"Flat 2, ""A"" wing"');
  assert.equal(csvCell('line 1\nline 2'), '"line 1\nline 2"');
  assert.equal(csvCell('a-b = c'), 'a-b = c');
  assert.equal(csvCell(-5), '-5');
  assert.equal(csvCell(null), '');
});

test('phone numbers stay readable in a spreadsheet, and a formula posing as one is still caught', () => {
  for (const phone of ['+919876543210', '+91-98765-43210', '098765 43210', '9876543210']) {
    assert.equal(csvCell(phoneForSheet(phone)), '98765 43210', phone);
  }
  assert.equal(csvCell(phoneForSheet('=9876543210')), "'=9876543210");
  assert.equal(csvCell(phoneForSheet('+1 212 555 0100')), "'+1 212 555 0100");
  assert.equal(phoneForSheet(undefined), '');
});

test('orders.csv has one row per order, Indian time and a UTF-8 mark for Excel', () => {
  const csv = ordersCsv([order(), order({ id: 'ORD-2', customer: undefined, address: null, items: undefined, createdAt: null })]);
  assert.deepEqual([...new TextEncoder().encode(csv).slice(0, 3)], [0xef, 0xbb, 0xbf]);
  const rows = csv.slice(1).split('\r\n');
  assert.equal(rows.length, 4); // titles, two orders, and nothing after the last line end
  assert.equal(rows[1], 'ORD-1,2027-01-01 01:30,To do,"आशा, ""Asha""",98765 43210,asha@example.com,Delivery,1 MG Road,Pune,411001,HP 15s × 1 (₹32000 each),,32000,99,32099,Cash on delivery,,,,');
});

test('every page of orders is fetched', async () => {
  const orders = Array.from({ length: 5 }, (_, n) => order({ id: `ORD-${n}` }));
  assert.deepEqual((await fetchAllOrders(pagedApi(orders))).map((o) => o.id), orders.map((o) => o.id));
  assert.deepEqual(await fetchAllOrders(pagedApi([])), []);
});

test('no backup when anything could not be read', async () => {
  const orders = [order(), order({ id: 'ORD-2' }), order({ id: 'ORD-3' })];
  const { listOrders } = pagedApi(orders);
  const broken = {
    'products fail': { listProducts: () => fail('down') },
    'products are not a list': { listProducts: async () => null },
    'settings fail': { getSettings: () => fail('down') },
    'the second page fails': { listOrders: (q) => (q.cursor ? fail('down') : listOrders(q)) },
    'a page is not a page': { listOrders: async () => null },
    'pages go round in circles': { listOrders: async () => ({ orders: [order()], next: 'x' }) },
    'orders are missing': { listOrders: async () => ({ orders: [order()], next: null, counts: { open: 3 } }) },
  };
  for (const [name, over] of Object.entries(broken)) {
    await assert.rejects(fetchLiveData(pagedApi(orders, over), settings), Error, name);
  }
  // Never saved shop details (204) is not a failure: the built-in ones are in use.
  const data = await fetchLiveData(pagedApi(orders, { getSettings: async () => null }), settings);
  assert.equal(data.settings.shop.name, 'Pune Laptops');
  assert.equal(data.orders.length, 3);
});

test('a live backup goes through the ZIP and back', async () => {
  const buffer = await createBackupZip({
    products: [laptop({ description: 'बढ़िया ₹' })],
    content: [{ name: 'faq.md', text: '# FAQ' }],
    settings,
    orders: [order()],
  }).arrayBuffer();
  const files = Object.fromEntries((await parseZipArrayBuffer(buffer)).map((e) => [e.name, e.text]));
  assert.deepEqual(Object.keys(files), ['product-data/hp-15s.json', 'content/faq.md', 'content/shop-settings.json', 'orders.json', 'orders.csv']);
  assert.equal(JSON.parse(files['orders.json'])[0].customer.phone, '+919876543210'); // exactly as stored
  assert.ok(!files['orders.json'].includes('a-secret-key'));

  const backup = await readBackup('backup.zip', buffer);
  assert.deepEqual(backup.products, [laptop({ description: 'बढ़िया ₹' })]);
  assert.deepEqual(backup.content, [{ name: 'faq.md', text: '# FAQ' }]);
  assert.deepEqual(normalizeSettings(mergeSettings({}, backup.settings)), settings);
  assert.equal(backup.orderCount, 1);
});

test('without a live database the ZIP has no order files', async () => {
  const entries = await parseZipArrayBuffer(await createBackupZip({ products: [laptop()], content: [], settings }).arrayBuffer());
  assert.deepEqual(entries.map((e) => e.name), ['product-data/hp-15s.json', 'content/shop-settings.json']);
});

test('older backups still restore', async () => {
  const old = { shopInfo: { name: 'Old Name' }, deliveryPinCodes: ['411045'] };
  const zip = await readBackup('b.zip', await zipBuffer([{ name: 'product-data/hp-15s.json', content: JSON.stringify(laptop()) }, { name: 'shop-backup.json', content: JSON.stringify(old) }]));
  const merged = mergeSettings(settings, zip.settings);
  assert.equal(zip.products.length, 1);
  assert.equal(merged.shop.name, 'Old Name');
  assert.equal(merged.shop.phone, '+91 98765 43210'); // not in the old backup: today's stays
  assert.deepEqual(merged.delivery.pinCodes, ['411045']);

  const json = await readBackup('b.json', textBuffer({ products: [laptop()], deliveryPinCodes: ['411045'] }));
  assert.equal(json.products.length, 1);
  assert.equal(mergeSettings(settings, json.settings).delivery.charge, 99);
  assert.equal(mergeSettings(settings, json.settings).shop.name, 'Pune Laptops');
  assert.equal((await readBackup('p.json', textBuffer(laptop()))).products[0].slug, 'hp-15s');
  assert.equal((await readBackup('s.json', textBuffer(settings))).settings.shop.name, 'Pune Laptops');
});

test('a backup that was unpacked and zipped again by another program can be read', async () => {
  // Compressed, in a folder, and with the sizes left out of the first header, as macOS does.
  const content = Buffer.from(JSON.stringify(laptop()));
  const plain = Buffer.from(await zipBuffer([{ name: 'backup/product-data/hp-15s.json', content: new Uint8Array(content) }]));
  const packed = deflateRawSync(content);
  const headerSize = plain.indexOf(content);
  const index = plain.subarray(headerSize + content.length);
  const header = Buffer.from(plain.subarray(0, headerSize));
  header.writeUInt16LE(8, 8);
  header.fill(0, 14, 26);
  index.writeUInt16LE(8, 10);
  index.writeUInt32LE(packed.length, 20);
  index.writeUInt32LE(headerSize + packed.length, index.length - 6);
  const buffer = new Uint8Array(Buffer.concat([header, packed, index])).buffer;
  assert.deepEqual((await readBackup('b.zip', buffer)).products, [laptop()]);
});

test('a damaged or unrelated file is refused as a whole', async () => {
  const files = [1, 2, 3].map((n) => ({ name: `product-data/p-${n}.json`, content: JSON.stringify(laptop({ slug: `p-${n}` })) }));
  const good = await zipBuffer(files);
  await assert.rejects(readBackup('cut.zip', good.slice(0, good.byteLength / 2)), /damaged/);
  const changed = good.slice(0);
  new Uint8Array(changed)[60] ^= 1;
  await assert.rejects(readBackup('changed.zip', changed), /damaged/);
  await assert.rejects(readBackup('b.zip', await zipBuffer([files[0], { name: 'product-data/p-4.json', content: '{' }])), /p-4\.json/);
  await assert.rejects(readBackup('photo.json', textBuffer('not json')), /photo\.json/);
  for (const data of ['null', '5', '[]', [order()], {}]) await assert.rejects(readBackup('x.json', textBuffer(data)), /no products or shop details/);
});

test('the plan says what is added, overwritten and left out', () => {
  const backup = {
    products: [laptop(), laptop({ slug: 'new-one' }), laptop({ slug: 'Bad Slug', name: 'Bad' }), laptop({ slug: 'no-stock', stock: undefined }), laptop({ slug: 'free', price: null })],
    settings: { shop: { name: 'Before' } },
  };
  const plan = planRestore(backup, { products: [laptop({ stock: 1 })], settings });
  assert.deepEqual(plan.overwrite.map((p) => p.slug), ['hp-15s']);
  assert.deepEqual(plan.create.map((p) => p.slug), ['new-one']);
  assert.equal(plan.skipped.length, 3);
  assert.equal(plan.settings.shop.name, 'Before');
  assert.equal(plan.settings.delivery.charge, 99);

  assert.equal(planRestore({ products: [], settings }, { products: [], settings }).settings, null); // already the same
  const bad = planRestore({ products: [], settings: { shop: { phone: '12' } } }, { products: [], settings });
  assert.equal(bad.settings, null);
  assert.equal(bad.skipped[0].name, 'Shop details');
});

test('a "was" price added after the backup does not stay behind', () => {
  const plan = planRestore({ products: [laptop()] }, { products: [laptop({ originalPrice: 50000 })], settings });
  assert.equal(plan.overwrite[0].originalPrice, null);
});

test("restoring keeps today's stock of products that exist", async () => {
  const saved = [];
  const plan = planRestore({ products: [laptop({ stock: 9 }), laptop({ slug: 'new-one', stock: 2 })] }, { products: [laptop({ stock: 1 })], settings });
  const result = await runRestore(plan, { saveProduct: async (p) => saved.push(p) });
  const [created, overwritten] = saved;
  assert.equal(result.done, 2);
  assert.equal(created.stock, 2);
  assert.equal(created._originalSlug, undefined);
  // services/admin/products.js save() leaves the stock out of the update when these two are equal.
  assert.equal(overwritten._originalSlug, 'hp-15s');
  assert.equal(overwritten.stock, overwritten._loadedStock);
  assert.notEqual(overwritten.stock, 9);
  assert.match(readFileSync('services/admin/products.js', 'utf8'), /if \(normalized\.stock === loadedStock\) delete changes\.stock;/);
});

test('each failure is reported by name, and the rest still goes on', async () => {
  const products = ['a', 'b', 'c'].map((slug) => laptop({ slug, name: `Laptop ${slug}` }));
  const plan = { create: products, overwrite: [], settings };
  const steps = { saveSettings: async () => {} };

  const one = await runRestore(plan, { ...steps, saveProduct: (p) => (p.slug === 'b' ? fail('Too long.') : Promise.resolve()) });
  assert.deepEqual(one, { done: 2, settingsDone: true, failed: [{ name: 'Laptop b', reason: 'Too long.' }] });

  // Signed out or offline: nothing after it can work, so it is not tried, but it is listed.
  for (const over of [{ status: 401 }, { code: 'offline' }]) {
    let calls = 0;
    const stopped = await runRestore(plan, { ...steps, saveProduct: () => (calls += 1) && fail('Stopped.', over) });
    assert.equal(calls, 1);
    assert.equal(stopped.settingsDone, false);
    assert.deepEqual(stopped.failed.map((f) => f.name), ['Laptop a', 'Laptop b', 'Laptop c', 'Shop details']);
  }
});

test('the Website Text page says that saving does not change the website', () => {
  const page = readFileSync('pages/admin/content.html', 'utf8');
  const script = readFileSync('services/admin/pages/content.js', 'utf8');
  assert.match(page, /Saving here does not change your live website/);
  assert.equal(script.match(/Your website has not changed\./g)?.length, 2); // both success messages
});
