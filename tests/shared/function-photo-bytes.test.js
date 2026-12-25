/**
 * Behaviour under test: product photos served by the Netlify Function reach
 * the browser byte for byte, and JSON answers stay plain text.
 * Reads the real `binary` option from netlify/functions/api.mjs (that file
 * can't be imported here: it needs a database). No database, no network.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import express from 'express';
import serverless from 'serverless-http';

test('photos are returned byte-exact and JSON is left as text', async () => {
  const source = fs.readFileSync(new URL('../../netlify/functions/api.mjs', import.meta.url), 'utf8');
  const types = source.match(/binary: \[([^\]]*)\]/)?.[1].match(/[^',\s]+/g) ?? [];

  const photo = Buffer.from(Array.from({ length: 1024 }, (_, i) => (i * 37) % 256)); // not valid UTF-8
  const app = express();
  app.get('/photo', (_req, res) => res.type('image/webp').send(photo));
  app.get('/data', (_req, res) => res.json({ ok: true }));
  const handler = serverless(app, { binary: types });
  const get = (path) =>
    handler({ httpMethod: 'GET', path, headers: {}, multiValueHeaders: {}, queryStringParameters: null, body: null }, {});

  const image = await get('/photo');
  assert.equal(image.isBase64Encoded, true);
  assert.ok(Buffer.from(image.body, 'base64').equals(photo));

  const json = await get('/data');
  assert.equal(json.isBase64Encoded, false);
  assert.equal(json.body, '{"ok":true}');
});
