/**
 * Behaviour under test: which browser errors are reported to the shop, and
 * how problems, health and cancellations are worded for the owner.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildReport } from '../../services/problemReporter.js';
import { describeHealth, describeProblem } from '../../services/admin/problemText.js';
import { cancelledOnWhatsappUrl, openOrdersFromSamePhone, isOpen } from '../../services/admin/orderContact.js';

const here = { origin: 'https://shop.example', page: '/checkout.html' };

test('a script error on our page is reported with its place, without the query', () => {
  const error = new TypeError('x is null');
  const report = buildReport({ error, message: 'Uncaught TypeError: x is null', source: 'https://shop.example/assets/a.js?v=1', line: 3, column: 9 }, here);
  assert.deepEqual(report, { message: 'TypeError: x is null', page: '/checkout.html', source: 'https://shop.example/assets/a.js', line: 3, column: 9 });
});

test('a rejected promise gets its place from the stack', () => {
  const error = Object.assign(new TypeError('boom'), { stack: 'TypeError: boom\n    at f (https://shop.example/assets/b.js:7:21)' });
  const report = buildReport({ error }, here);
  assert.deepEqual([report.message, report.source, report.line, report.column], ['TypeError: boom', 'https://shop.example/assets/b.js', 7, 21]);
});

test('errors that are not the shop’s fault are not reported', () => {
  const from = (stack) => Object.assign(new Error('x'), { stack });
  for (const [name, details] of Object.entries({
    'hidden third-party error': { message: 'Script error.' },
    'browser notice': { message: 'ResizeObserver loop completed with undelivered notifications.' },
    'lost connection': { error: new TypeError('Failed to fetch') },
    'lost connection in Safari': { error: new TypeError('Load failed') },
    'an answer from our API': { error: Object.assign(new Error('Sold out'), { status: 409 }) },
    'no connection, already explained': { error: Object.assign(new Error('You are offline.'), { code: 'offline' }) },
    'browser extension': { error: from('Error: x\n at chrome-extension://abc/content.js:1:2') },
    'another site': { message: 'x', source: 'https://ads.example/a.js', line: 1 },
    nothing: { error: undefined },
  })) {
    assert.equal(buildReport(details, here), null, name);
  }
  // A missing file after an update looks similar, but is the shop's fault.
  assert.ok(buildReport({ error: new TypeError('Failed to fetch dynamically imported module: https://shop.example/a.js') }, here));
});

test('the owner reads problems and health as plain sentences', () => {
  const now = Date.now();
  const row = { kind: 'server', message: 'Error: x', where: 'POST /api/orders', count: 3, firstAt: now - 9e7, lastAt: now, code: 'ABC123' };
  const shown = describeProblem(row, now);
  assert.equal(shown.title, 'A customer could not place an order');
  assert.match(shown.when, /^3 times, last /);
  assert.equal(shown.recent, true);
  assert.match(shown.details, /Code ABC123/);
  assert.match(describeProblem({ ...row, kind: 'browser', where: '/checkout.html' }).title, /page \/checkout\.html/);
  assert.equal(describeHealth({ ok: true, db: true }).tone, 'ok');
  assert.match(describeHealth({ ok: false, db: false }).text, /MongoDB Atlas/);
  assert.match(describeHealth({ ok: false, db: true, settings: false }).text, /ADMIN_PASSWORD/);
  assert.equal(describeHealth(null).label, 'Not answering');
});

test('cancelled orders do not count as open, and the customer can be told', () => {
  const order = (fulfilment) => ({ id: 'ORD-1', fulfilment, customer: { name: 'Asha', phone: '9876543210' }, items: [{ name: 'HP', qty: 1 }], total: 1 });
  const all = [order('open'), order('cancelled'), order('done')];
  const openContacts = all.filter(isOpen).map((o) => ({ id: o.id, phone: o.customer.phone }));
  assert.equal(openOrdersFromSamePhone(all[0], openContacts), 1);
  assert.match(new URL(cancelledOnWhatsappUrl(all[1], 'My Shop')).searchParams.get('text'), /My Shop.*ORD-1 \(HP × 1\) has been cancelled/);
});

test('the Netlify function uses the database error log and the built-in shop settings', () => {
  const source = fs.readFileSync(new URL('../../netlify/functions/api.mjs', import.meta.url), 'utf8');
  assert.match(source, /createProblemLog\(mongoProblemStore\)/);
  const app = /createApp\(([\s\S]*?)\}\);/.exec(source)[1];
  assert.match(app, /problems,/);
  assert.match(app, /atomically: mongoAtomically/);
  assert.match(app, /defaultSettings: builtInSettings/);
});
