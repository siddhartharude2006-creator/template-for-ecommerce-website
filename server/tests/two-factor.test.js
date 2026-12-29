/**
 * Behaviour under test: optional two-step admin sign-in (codes, reuse, clock
 * drift, wrong or missing codes, a mistyped secret never locking the owner
 * out), sessions ending when a credential changes, the login limit under
 * simultaneous guesses, and the sign-in history.
 * Modules: src/totp.js, src/auth.js, src/rateLimit.js, src/signInLog.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';
import { createAuth } from '../src/auth.js';
import { createMemoryRateLimiter, visitorKey } from '../src/rateLimit.js';
import { codeForStep, decodeSecret, decodeSetting, generateSecret, matchingStep, settingFor, STEP_MS } from '../src/totp.js';
import { describeDevice, shortNetwork } from '../src/signInLog.js';

const PASSWORD = 'long-enough-password';
const SESSION = 'x'.repeat(20);
const RFC_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // "12345678901234567890"
const RFC_SETTING = settingFor(RFC_SECRET);
const NOW = 1_800_000_000_000;
const codeAt = (ms, secret = RFC_SECRET) => codeForStep(decodeSecret(secret), Math.floor(ms / STEP_MS));

function authAt(options = {}) {
  const clock = { ms: NOW };
  const auth = createAuth({ password: PASSWORD, secret: SESSION, totpSecret: RFC_SETTING, now: () => clock.ms, ...options });
  return { auth, clock, signIn: (code, password = PASSWORD) => auth.login(password, '9.9.9.9', { code }) };
}

/** What the admin page would get from GET /api/auth/sign-ins. */
function history(auth) {
  const layer = auth.createAuthRouter().stack.find((l) => l.route?.path === '/sign-ins');
  return new Promise((resolve, reject) => layer.route.stack.at(-1).handle({}, { json: resolve }, reject));
}

test('codes match the published RFC 6238 test values', () => {
  const expected = { 59: '287082', 1111111109: '081804', 1111111111: '050471', 1234567890: '005924', 2000000000: '279037', 20000000000: '353130' };
  for (const [seconds, code] of Object.entries(expected)) assert.equal(codeAt(Number(seconds) * 1000), code, seconds);
});

test('setup keys: spaces and lower case are fine, anything else is refused, new ones are random and usable', () => {
  assert.deepEqual(decodeSecret('gezd gnbv-gy3t qojq gezd gnbv gy3t qojq'), Buffer.from('12345678901234567890'));
  for (const bad of ['', undefined, 'SHORT', 'GEZDGNBVGY3TQOJ1', 'not a key at all!!']) assert.equal(decodeSecret(bad), null, String(bad));
  const key = generateSecret();
  assert.match(key, /^[A-Z2-7]{32}$/);
  assert.equal(decodeSecret(key).length, 20);
  assert.notEqual(key, generateSecret());
});

test('a code from one step away is accepted, two steps away is not', () => {
  const key = decodeSecret(RFC_SECRET);
  for (const [steps, ok] of [[-2, false], [-1, true], [0, true], [1, true], [2, false]]) {
    assert.equal(matchingStep(key, codeAt(NOW + steps * STEP_MS), NOW) !== null, ok, `${steps}`);
  }
  for (const junk of ['', '12345', '1234567', 'abcdef', null, {}]) assert.equal(matchingStep(key, junk, NOW), null);
});

test('without ADMIN_TOTP_SECRET the password alone signs in, as before', async () => {
  const { signIn } = authAt({ totpSecret: undefined });
  assert.equal((await signIn('')).ok, true);
});

test('with it, the password alone is not enough; password plus code is', async () => {
  const { signIn, auth } = authAt();
  const asked = await signIn('');
  assert.deepEqual([asked.ok, asked.status, asked.code, asked.token], [false, 401, 'otp_required', undefined]);
  const wrong = await signIn('000000');
  assert.deepEqual([wrong.ok, wrong.status, wrong.code], [false, 401, 'otp_invalid']);
  const ok = await signIn(codeAt(NOW));
  assert.equal(auth.verifyToken(ok.token), true);
});

