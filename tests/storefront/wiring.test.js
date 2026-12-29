/**
 * The pages can't be run here (they need a browser and Vite), so these check
 * that each one is connected to the rules tested elsewhere.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8');
const catalog = read('services/catalog.js');

test('the booking form works before the services have loaded, and if they never do', () => {
  const page = catalog.slice(catalog.indexOf('async function initServicesPage'), catalog.indexOf('async function initSearchPage'));
  assert.ok(page.indexOf("addEventListener('submit'") < page.indexOf('await api.getProducts'));
});

test('a link to a service never overwrites what the customer typed', () => {
  assert.match(catalog, /!focus && issueField\?\.value\.trim\(\)\) return/);
});

test('search, its recovery, the chosen service and load errors are connected', () => {
  assert.match(read('services/api.js'), /matchesSearch\(p, parsed\)/);
  for (const used of [/preferLaptops\(await/, /closestMatches\(/, /buildSearchRequestUrl\(/, /data-remove-filter/, /get\('service'\)/, /showLoadError\(parts/]) {
    assert.match(catalog, used);
  }
});

test('every form shows its problems beside the fields', () => {
  for (const file of ['pages/checkout.html', 'pages/contact.html', 'pages/account.html', 'services/catalog.js', 'services/admin/pages/settings.js', 'components/admin/product-form/product-form.js']) {
    assert.match(read(file), /watchFields\(/, file);
    assert.match(read(file), /\.check\(/, file);
  }
});

test('editing a product does not give it a type or drop its other details', () => {
  const form = read('components/admin/product-form/product-form.js');
  assert.match(form, /const unset = isEdit && !specs\.type/);
  assert.equal(form.match(/\.\.\.\(existingProduct\?\.specifications \|\| \{\}\)/g).length, 2);
});
