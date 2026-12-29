/**
 * Shared setup for server/tests/*.test.js: builds the real Express app with
 * fake repositories and a known test password, starts it on a random port,
 * and returns an `api()` helper (optionally authenticated).
 * Test-only values: the password and secret below are not used anywhere else.
 */
import { createApp } from '../src/app.js';
import { createAuth } from '../src/auth.js';
import { createFakeProductRepository } from './fakeProductRepository.js';
import { createFakeSettingsRepository, createFakeUploadRepository, createFakeOrderRepository, createFakeReviewRepository } from './fakeRepositories.js';

export const TEST_PASSWORD = 'test-admin-password-123';
export const TEST_SECRET = 'test-secret-0123456789abcdef';

export async function startTestServer({ products = [], settings = null, authOptions = {}, wrapProductRepository = (r) => r, limiter, problems, databaseWorks, defaultSettings, atomically, wrapOrderRepository = (r) => r, prepareApp = () => {} } = {}) {
  const auth = createAuth({ password: TEST_PASSWORD, secret: TEST_SECRET, ...authOptions });
  const app = createApp(wrapProductRepository(createFakeProductRepository(products)), {
    auth,
    settingsRepository: createFakeSettingsRepository(settings),
    uploadRepository: createFakeUploadRepository(),
    orderRepository: wrapOrderRepository(createFakeOrderRepository()),
    reviewRepository: createFakeReviewRepository(),
    limiter,
    atomically,
    problems,
    databaseWorks,
    defaultSettings,
  });
  prepareApp(app);
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = { token: null };

  async function api(method, path, body, { token = state.token, raw = false } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (raw) return res;
    const text = await res.text();
    let json = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = text;
      }
    }
    return { status: res.status, body: json, headers: res.headers };
  }

  async function login(password = TEST_PASSWORD) {
    const res = await api('POST', '/api/auth/login', { password }, { token: null });
    if (res.status === 200) state.token = res.body.token;
    return res;
  }

  return {
    api,
    login,
    app,
    auth,
    baseUrl,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