test('a wrong password never reveals that a code is needed', async () => {
  const { signIn } = authAt();
  const res = await signIn(codeAt(NOW), 'wrong-password');
  assert.equal(res.code, undefined);
  assert.match(res.error, /Invalid password/);
});

test('a code works once, even for two sign-ins at the same moment; older codes die with it', async () => {
  const { signIn, clock } = authAt();
  const both = await Promise.all([signIn(codeAt(NOW)), signIn(codeAt(NOW))]);
  assert.equal(both.filter((r) => r.ok).length, 1);
  assert.equal((await signIn(codeAt(NOW - STEP_MS))).ok, false, 'previous code');
  clock.ms += 5 * STEP_MS;
  assert.equal((await signIn(codeAt(clock.ms + STEP_MS))).ok, true, 'phone clock a little fast');
  assert.equal((await signIn(codeAt(clock.ms - STEP_MS))).ok, false, 'two codes older');
  clock.ms += 5 * STEP_MS;
  assert.equal((await signIn(codeAt(clock.ms))).ok, true, 'next code');
});

test('five wrong codes lock the login; asking for the code does not use up attempts', async () => {
  const { signIn, clock } = authAt();
  for (let i = 0; i < 8; i += 1) assert.equal((await signIn('')).status, 401);
  for (let i = 0; i < 5; i += 1) await signIn('000000');
  assert.equal((await signIn(codeAt(NOW))).status, 429);
  clock.ms += 15 * 60 * 1000;
  assert.equal((await signIn(codeAt(clock.ms))).ok, true, 'open again after 15 minutes');
});

test('a mistyped ADMIN_TOTP_SECRET is reported and ignored, so the owner is never locked out', async (t) => {
  t.mock.method(console, 'error', () => {});
  const s = await startTestServer({ authOptions: { totpSecret: 'oops, not a key' } });
  try {
    assert.equal((await s.login()).status, 200);
    assert.equal((await s.api('GET', '/api/auth/me')).body.twoFactor, 'invalid');
  } finally {
    await s.close();
  }
});

test('the owner can test a new key before switching it on', async () => {
  const s = await startTestServer();
  try {
    await s.login();
    const { secret, setting } = (await s.api('POST', '/api/auth/two-factor/new-key')).body;
    assert.deepEqual(decodeSetting(setting), decodeSecret(secret));
    const check = (body) => s.api('POST', '/api/auth/two-factor/test', body);
    assert.equal((await check({ secret, code: codeAt(Date.now(), secret) })).body.ok, true);
    assert.equal((await check({ secret, code: 'nope' })).body.ok, false);
    assert.equal((await check({ secret: 'bad', code: '123456' })).status, 400);
    assert.equal((await s.api('GET', '/api/auth/me')).body.twoFactor, 'off', 'testing does not switch it on');
  } finally {
    await s.close();
  }
});

test('changing the password, session secret or two-step key signs old sessions out', async () => {
  const base = { password: PASSWORD, secret: SESSION };
  const { token } = await createAuth(base).login(PASSWORD, '1.1.1.1');
  assert.equal(createAuth(base).verifyToken(token), true, 'same settings, another instance');
  for (const change of [{ password: 'another-long-password' }, { secret: 'y'.repeat(20) }, { totpSecret: RFC_SETTING }]) {
    assert.equal(createAuth({ ...base, ...change }).verifyToken(token), false, Object.keys(change)[0]);
  }
});

test('of 20 wrong passwords sent at once, at most 5 are checked', async () => {
  const auth = createAuth({ password: PASSWORD, secret: SESSION });
  const results = await Promise.all(Array.from({ length: 20 }, () => auth.login('wrong', '9.9.9.9')));
  assert.equal(results.filter((r) => /Try again in/.test(r.error)).length, 15, 'the rest are refused unchecked');
  assert.equal((await auth.login(PASSWORD, '9.9.9.9')).status, 429);
});

