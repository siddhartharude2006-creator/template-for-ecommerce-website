/**
 * server/ is deployed on its own, so it can't import from services/.
 * server/src/shopSettings.js is therefore a byte-for-byte copy of
 * services/shopSettings.js. This test fails if the two drift apart —
 * fix it with:  cp services/shopSettings.js server/src/shopSettings.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const normalize = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

test('server/src/shopSettings.js matches services/shopSettings.js', () => {
  assert.equal(normalize('server/src/shopSettings.js'), normalize('services/shopSettings.js'));
});
