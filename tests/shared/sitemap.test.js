import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSitemapXml,
  collectSitemapPaths,
  addSitemapToRobots,
  escapeXml,
} from '../../vite-plugins/sitemap.js';

const pageNames = [
  'about', 'index', '404', 'account', 'checkout', 'order-confirmation',
  'search-results', 'wishlist', 'laptops', 'laptop-detail',
];
const products = [
  { slug: 'dell-latitude-5320', category: 'laptop' },
  { slug: 'usb-c-hub', category: 'accessory' },
  { slug: 'ram-upgrade', category: 'service' },
  { category: 'laptop' },
];

test('collectSitemapPaths lists storefront pages and product detail URLs only', () => {
  assert.deepEqual(collectSitemapPaths({ pageNames, products }), [
    '/',
    '/about.html',
    '/laptops.html',
    '/laptop-detail.html?slug=dell-latitude-5320',
    '/accessory-detail.html?slug=usb-c-hub',
  ]);
});

test('collectSitemapPaths never includes admin pages', () => {
  const paths = collectSitemapPaths({ pageNames: ['admin/index', 'admin', 'index'] });
  assert.deepEqual(paths, ['/']);
});

test('buildSitemapXml makes absolute, XML-escaped URLs', () => {
  const xml = buildSitemapXml({ siteUrl: 'https://shop.example/', pageNames, products });
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.ok(xml.includes('<loc>https://shop.example/</loc>'));
  assert.ok(xml.includes('<loc>https://shop.example/laptop-detail.html?slug=dell-latitude-5320</loc>'));
  assert.ok(!xml.includes('checkout'));
  assert.ok(!xml.includes('ram-upgrade'));
  assert.equal((xml.match(/<url>/g) || []).length, 5);
});

test('buildSitemapXml escapes & in URLs', () => {
  const xml = buildSitemapXml({
    siteUrl: 'https://shop.example',
    products: [{ slug: 'a&b', category: 'accessory' }],
  });
  // encodeURIComponent turns & into %26 inside the slug; a raw & anywhere else is escaped.
  assert.ok(xml.includes('slug=a%26b'));
  assert.equal(escapeXml('a?x=1&y=<2>'), 'a?x=1&amp;y=&lt;2&gt;');
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(xml));
});

test('buildSitemapXml returns null without a valid siteUrl', () => {
  assert.equal(buildSitemapXml({ siteUrl: '', pageNames }), null);
  assert.equal(buildSitemapXml({ siteUrl: 'shop.example', pageNames }), null);
});

test('addSitemapToRobots adds exactly one Sitemap line', () => {
  const once = addSitemapToRobots('User-agent: *\nAllow: /\n', 'https://shop.example/');
  assert.ok(once.endsWith('Sitemap: https://shop.example/sitemap.xml\n'));
  const twice = addSitemapToRobots(once + 'Sitemap: https://old.example/sitemap.xml\n', 'https://shop.example');
  assert.equal((twice.match(/Sitemap:/g) || []).length, 1);
  assert.ok(twice.includes('User-agent: *'));
});