test('the lock lasts its full length from the fifth failure', async () => {
  let ms = NOW;
  const auth = createAuth({ password: PASSWORD, secret: SESSION, now: () => ms });
  for (let i = 0; i < 4; i += 1) await auth.login('wrong', '9.9.9.9');
  ms += 14 * 60 * 1000;
  await auth.login('wrong', '9.9.9.9');
  ms += 14 * 60 * 1000;
  assert.equal((await auth.login(PASSWORD, '9.9.9.9')).status, 429);
  ms += 60 * 1000;
  assert.equal((await auth.login(PASSWORD, '9.9.9.9')).ok, true);
});

test('IPv6 visitors are counted by /64 block, so changing address inside it gives no extra tries', async () => {
  assert.equal(visitorKey('2001:db8:0:1:aaaa::1'), visitorKey('2001:0DB8::1:ffff:0:0:2'));
  assert.notEqual(visitorKey('2001:db8:0:1::1'), visitorKey('2001:db8:0:2::1'));
  assert.equal(visitorKey('::ffff:203.0.113.9'), '203.0.113.9');
  assert.equal(visitorKey('fe80::1%eth0'), 'fe80:0:0:0::/64');
  for (const missing of [undefined, '', 'junk']) assert.equal(visitorKey(missing), null);

  const auth = createAuth({ password: PASSWORD, secret: SESSION });
  for (let i = 1; i <= 5; i += 1) await auth.login('wrong', `2001:db8:0:1::${i}`);
  assert.equal((await auth.login(PASSWORD, '2001:db8:0:1::99')).status, 429);
  assert.equal((await auth.login(PASSWORD, '2001:db8:0:2::1')).ok, true);
});

