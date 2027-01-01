import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const store = new Map();
globalThis.localStorage = globalThis.sessionStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const listeners = {};
const scrolls = [];
let navigation = 'back_forward';
let cardTop = 100;
const card = { dataset: { productSlug: 'hp' }, getBoundingClientRect: () => ({ top: cardTop, bottom: cardTop + 500 }) };
globalThis.window = {
  location: { pathname: '/laptops.html', search: '', origin: 'http://shop.test' },
  scrollY: 900,
  addEventListener: (type, fn) => { listeners[type] = fn; },
  scrollBy: (to) => scrolls.push(to),
};
globalThis.document = { querySelectorAll: () => [card] };
globalThis.requestAnimationFrame = (fn) => fn();
globalThis.performance.getEntriesByType = () => [{ type: navigation }];

const { api } = await import('../../services/api.js');
const { config } = await import('../../services/config.js');
const { rememberPosition, restorePosition } = await import('../../services/returnPosition.js');
const { whatsapp } = await import('../../services/whatsapp.js');

test('a page asks the API for each product list once, and again after a failure', async () => {
  config.backend.apiBaseUrl = 'http://shop.test';
  const calls = [];
  let fail = true;
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (fail) throw new TypeError('offline');
    return new Response(JSON.stringify([{ slug: 'hp' }]));
  };
  await assert.rejects(api.getProducts({ category: 'laptop' }));
  fail = false;
  const [a, b] = await Promise.all([api.getProducts({ category: 'laptop' }), api.getProducts({ category: 'laptop' })]);
  a.pop(); // one caller changing its list must not change another's
  assert.equal(b.length, 1);
  assert.equal((await api.getProducts({ category: 'laptop' })).length, 1);
  await api.getProducts({ category: 'accessory' });
  assert.equal(calls.length, 3);
});

test('a single product is asked for every time, so stock checks stay live', async () => {
  config.backend.apiBaseUrl = 'http://shop.test';
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response('{}');
  };
  await api.getProduct('hp');
  await api.getProduct('hp');
  assert.equal(calls, 2);
});

test('Back returns to the card the customer was at; a fresh visit does not move', () => {
  rememberPosition();
  listeners.pagehide();
  cardTop = 6000; // the rebuilt list starts at the top
  navigation = 'navigate';
  restorePosition();
  assert.equal(scrolls.length, 0);
  navigation = 'back_forward';
  restorePosition();
  assert.deepEqual(scrolls[0], { top: 5900, behavior: 'instant' });
});

test('the share link carries the words and the address, to a contact the customer picks', () => {
  const url = whatsapp.buildShareUrl({ text: 'HP 15s, ₹38,999', url: 'https://shop.test/laptop-detail.html?slug=hp' });
  assert.ok(url.startsWith('https://wa.me/?text='));
  assert.equal(decodeURIComponent(url.split('text=')[1]), 'HP 15s, ₹38,999\nhttps://shop.test/laptop-detail.html?slug=hp');
});

test('areas filled by JavaScript hold their room, and are released', () => {
  const page = (name) => readFileSync(new URL(`../../pages/${name}.html`, import.meta.url), 'utf8');
  for (const [name, id] of [['index', 'featured-laptops'], ['laptops', 'laptop-grid'], ['laptops', 'laptop-filter-bar'], ['accessories', 'accessory-grid'], ['accessories', 'accessory-filter-bar'], ['services', 'services-grid'], ['search-results', 'search-results-grid'], ['laptop-detail', 'product-gallery'], ['accessory-detail', 'product-gallery']]) {
    assert.match(page(name), new RegExp(`id="${id}" aria-busy="true"`), `${name} ${id}`);
  }
  assert.match(readFileSync(new URL('../../services/catalog.js', import.meta.url), 'utf8'), /removeAttribute\('aria-busy'\)/);
});

test('the first two cards of a list load their photos at once, the rest wait', () => {
  const source = readFileSync(new URL('../../services/catalog.js', import.meta.url), 'utf8');
  assert.match(source, /index < 2 \? `loading="eager"\$\{index === 0 \? ' fetchpriority="high"'/);
});

test('the built-in catalogue is loaded only without the API', () => {
  const source = readFileSync(new URL('../../services/api.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /import\.meta\.glob/);
  assert.match(source, /import\('\.\/staticCatalog\.js'\)/);
});

test('the admin asks for a product list the CDN has not kept', () => {
  const source = readFileSync(new URL('../../services/admin/products.js', import.meta.url), 'utf8');
  assert.match(source, /listProducts\(\{ fresh: 1 \}\)/);
});

test('start-up asks for products early and keeps the list position', () => {
  const main = readFileSync(new URL('../../main.js', import.meta.url), 'utf8');
  assert.ok(main.indexOf('preloadCatalog();') < main.indexOf('await loadLiveSettings()'));
  assert.match(main, /\nrememberPosition\(\);/);
  assert.match(main, /await initCatalog\(\);\s*restorePosition\(\);/);
});

test('the booking form is scrolled to only after the service cards have their room', () => {
  const source = readFileSync(new URL('../../services/catalog.js', import.meta.url), 'utf8');
  const page = source.slice(source.indexOf('async function initServicesPage'), source.indexOf('async function initSearchPage'));
  assert.ok(page.indexOf("servicesGrid.removeAttribute('aria-busy')") > 0);
  assert.ok(page.indexOf("servicesGrid.removeAttribute('aria-busy')") < page.indexOf('const bookService'));
  assert.match(page, /location\.hash === '#booking'/);
});

test('accessory brand and sort stay in the address', () => {
  const source = readFileSync(new URL('../../services/catalog.js', import.meta.url), 'utf8');
  assert.match(source, /choose\('sort'/);
  assert.match(source, /choose\('brand'/);
});
