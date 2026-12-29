/**
 * Behaviour under test: everyday searches find the laptops the shop has,
 * prices in words are understood, and a search with no result still offers something.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closestMatches, matchesSearch, parseQuery, preferLaptops } from '../../services/search.js';

const catalog = fs
  .readdirSync('product-data')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(`product-data/${f}`, 'utf8')));
const find = (q) => catalog.filter((p) => matchesSearch(p, parseQuery(q))).map((p) => p.slug);

test('everyday searches find stock', () => {
  for (const q of ['dell i5', 'hp laptop', 'dell laptops', 'dell 16gb', '512gb ssd', '16 GB', 'core i5', 'windows 11', 'ryzen 5']) {
    assert.ok(find(q).length, `"${q}" found nothing`);
  }
  assert.ok(find('dell i5').every((slug) => slug.startsWith('dell-')));
});

test('a size matches whole numbers only, and a short word only at the start of a word', () => {
  const ram = (value) => ({ name: 'X', price: 1, specifications: { ram: value } });
  assert.equal(matchesSearch(ram('128 GB'), parseQuery('8gb')), false);
  assert.equal(matchesSearch(ram('8GB DDR4'), parseQuery('8 gb')), true);
  assert.equal(matchesSearch({ name: 'Sharp', price: 1 }, parseQuery('hp')), false);
});

test('a price in words becomes a price limit', () => {
  assert.deepEqual(parseQuery('laptops under 30k'), { maxPrice: 30000, words: ['laptop'] });
  assert.deepEqual(parseQuery('dell below ₹25,000'), { maxPrice: 25000, words: ['dell'] });
  assert.deepEqual(parseQuery('above rs. 40000'), { minPrice: 40000, words: [] });
  assert.equal(parseQuery('under 15 inch').maxPrice, undefined);
  assert.equal(parseQuery('over 512 gb').minPrice, undefined);
  const cheap = find('laptop under 25000');
  assert.ok(cheap.length);
  assert.ok(cheap.every((slug) => catalog.find((p) => p.slug === slug).price <= 25000));
});

test('describing words, and words about the sale, do not hide stock', () => {
  for (const [typed, same] of [['8gb ram', '8gb'], ['ram 8 gb', '8gb'], ['i5 processor', 'i5'], ['used laptop', 'laptop'], ['second hand laptops', 'laptop'], ['best notebook under 30k', 'laptop under 30k']]) {
    assert.ok(find(typed).length, typed);
    assert.deepEqual(find(typed), find(same), typed);
  }
  assert.ok(find('accessories').length);
  assert.ok(find('thunderbolt').length);
  assert.ok(find('14 inch laptop').length > 1);
  assert.deepEqual(find('14 inch'), find('14"'));
  assert.ok(find('15.6 inch').length > 1);
  assert.ok(find('dell i5,16gb').length);
});

test('the ways prices are written in India', () => {
  const price = (q) => {
    const { minPrice, maxPrice } = parseQuery(q);
    return [minPrice, maxPrice];
  };
  assert.deepEqual(price('under 1 lakh'), [undefined, 100000]);
  assert.deepEqual(price('under 1.5 lakh'), [undefined, 150000]);
  assert.deepEqual(price('under 1,00,000'), [undefined, 100000]);
  assert.deepEqual(price('laptop under 30000 rupees'), [undefined, 30000]);
  assert.deepEqual(price('between 20k and 30k'), [20000, 30000]);
  assert.deepEqual(price('from 20 to 30k'), [20000, 30000]);
  assert.deepEqual(price('30k laptop'), [undefined, 30000]);
  assert.deepEqual(parseQuery('laptop under 30000 rupees').words, ['laptop']);
});

test('more ways people type a price or a screen', () => {
  const price = (q) => {
    const { minPrice, maxPrice } = parseQuery(q);
    return [minPrice, maxPrice];
  };
  for (const q of ['20k-30k', '20k to 30k laptop', '20000-30000', '20000 to 30000']) assert.deepEqual(price(q), [20000, 30000], q);
  for (const q of ['30000 laptop', '₹30000', '30 k', 'rs30k', 'laptop around 30k', 'under 30,000 only']) assert.deepEqual(price(q), [undefined, 30000], q);
  for (const q of ['1 lac', 'under 1 lacs']) assert.deepEqual(price(q), [undefined, 100000], q);
  for (const q of ['30k and above', '30k+', 'min 30k', 'starting 30k']) assert.deepEqual(price(q), [30000, undefined], q);
  for (const q of ['4k laptop', 'laptop with 4k display', 'latitude 7400', 'i5 1135', '8-16gb']) assert.deepEqual(price(q), [undefined, undefined], q);
  assert.ok(find('15 inch laptop').length > 5);
  assert.ok(find('13 inch').length);
});

test('signs or another script are not a request for everything', () => {
  assert.deepEqual(find('!!!'), []);
  assert.deepEqual(find('लैपटॉप'), []);
  assert.equal(find('').length, catalog.length);
});

test('asking for a laptop shows laptops, not the things that go with them', () => {
  const show = (q) => preferLaptops(catalog.filter((p) => matchesSearch(p, parseQuery(q))), q);
  assert.ok(show('laptop under 30k').every((p) => p.category === 'laptop'));
  assert.equal(show('under 30k')[0].category, 'laptop');
  assert.ok(show('laptop bag').some((p) => p.slug === 'laptop-backpack-15'));
  assert.ok(show('laptop ram').some((p) => p.slug === '16gb-ddr4-ram'));
  assert.equal(show('laptop ssd')[0].category, 'laptop');
  assert.ok(show('laptop ssd').some((p) => p.slug === '1tb-nvme-ssd'));
});

test('long input is cut down and regex characters are harmless', () => {
  assert.equal(parseQuery('one two three four five six seven eight').words.length, 6);
  assert.doesNotThrow(() => find('(((.*+ [ \\'));
});

test('a search with no result offers the closest products', () => {
  assert.deepEqual(find('lenovo i9'), []);
  assert.ok(closestMatches(catalog, 'lenovo i9').every((p) => p.brand === 'Lenovo'));
  const none = closestMatches(catalog, 'laptop under 1000');
  assert.ok(none.length);
  assert.equal(none[0].price, Math.min(...catalog.filter((p) => p.category === 'laptop').map((p) => p.price)));
  assert.equal(closestMatches(catalog, 'zzzz').length, 4);
  assert.equal(closestMatches(catalog, 'leather laptop bag')[0].slug, 'laptop-backpack-15');
});

test('the API reads a search the same way as the website', () => {
  const normalize = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  assert.equal(normalize('server/src/search.js'), normalize('services/search.js'));
});
