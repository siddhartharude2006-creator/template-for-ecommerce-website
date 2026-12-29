/**
 * Behaviour under test: filters offer what is in stock, each active filter has
 * a label, form problems are said in plain words next to the field, and
 * messages are announced and styled.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { activeFilterLabels, filters, laptopFilterOptions, processorFamily, screenSize } from '../../services/filters.js';
import { emailProblem, numberProblem, passwordProblem, phoneProblem, pinProblem } from '../../services/fieldChecks.js';
import { watchFields } from '../../services/formErrors.js';
import { showToast } from '../../services/forms.js';

const laptops = fs
  .readdirSync('product-data')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(`product-data/${f}`, 'utf8')))
  .filter((p) => p.category === 'laptop');

test('filters offer every processor, screen and a budget the stock has', () => {
  const options = laptopFilterOptions(laptops);
  assert.ok(options.processors.includes('Core i7'));
  assert.ok(options.screens.includes(16));
  assert.ok(options.budgets[0] < 35000);
  for (const processor of options.processors) assert.ok(filters.apply(laptops, { processor }).length, processor);
  for (const display of options.screens) assert.ok(filters.apply(laptops, { display: String(display) }).length, String(display));
  for (const maxPrice of options.budgets) assert.ok(filters.apply(laptops, { maxPrice }).length, String(maxPrice));
});

test('sizes are listed smallest first', () => {
  const options = laptopFilterOptions(['16 GB', '4 GB', '8 GB'].map((ram, i) => ({ price: i, specifications: { ram, storage: i ? '512 GB SSD' : '1 TB SSD' } })));
  assert.deepEqual(options.rams, ['4 GB', '8 GB', '16 GB']);
  assert.deepEqual(options.storages, ['512 GB SSD', '1 TB SSD']);
});

test('processor and screen are read from the written specification', () => {
  assert.equal(processorFamily('Intel Core i7-11800H'), 'Core i7');
  assert.equal(processorFamily('AMD RYZEN 5 5500U'), 'Ryzen 5');
  assert.equal(processorFamily('Apple M1 chip'), 'Apple M1');
  assert.equal(processorFamily(''), '');
  assert.equal(screenSize('15.6" FHD (1920x1080)'), 15.6);
  assert.equal(screenSize('13.3-inch Retina'), 13.3);
  assert.equal(filters.apply([{ specifications: { display: '15.6" 2560x1440' } }], { display: '14' }).length, 0);
});

test('each filter in force has its own label', () => {
  const labels = activeFilterLabels({ brand: 'Dell', maxPrice: 35000, sort: 'price-asc', useCases: ['Coding'] });
  assert.deepEqual(labels.map((l) => [l.key, l.label]), [['brand', 'Dell'], ['maxPrice', 'Under ₹35,000'], ['useCases', 'For Coding']]);
});

test('a price in the address that is not a number is no limit', (t) => {
  globalThis.window = { location: { search: '?maxPrice=abc&minPrice=' } };
  t.after(() => delete globalThis.window);
  assert.deepEqual(activeFilterLabels(filters.parseUrlParams()), []);
});

test('form problems say what to change', () => {
  assert.equal(phoneProblem('+91 98765 43210'), null);
  assert.equal(phoneProblem('09876543210'), null);
  assert.match(phoneProblem('98765 4321'), /10 digits; this one has 9/);
  assert.match(phoneProblem('+91 98765 4321'), /this one has 9/);
  assert.match(phoneProblem('919876543'), /this one has 9/);
  assert.match(phoneProblem('12345 67890'), /starts with 6, 7, 8 or 9/);
  assert.match(phoneProblem('98765abcde'), /digits only/);
  assert.match(emailProblem('name.example.com'), /missing the @/);
  assert.match(emailProblem('name@gmail'), /after the @/);
  assert.equal(emailProblem('name@gmail.com'), null);
  assert.match(passwordProblem('abc1'), /this has 4/);
  assert.match(pinProblem('41100'), /this one has 5/);
  assert.equal(pinProblem('411001'), null);
  const warranty = numberProblem('bad', { whole: true, max: 120 });
  assert.deepEqual(['0', '6', '121', '1.5', '-1', ''].map(warranty), [null, null, 'bad', 'bad', 'bad', 'bad']);
});

/** Only what the modules under test touch. */
function fakeElement(doc, tag = 'div') {
  const el = {
    tag,
    ownerDocument: doc,
    attributes: {},
    children: [],
    listeners: {},
    parentElement: null,
    hidden: false,
    textContent: '',
    className: '',
    value: '',
    name: '',
    id: '',
    get firstChild() {
      return this.children[0];
    },
    get isConnected() {
      return Boolean(this.parentElement);
    },
    setAttribute: (k, v) => (el.attributes[k] = String(v)),
    getAttribute: (k) => el.attributes[k] ?? null,
    removeAttribute: (k) => delete el.attributes[k],
    addEventListener: (type, fn) => (el.listeners[type] ||= []).push(fn),
    appendChild(child) {
      child.remove();
      child.parentElement = el;
      el.children.push(child);
      return child;
    },
    append: (...nodes) => nodes.forEach((n) => el.appendChild(n)),
    after(node) {
      const siblings = el.parentElement.children;
      node.parentElement = el.parentElement;
      siblings.splice(siblings.indexOf(el) + 1, 0, node);
    },
    remove() {
      const siblings = el.parentElement?.children;
      if (siblings) siblings.splice(siblings.indexOf(el), 1);
      el.parentElement = null;
    },
    focus: () => (doc.focused = el),
    find(match) {
      return el.children.flatMap((c) => [...(match(c) ? [c] : []), ...c.find(match)]);
    },
    querySelector(selector) {
      const role = selector.match(/^\[role="(.+)"\]$/)?.[1];
      return el.find((c) => (role ? c.attributes.role === role : selector === 'button' ? c.tag === 'button' : `#${c.id}` === selector))[0] || null;
    },
    querySelectorAll: (selector) => el.find((c) => c.className.split(' ').includes(selector.slice(1))),
  };
  return el;
}

