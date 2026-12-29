/**
 * Behaviour under test: when the API runs as a Netlify Function, the login
 * lockout applies per visitor, not to everyone at once.
 * Modules: server/src/clientIp.js and server/src/auth.js, run through
 * serverless-http the way netlify/functions/api.mjs does. No database.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import express from 'express';
import serverless from 'serverless-http';
import { createAuth } from '../../server/src/auth.js';
import { applyClientIp } from '../../server/src/clientIp.js';

const PASSWORD = 'test-admin-password-123';

function loginFrom(handler, ip, password, extraHeaders = {}) {
  return handler(
    {
      httpMethod: 'POST',
      path: '/api/auth/login',
      headers: { 'content-type': 'application/json', 'x-nf-client-connection-ip': ip, ...extraHeaders },
      multiValueHeaders: {},
      queryStringParameters: null,
      body: JSON.stringify({ password }),
      isBase64Encoded: false,
    },
    {}
  );
}

test('five wrong passwords lock out only that visitor, not the shop owner', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuth({ password: PASSWORD, secret: 'test-secret-0123456789' }).createAuthRouter());
  const handler = serverless(app, { request: applyClientIp });

  for (let i = 0; i < 5; i += 1) {
    // A forged X-Forwarded-For must not give the attacker a fresh set of tries.
    await loginFrom(handler, '203.0.113.99', 'wrong-password', { 'x-forwarded-for': `6.6.6.${i}` });
  }
  assert.equal((await loginFrom(handler, '203.0.113.99', PASSWORD)).statusCode, 429, 'attacker is locked');
  assert.equal((await loginFrom(handler, '203.0.113.10', PASSWORD)).statusCode, 200, 'owner can still sign in');
});

test('the Netlify function uses the client IP hook', () => {
  const source = fs.readFileSync(new URL('../../netlify/functions/api.mjs', import.meta.url), 'utf8');
  assert.match(source, /serverless\(app, \{[^}]*request: applyClientIp/);
});

test('the Netlify function passes the two-step key and the shared, database-backed stores', () => {
  const source = fs.readFileSync(new URL('../../netlify/functions/api.mjs', import.meta.url), 'utf8');
  const auth = /createAuth\(\{([\s\S]*?)\}\)/.exec(source)[1];
  assert.match(auth, /totpSecret: process\.env\.ADMIN_TOTP_SECRET/);
  assert.match(auth, /limiter: mongoRateLimiter/);
  assert.match(auth, /signIns: mongoSignInStore/);
  assert.match(/createApp\(([\s\S]*?)\}\);/.exec(source)[1], /limiter: mongoRateLimiter/);
});
