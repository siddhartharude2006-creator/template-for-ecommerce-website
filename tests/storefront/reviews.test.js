/**
 * Behaviour under test: reviews come only from the owner's list. None are
 * written into the site, what customers wrote is escaped, and stars have words.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import { reviewCardHtml, reviewDate, sourceLinkHtml, starsHtml } from '../../services/reviewText.js';

test('no invented reviews in the site, and the section starts hidden', () => {
  for (const file of globSync(['services/**/*.js', 'pages/*.html', 'components/**/*.{js,html}', 'content/*'])) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /Rahul S\.|Priya M\.|Amit K\.|Sneha P\.|★★★/, file);
  }
  assert.match(readFileSync('pages/index.html', 'utf8'), /<section[^>]*id="reviews" hidden>/);
});

test('everything in a review is escaped', () => {
  const evil = '<img src=x onerror=alert(1)>"';
  const html = reviewCardHtml({ name: evil, text: evil, rating: evil, date: evil, source: `https://x.test/"${evil}` });
  assert.ok(!html.includes('<img'));
  assert.ok(!/href="[^"]*"[^ >]/.test(html), 'the link attribute cannot be broken out of');
});

test('stars are read as words', () => {
  assert.match(starsHtml(4), /role="img" aria-label="4 out of 5 stars">★★★★☆</);
});

test('only web addresses become links; dates are readable', () => {
  assert.equal(sourceLinkHtml('javascript:alert(1)'), '');
  assert.equal(sourceLinkHtml(''), '');
  assert.match(sourceLinkHtml('https://maps.google.com/x'), /rel="noopener noreferrer nofollow"/);
  assert.equal(reviewDate('2026-12-28'), '28 Dec 2026');
  assert.equal(reviewDate('nonsense'), '');
});
