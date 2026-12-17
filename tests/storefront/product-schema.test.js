import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildProductJsonLd, serializeJsonLd } from '../../services/productSchema.js';

const laptop = JSON.parse(
  fs.readFileSync(new URL('../../product-data/dell-latitude-5320.json', import.meta.url), 'utf8')
);
const base = 'https://shop.example';

test('buildProductJsonLd builds a Product with an INR offer from a laptop record', () => {
  const data = buildProductJsonLd(laptop, {
    baseUrl: base,
    imageUrl: '/assets/images/main-abc123.webp',
    pageUrl: '/laptop-detail.html?slug=dell-latitude-5320',
  });
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'Product');
  assert.equal(data.name, 'Dell Latitude 5320');
  assert.equal(data.sku, 'dell-latitude-5320');
  assert.equal(data.description, laptop.description);
  assert.deepEqual(data.brand, { '@type': 'Brand', name: 'Dell' });
  assert.deepEqual(data.image, ['https://shop.example/assets/images/main-abc123.webp']);
  assert.deepEqual(data.offers, {
    '@type': 'Offer',
    price: '30500',
    priceCurrency: 'INR',
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/RefurbishedCondition',
    url: 'https://shop.example/laptop-detail.html?slug=dell-latitude-5320',
  });
});

test('buildProductJsonLd never invents ratings or reviews', () => {
  const data = buildProductJsonLd({ ...laptop, rating: 4.9, reviews: 100 }, { baseUrl: base });
  assert.equal('aggregateRating' in data, false);
  assert.equal('review' in data, false);
});

test('buildProductJsonLd: out of stock, new accessory, generic brand, no price', () => {
  const acc = buildProductJsonLd(
    { name: 'Charger', slug: 'c', category: 'accessory', condition: 'New', brand: 'Generic', price: 999, stock: 0 },
    { baseUrl: base }
  );
  assert.equal(acc.offers.availability, 'https://schema.org/OutOfStock');
  assert.equal(acc.offers.itemCondition, 'https://schema.org/NewCondition');
  assert.equal('brand' in acc, false);
  assert.equal('image' in acc, false);

  const noPrice = buildProductJsonLd({ name: 'X', slug: 'x', price: 0 }, { baseUrl: base });
  assert.equal('offers' in noPrice, false);

  assert.equal(buildProductJsonLd(null, { baseUrl: base }), null);
});

test('buildProductJsonLd drops data: image URLs and keeps absolute uploads', () => {
  const inline = buildProductJsonLd({ name: 'X' }, { baseUrl: base, imageUrl: 'data:image/png;base64,AAA' });
  assert.equal('image' in inline, false);
  const uploaded = buildProductJsonLd(
    { name: 'X' },
    { baseUrl: base, imageUrl: 'https://api.example/uploads/x.webp' }
  );
  assert.deepEqual(uploaded.image, ['https://api.example/uploads/x.webp']);
});

test('serializeJsonLd escapes < so a field cannot close the script tag', () => {
  const json = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
  assert.ok(!json.includes('<'));
  assert.equal(JSON.parse(json).name, '</script><script>alert(1)</script>');
});
