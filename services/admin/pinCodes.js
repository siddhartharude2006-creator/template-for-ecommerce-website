import { adminConfig } from '../admin-config.js';
import { config } from '../config.js';
import { saveFile } from './storage.js';

const PIN_CODES_KEY = 'admin_pin_codes';
const COD_PIN_CODES_KEY = 'admin_cod_pin_codes';

export function validate(pinCode) {
  return /^\d{6}$/.test(String(pinCode || '').trim());
}

export function load() {
  try {
    const stored = localStorage.getItem(PIN_CODES_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // ignore corrupt JSON
  }
  return [...(adminConfig.deliveryPinCodes || config.delivery.pinCodes || [])];
}

export function loadCodPins() {
  try {
    const stored = localStorage.getItem(COD_PIN_CODES_KEY);
    if (stored) return JSON.parse(stored);
  } catch {
    // ignore
  }
  return [...(config.payments?.cod?.pinCodes || [])];
}

export function parseBulk(text) {
  const tokens = String(text || '')
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const valid = [];
  const invalid = [];
  const seen = new Set();

  for (const token of tokens) {
    if (!validate(token)) {
      invalid.push(token);
    } else if (!seen.has(token)) {
      seen.add(token);
      valid.push(token);
    }
  }

  return { valid, invalid };
}

export async function save(pinCodes, { exportFile = true } = {}) {
  const clean = [];
  const seen = new Set();
  for (const pin of pinCodes) {
    const trimmed = String(pin).trim();
    if (!validate(trimmed)) {
      throw new Error(`"${trimmed}" is not a valid 6-digit PIN code.`);
    }
    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      clean.push(trimmed);
    }
  }

  localStorage.setItem(PIN_CODES_KEY, JSON.stringify(clean));

  let saveResult = { method: 'local' };
  if (exportFile) {
    const payload = JSON.stringify({ deliveryPinCodes: clean }, null, 2) + '\n';
    saveResult = await saveFile('delivery-pin-codes.json', payload, 'application/json');
  }

  return { pinCodes: clean, saveResult };
}

export async function addPin(pinCode, options) {
  const trimmed = String(pinCode || '').trim();
  if (!validate(trimmed)) {
    throw new Error('PIN code must be exactly 6 digits (e.g., 400001).');
  }
  const current = load();
  if (current.includes(trimmed)) {
    throw new Error(`PIN code ${trimmed} is already in your list.`);
  }
  return await save([...current, trimmed], options);
}

export async function removePin(pinCode, options) {
  const current = load().filter((p) => p !== String(pinCode).trim());
  return await save(current, options);
}

export function exportCsv() {
  const list = load();
  return 'pincode\n' + list.join('\n') + '\n';
}
