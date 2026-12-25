/**
 * Behaviour under test: the admin login page asks for the authenticator code
 * when the server wants one, and sends it. Without this the owner could not
 * sign in with two-step sign-in on. Runs the real page script and API client
 * against a minimal stand-in for the page.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const store = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)), removeItem: (k) => void map.delete(k) };
};

test('login page: password, then the code field appears, then the code is sent', async () => {
  const html = fs.readFileSync(new URL('../../pages/admin/index.html', import.meta.url), 'utf8');
  const elements = {};
  const getElementById = (id) => {
    assert.ok(html.includes(`id="${id}"`), `#${id} exists in the page`);
    elements[id] ??= { value: '', hidden: true, focus() { getElementById.focused = id; }, addEventListener(type, fn) { this[type] = fn; } };
    return elements[id];
  };
  let wentTo = '';
  const location = { search: '', replace: (url) => (wentTo = url) };
  Object.assign(globalThis, { localStorage: store(), sessionStorage: store(), document: { getElementById }, window: { location } });

  const sent = [];
  globalThis.fetch = async (_url, { body }) => {
    sent.push(JSON.parse(body));
    const ok = sent.at(-1).code === '123456';
    const reply = ok ? { token: 't', expiresAt: Date.now() + 60000 } : { error: 'Enter the code', code: 'otp_required' };
    return new Response(JSON.stringify(reply), { status: ok ? 200 : 401 });
  };
  const { config } = await import('../../services/config.js');
  config.backend.apiBaseUrl = 'http://shop.test';
  await import('../../services/admin/pages/login.js');

  const submit = () => elements['admin-login-form'].submit({ preventDefault() {} });
  elements['admin-password'].value = 'secret-password';
  await submit();
  assert.equal(elements['login-code-field'].hidden, false);
  assert.equal(getElementById.focused, 'admin-code');
  assert.equal(wentTo, '');

  elements['admin-code'].value = '123456';
  await submit();
  assert.deepEqual(sent.at(-1), { password: 'secret-password', code: '123456' });
  assert.equal(wentTo, '/admin/dashboard.html');
});
