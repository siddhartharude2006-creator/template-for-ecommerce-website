/**
 * Behaviour under test: customer reviews. Only the owner can add, change or
 * remove them, a hidden one is never public, and junk is refused.
 * (Logins for each route are tested in access.test.js.)
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';
import { MAX_REVIEWS, readReview, todayInIndia } from '../src/reviews.js';

const REVIEW = { name: 'Test Person', rating: 4, text: 'Test text.', date: '2026-01-15', source: '', hidden: false };
let t;
beforeEach(async () => {
  t = await startTestServer();
  await t.login();
});
afterEach(() => t.close());

test('the shop starts with no reviews', async () => {
  assert.deepEqual((await t.api('GET', '/api/reviews', undefined, { token: null })).body, []);
});

test('a hidden review is never public, and shows again when unhidden', async () => {
  const { body: saved, status } = await t.api('POST', '/api/reviews', { ...REVIEW, hidden: true });
  assert.equal(status, 201);
  const shown = async () => (await t.api('GET', '/api/reviews', undefined, { token: null })).body;
  assert.deepEqual(await shown(), []);
  assert.equal((await t.api('GET', '/api/reviews/all')).body.length, 1);
  assert.equal((await t.api('PUT', `/api/reviews/${saved.id}`, { ...saved, hidden: false })).status, 200);
  const { hidden: _h, ...visible } = REVIEW;
  assert.deepEqual(await shown(), [visible], 'only the fields a customer should see');
});

test('newest first, at most 12 in public', async () => {
  for (let day = 10; day < 24; day += 1) await t.api('POST', '/api/reviews', { ...REVIEW, date: `2026-01-${day}` });
  const { body } = await t.api('GET', '/api/reviews');
  assert.equal(body.length, 12);
  assert.equal(body[0].date, '2026-01-23');
});

test('a deleted review is gone and can be added again', async () => {
  const { body } = await t.api('POST', '/api/reviews', REVIEW);
  assert.equal((await t.api('DELETE', `/api/reviews/${body.id}`)).status, 204);
  assert.deepEqual((await t.api('GET', '/api/reviews')).body, []);
  assert.equal((await t.api('DELETE', `/api/reviews/${body.id}`)).status, 404);
  assert.equal((await t.api('PUT', `/api/reviews/${body.id}`, REVIEW)).status, 404);
  assert.equal((await t.api('POST', '/api/reviews', body)).status, 201);
});

test('wrong or oversized fields are refused, each with its own message', async () => {
  const bad = {
    name: ['', '   ', 'x'.repeat(61), { $ne: 1 }],
    rating: [0, 6, 4.5, '5', null],
    text: ['', 'x'.repeat(601), ['a']],
    date: ['', '15/01/2026', '2026-02-31', '1999-12-31', '2999-01-01'],
    source: ['javascript:alert(1)', 'data:text/html,x', 'example.com', `https://example.com/${'x'.repeat(300)}`],
  };
  for (const [field, values] of Object.entries(bad)) {
    for (const value of values) {
      const { errors } = readReview({ ...REVIEW, [field]: value });
      assert.deepEqual(Object.keys(errors), [field], `${field}: ${JSON.stringify(value)?.slice(0, 40)}`);
    }
  }
  const res = await t.api('POST', '/api/reviews', { ...REVIEW, rating: 9 });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.rating);
  assert.equal((await t.api('GET', '/api/reviews/all')).body.length, 0);
});

test('unknown fields and invisible characters are dropped', () => {
  const { review } = readReview({ ...REVIEW, id: 'x', _id: 'y', admin: true, name: 'A\u202eB\n C' });
  assert.deepEqual(Object.keys(review).sort(), Object.keys(REVIEW).sort());
  assert.equal(review.name, 'AB C');
});

test('a review written today in India is accepted while it is still yesterday in UTC', () => {
  const now = Date.parse('2026-12-27T22:30:00Z');
  assert.equal(todayInIndia(now), '2026-12-28');
  assert.deepEqual(readReview({ ...REVIEW, date: '2026-12-28' }, now).errors, {});
  assert.ok(readReview({ ...REVIEW, date: '2026-12-29' }, now).errors.date);
});

test(`no more than ${MAX_REVIEWS} reviews can be stored`, async () => {
  for (let i = 0; i < MAX_REVIEWS; i += 1) await t.api('POST', '/api/reviews', REVIEW);
  assert.equal((await t.api('POST', '/api/reviews', REVIEW)).status, 409);
});
