/**
 * Six-digit codes from an authenticator app (TOTP, RFC 6238: SHA-1, 30-second
 * steps), built on node:crypto. Used by src/auth.js for the optional second
 * step of the admin login. Checked against the RFC's own test values in
 * tests/two-factor.test.js.
 */
import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const STEP_MS = 30 * 1000;

const KEY_LENGTH = 32;
const CHECK_LENGTH = 4;

/** Upper-case without spaces, dashes or padding, so a hand-copied key still works. */
export const normalizeSecret = (secret) => String(secret ?? '').toUpperCase().replace(/[\s=-]/g, '');

/** Bytes of a 32-character base32 key, or null when it isn't one. */
export function decodeSecret(secret) {
  const text = normalizeSecret(secret);
  if (text.length !== KEY_LENGTH || !/^[A-Z2-7]+$/.test(text)) return null;
  const bytes = [];
  let bits = 0;
  let value = 0;
  for (const char of text) {
    value = ((value << 5) | ALPHABET.indexOf(char)) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((value >> bits) & 0xff);
    }
  }
  return Buffer.from(bytes);
}

/** A new random 160-bit key as 32 base32 characters. */
export function generateSecret() {
  return Array.from(crypto.randomBytes(32), (byte) => ALPHABET[byte & 31]).join('');
}

/**
 * The value to save as ADMIN_TOTP_SECRET: the key plus four check characters.
 * A slip while copying it then shows up as "not valid" (two-step sign-in stays
 * off) instead of switching on with a key the owner's phone doesn't have.
 */
export function settingFor(secret) {
  const key = normalizeSecret(secret);
  const digest = crypto.createHash('sha256').update(key).digest();
  return key + Array.from(digest.subarray(0, CHECK_LENGTH), (byte) => ALPHABET[byte & 31]).join('');
}

/** Key bytes from an ADMIN_TOTP_SECRET value, or null when it was mistyped. */
export function decodeSetting(value) {
  const text = normalizeSecret(value);
  const secret = text.slice(0, KEY_LENGTH);
  return decodeSecret(secret) && text === settingFor(secret) ? decodeSecret(secret) : null;
}

export function codeForStep(key, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = crypto.createHmac('sha1', key).update(counter).digest();
  const offset = digest[digest.length - 1] & 0xf;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/**
 * The time step a code belongs to, or null if it is wrong. One step either
 * side of now is accepted, for phones whose clock is slightly off.
 */
export function matchingStep(key, code, nowMs) {
  const digits = String(code ?? '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(digits)) return null;
  const current = Math.floor(nowMs / STEP_MS);
  let match = null;
  for (const step of [current - 1, current, current + 1]) {
    if (step >= 0 && crypto.timingSafeEqual(Buffer.from(codeForStep(key, step)), Buffer.from(digits))) match = step;
  }
  return match;
}