test('a problem is shown next to its field, tied to it, and goes once the field is right', () => {
  const doc = {};
  doc.createElement = (tag) => fakeElement(doc, tag);
  const form = fakeElement(doc, 'form');
  const inputs = ['name', 'phone'].map((name) => {
    const row = form.appendChild(fakeElement(doc));
    const input = row.appendChild(fakeElement(doc, 'input'));
    Object.assign(input, { name, id: `f-${name}` });
    return input;
  });
  form.elements = Object.assign([...inputs], { name: inputs[0], phone: inputs[1] });
  const [name, phone] = inputs;
  name.value = 'Asha';
  phone.value = '123';

  const errors = watchFields(form, { name: (v) => (v ? null : 'Enter your name.'), phone: phoneProblem });
  assert.equal(errors.check(), false);
  const note = phone.parentElement.children[1];
  assert.match(note.textContent, /has 3/);
  assert.equal(phone.attributes['aria-invalid'], 'true');
  assert.equal(phone.attributes['aria-describedby'], note.id);
  assert.equal(doc.focused, phone);
  assert.equal(name.attributes['aria-invalid'], undefined);

  phone.value = '9876543210';
  form.listeners.input.forEach((fn) => fn({ target: phone }));
  assert.equal(note.hidden, true);
  assert.equal(phone.attributes['aria-invalid'], undefined);
  assert.equal(phone.attributes['aria-describedby'], undefined);
  assert.equal(errors.check(), true);

  // Putting one field right clears the message another field had because of it.
  const match = watchFields(form, { name: (v) => (v === phone.value ? null : 'No match.') });
  match.check();
  phone.value = name.value;
  form.listeners.input.forEach((fn) => fn({ target: phone }));
  assert.equal(name.attributes['aria-invalid'], undefined);

  // A refusal only the shop could know stays until that field itself is edited.
  match.show({ name: 'Not served.' });
  form.listeners.input.forEach((fn) => fn({ target: phone }));
  assert.equal(name.attributes['aria-invalid'], 'true');
  form.listeners.input.forEach((fn) => fn({ target: name }));
  assert.equal(name.attributes['aria-invalid'], undefined);
});

test('messages go into live regions, errors apart, and into an open dialog', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const doc = {};
  doc.createElement = (tag) => fakeElement(doc, tag);
  doc.body = fakeElement(doc, 'body');
  let dialog = null;
  doc.querySelector = () => dialog;
  globalThis.document = doc;
  t.after(() => delete globalThis.document);
  const toasts = (host, role) => host.querySelector(`[role="${role}"]`).children;

  showToast('Saved.', 'success');
  showToast('No stock.', 'error');
  const region = doc.body.children[0];
  assert.equal(region.className, 'c-toast-region');
  assert.equal(toasts(region, 'status')[0].className, 'c-toast c-toast--success');
  assert.equal(toasts(region, 'alert')[0].className, 'c-toast c-toast--error');
  t.mock.timers.tick(4000);
  assert.equal(toasts(region, 'status').length, 0);
  assert.equal(toasts(region, 'alert').length, 1, 'errors stay longer');
  t.mock.timers.tick(3000);
  assert.equal(toasts(region, 'alert').length, 0);

  dialog = doc.body.appendChild(fakeElement(doc, 'dialog'));
  showToast('Only 2 left.', 'warning');
  showToast('Only 2 left.', 'warning');
  assert.equal(toasts(region, 'alert').length, 1, 'the same sentence is not stacked');
  assert.equal(region.parentElement, dialog);
  dialog.listeners.close.forEach((fn) => fn());
  assert.equal(region.parentElement, doc.body);
});

test('every message type has a style', () => {
  const css = fs.readFileSync('components/toast/toast.css', 'utf8');
  assert.match(css, /\.c-toast-region\s*\{[^}]*position: fixed/);
  for (const type of ['success', 'error', 'warning']) assert.ok(css.includes(`.c-toast--${type}`));
  assert.ok(fs.readFileSync('main.js', 'utf8').includes('components/toast/toast.css'));
});