test('sign-in history: results are listed newest first, with no full address, browser string or password', async () => {
  const s = await startTestServer();
  try {
    await s.login('wrong-password-typed');
    await s.login();
    const { body } = await s.api('GET', '/api/auth/sign-ins');
    assert.deepEqual(body.map((r) => r.result).sort(), ['success', 'wrong_password']);
    assert.deepEqual(Object.keys(body[0]).sort(), ['at', 'device', 'network', 'result']);
    assert.equal(body[0].network, '127.0.0.*');
    assert.ok(!JSON.stringify(body).includes('wrong-password-typed'));
  } finally {
    await s.close();
  }
  assert.equal(shortNetwork('203.0.113.77'), '203.0.113.*');
  assert.equal(describeDevice('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36'), 'Chrome on Android');
  assert.equal(describeDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Version/17.5 Safari/604.1'), 'Safari on iPhone or iPad');
  assert.equal(describeDevice(undefined), 'Unknown device');
});

test('the right password with a wrong code is recorded as such, and a flood of failures cannot hide it or a success', async () => {
  const { auth, signIn } = authAt();
  await signIn(codeAt(NOW));
  await signIn('000000');
  for (let i = 0; i < 300; i += 1) await auth.login('wrong', `10.0.${i}.1`);
  const rows = await history(auth);
  assert.equal(rows.filter((r) => r.result === 'success').length, 1);
  assert.equal(rows.filter((r) => r.result === 'wrong_code').length, 1);
  assert.ok(rows.length <= 12);
});

test('a broken sign-in history never blocks the login', async (t) => {
  t.mock.method(console, 'error', () => {});
  const signIns = { add: async () => { throw new Error('db down'); }, list: async () => [] };
  const auth = createAuth({ password: PASSWORD, secret: SESSION, signIns });
  assert.equal((await auth.login(PASSWORD, '1.1.1.1')).ok, true);
});

test('memory limiter: windows end, undo and clear work', async () => {
  let ms = 0;
  const limiter = createMemoryRateLimiter({ now: () => ms });
  const hit = async () => (await limiter.hit('k', { windowMs: 100 })).count;
  assert.deepEqual([await hit(), await hit()], [1, 2]);
  await limiter.undo('k');
  assert.equal(await hit(), 2);
  ms = 100;
  assert.equal(await hit(), 1);
  await limiter.clear('k');
  assert.equal(await hit(), 1);
});

test('a slip in the pasted ADMIN_TOTP_SECRET counts as "not valid", never as another key', () => {
  assert.ok(decodeSetting(RFC_SETTING));
  assert.ok(decodeSetting(RFC_SETTING.toLowerCase().match(/.{1,4}/g).join(' ')), 'spaces and case do not matter');
  const slips = [RFC_SECRET, RFC_SETTING.slice(0, -1), RFC_SETTING.slice(0, 16), RFC_SETTING.slice(4), `${RFC_SETTING}A`, 'replace-me-with-your-key'];
  for (let i = 0; i < 32; i += 1) slips.push(`${RFC_SETTING.slice(0, i)}${RFC_SETTING[i] === 'A' ? 'B' : 'A'}${RFC_SETTING.slice(i + 1)}`);
  for (const slip of slips) assert.equal(decodeSetting(slip), null, slip);
});

test('wrong codes are limited across all addresses together, and a new password resets that', async () => {
  const limiter = createMemoryRateLimiter({ now: () => NOW });
  const { auth } = authAt({ limiter });
  for (let i = 0; i < 20; i += 1) assert.equal((await auth.login(PASSWORD, `10.0.${i}.1`, { code: '000000' })).status, 401);
  const refused = await auth.login(PASSWORD, '10.9.9.9', { code: codeAt(NOW) });
  assert.equal(refused.status, 429);
  assert.match(refused.error, /change ADMIN_PASSWORD/);
  const { auth: changed } = authAt({ limiter, password: 'a-brand-new-password' });
  assert.equal((await changed.login('a-brand-new-password', '10.9.9.8', { code: codeAt(NOW) })).ok, true);
});

test('strangers without the password cannot use up the shared wrong-code limit, and good sign-ins do not count', async () => {
  const { auth, clock } = authAt();
  for (let i = 0; i < 100; i += 1) await auth.login('wrong', `10.0.${i}.1`, { code: '000000' });
  for (let i = 0; i < 25; i += 1) {
    clock.ms += 3 * STEP_MS;
    assert.equal((await auth.login(PASSWORD, '9.9.9.9', { code: codeAt(clock.ms) })).ok, true, `sign-in ${i}`);
  }
});

test('stopping at the code step is shown to the owner, but not for a sign-in that then succeeds', async () => {
  const { auth, clock } = authAt();
  for (let i = 0; i < 50; i += 1) await auth.login(PASSWORD, '6.6.6.6');
  await auth.login(PASSWORD, '9.9.9.9');
  clock.ms += 5000;
  await auth.login(PASSWORD, '9.9.9.9', { code: codeAt(clock.ms) });
  assert.deepEqual((await history(auth)).map((r) => [r.result, r.network]), [['success', '9.9.9.*'], ['no_code', '6.6.6.*']]);
});

test('many normal sign-ins neither raise a false alarm nor push a real one off the list', async () => {
  const { auth, clock } = authAt();
  await auth.login(PASSWORD, '6.6.6.6', { code: '000000' });
  for (let i = 0; i < 30; i += 1) {
    clock.ms += 3 * STEP_MS;
    await auth.login(PASSWORD, '9.9.9.9');
    await auth.login(PASSWORD, '9.9.9.9', { code: codeAt(clock.ms) });
  }
  assert.deepEqual((await history(auth)).filter((r) => r.result !== 'success').map((r) => r.result), ['wrong_code']);
});

test('a successful login clears earlier failures', async () => {
  const auth = createAuth({ password: PASSWORD, secret: SESSION });
  for (let round = 0; round < 3; round += 1) {
    for (let i = 0; i < 4; i += 1) await auth.login('wrong', '9.9.9.9');
    assert.equal((await auth.login(PASSWORD, '9.9.9.9')).ok, true, `round ${round}`);
  }
});

test('stored failures are capped per day', async () => {
  let stored = 0;
  const signIns = { add: async () => void (stored += 1), list: async () => [] };
  const auth = createAuth({ password: PASSWORD, secret: SESSION, signIns });
  for (let i = 0; i < 300; i += 1) await auth.login('wrong', `10.1.${i % 250}.${i}`);
  assert.equal(stored, 200);
});

test('odd characters in a token are a refusal, not a server error', () => {
  const { auth } = authAt();
  assert.equal(auth.verifyToken(`abc.${'é'.repeat(43)}`), false);
});
