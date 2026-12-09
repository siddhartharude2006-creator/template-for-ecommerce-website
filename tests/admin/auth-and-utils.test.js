import test from 'node:test';
import assert from 'node:assert/strict';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

globalThis.localStorage = createMemoryStorage();
globalThis.sessionStorage = createMemoryStorage();
globalThis.window = { location: { pathname: '/admin/index.html', href: 'http://localhost:3000/admin/index.html', replace() {} } };

const { adminConfig } = await import('../../services/admin-config.js');
const { hashPassword, login, logout, checkSession, isLockedOut, changePassword } = await import(
  '../../services/admin/auth.js'
);
const DEFAULT_TEST_HASH = '494a715f7e9b4071aca61bac42ca858a309524e5864f0920030862a4ae7589be';
const { validate: validatePin, parseBulk } = await import('../../services/admin/pinCodes.js');
const { createZipBlob, parseZipArrayBuffer } = await import('../../services/admin/storage.js');

test('hashPassword returns 64-char SHA-256 hex', async () => {
  const hash = await hashPassword('changeme123');
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(hash, '494a715f7e9b4071aca61bac42ca858a309524e5864f0920030862a4ae7589be');
});

test('login succeeds with default password and sets session', async () => {
  localStorage.clear();
  adminConfig.passwordHash = DEFAULT_TEST_HASH;
  const token = await login('changeme123');
  assert.ok(token);
  assert.equal(checkSession(), true);
  logout();
  assert.equal(checkSession(), false);
});

test('login locks out after 5 wrong attempts', async () => {
  localStorage.clear();
  adminConfig.passwordHash = DEFAULT_TEST_HASH;
  for (let i = 0; i < 5; i++) {
    await assert.rejects(() => login('wrong-pass'));
  }
  assert.equal(isLockedOut(), true);
  await assert.rejects(() => login('changeme123'), /Too many attempts/);
});

test('changePassword updates stored password hash', async () => {
  localStorage.clear();
  adminConfig.passwordHash = DEFAULT_TEST_HASH;
  await changePassword('changeme123', 'newsecret99');
  const token = await login('newsecret99');
  assert.ok(token);
});

test('pinCodes validate and parseBulk handle valid, invalid, and duplicate PINs', () => {
  assert.equal(validatePin('400001'), true);
  assert.equal(validatePin('12345'), false);
  assert.equal(validatePin('40000A'), false);

  const parsed = parseBulk('400001, 400002, 400001, abc, 123');
  assert.deepEqual(parsed.valid, ['400001', '400002']);
  assert.deepEqual(parsed.invalid, ['abc', '123']);
});

test('createZipBlob and parseZipArrayBuffer round-trip UTF-8 files', async () => {
  const blob = createZipBlob([
    { name: 'product-data/test.json', content: '{"name":"Test Laptop","price":35000}' },
    { name: 'content/about-us.md', content: '# About Us\nLocal shop.' },
  ]);
  const buf = await blob.arrayBuffer();
  const entries = await parseZipArrayBuffer(buf);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].name, 'product-data/test.json');
  assert.match(entries[0].text, /Test Laptop/);
  assert.equal(entries[1].name, 'content/about-us.md');
});
