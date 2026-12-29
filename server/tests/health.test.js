/**
 * Behaviour under test: /health?deep=1 tells the truth about the database, and
 * the Netlify Function around the app (src/functionHandler.js) recovers from a
 * failed start. Fake connection and app; no database.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDatabaseCheck } from '../src/health.js';
import { createFunctionHandler } from '../src/functionHandler.js';
import { createMemoryProblemStore, createProblemLog } from '../src/problems.js';
import { startTestServer } from './helpers.js';

const BASE = '/.netlify/functions/api';
function setup(over = {}) {
  const state = { up: true, connects: 0, builds: 0, settings: true };
  const problems = createProblemLog(createMemoryProblemStore());
  const handler = createFunctionHandler({
    connect: async () => {
      state.connects += 1;
      if (!state.up) throw new Error('connect ECONNREFUSED mongodb://user:pw@secret-host/db');
    },
    ping: async () => {
      if (!state.up) throw new Error('no answer');
    },
    buildHandler: () => {
      if (!state.settings) throw new Error('ADMIN_PASSWORD is too short');
      state.builds += 1;
      return async (event) => ({ statusCode: 200, body: `app ${event.path}` });
    },
    problems,
    basePath: BASE,
    healthOptions: { reuseMs: 0, timeoutMs: 50 },
    ...over,
  });
  const get = (path, query) => handler({ path, queryStringParameters: query || {} }, {});
  return { state, problems, get };
}

test('plain /health answers without touching the database; ?deep=1 asks it', async () => {
  const { state, get } = setup();
  state.up = false;
  for (const path of ['/health', `${BASE}/health`]) assert.equal((await get(path)).statusCode, 200);
  assert.equal(state.connects, 0);

  const down = await get('/health', { deep: '1' });
  assert.equal(down.statusCode, 503);
  assert.deepEqual(JSON.parse(down.body), { ok: false, db: false, settings: true });

  state.up = true;
  const up = await get('/health', { deep: '1' });
  assert.equal(up.statusCode, 200);
  assert.deepEqual(JSON.parse(up.body), { ok: true, db: true, settings: true });
  assert.equal(up.headers['cache-control'], 'no-store');
});

test('a database that was connected but stopped answering is reported, even when it hangs', async () => {
  const { get } = setup({ ping: () => new Promise(() => {}) });
  assert.equal((await get('/health', { deep: '1' })).statusCode, 503);
});

test('missing settings make the deep check fail', async () => {
  const { state, get } = setup();
  state.settings = false;
  assert.deepEqual(JSON.parse((await get('/health', { deep: '1' })).body), { ok: false, db: true, settings: false });
});

test('a product called "health" is not mistaken for the health check', async () => {
  const { get } = setup();
  assert.equal((await get('/api/products/health')).body, 'app /api/products/health');
});

test('database down: 503 without details; the next request reconnects and the outage is written down', async () => {
  const { state, get, problems } = setup();
  state.up = false;
  for (let i = 0; i < 2; i += 1) {
    const res = await get('/api/products');
    assert.equal(res.statusCode, 503);
    assert.equal(res.headers['retry-after'], '30');
    assert.ok(!res.body.includes('secret-host'));
  }
  state.up = true;
  assert.equal((await get('/api/products')).statusCode, 200);
  await get('/api/products');
  assert.equal(state.connects, 3, 'connected once more, then kept');
  assert.equal(state.builds, 1);
  const [row] = await problems.list();
  assert.deepEqual([row.where, row.count], ['Starting the API', 2]);
});

test('the check is shared and reused for a few seconds, then asked again', async () => {
  let pings = 0;
  let clock = 0;
  const check = createDatabaseCheck(async () => void (pings += 1), { reuseMs: 5000, now: () => clock });
  assert.deepEqual(await Promise.all([check(), check(), check()]), [true, true, true]);
  assert.equal(pings, 1);
  clock = 5001;
  await check();
  assert.equal(pings, 2);
});

test('the Node server has the same check', async () => {
  const t = await startTestServer({ databaseWorks: async () => false });
  try {
    assert.equal((await t.api('GET', '/health')).status, 200);
    const deep = await t.api('GET', '/health?deep=1');
    assert.equal(deep.status, 503);
    assert.equal(deep.body.db, false);
  } finally {
    await t.close();
  }
});
