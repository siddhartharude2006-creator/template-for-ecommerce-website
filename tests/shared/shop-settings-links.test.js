/**
 * normalizeSettings must never pass a non-http(s) link through: maps,
 * website and social links are put into href attributes on every page, and
 * content/shop-settings.json can be hand-edited without validateSettings.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSettings } from '../../services/shopSettings.js';

test('normalizeSettings drops javascript:/data: links and keeps http(s) links', () => {
  const s = normalizeSettings({
    shop: { mapsLink: 'javascript:alert(1)', siteUrl: 'https://shop.example/' },
    social: { instagram: ' JavaScript:alert(1)', facebook: 'data:text/html,x', twitter: 'https://x.com/shop', youtube: 'http://yt.example/c' },
  });
  assert.equal(s.shop.mapsLink, '');
  assert.equal(s.shop.siteUrl, 'https://shop.example');
  assert.equal(s.social.instagram, '');
  assert.equal(s.social.facebook, '');
  assert.equal(s.social.twitter, 'https://x.com/shop');
  assert.equal(s.social.youtube, 'http://yt.example/c');
});
