/**
 * Delivery PIN codes — part of the shop settings (content/shop-settings.json
 * or the API in backend mode), shared with Admin → Settings through
 * services/admin/settingsStore.js. No separate per-browser list any more.
 */
import { config } from '../config.js';
import { getCachedSettings, saveSettings } from './settingsStore.js';

export function validate(pinCode) {
  return /^\d{6}$/.test(String(pinCode || '').trim());
}

export function load() {
  return [...getCachedSettings().delivery.pinCodes];
}

export function loadCodPins() {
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

  const current = getCachedSettings();
  const { mode, saveResult } = await saveSettings(
    { ...current, delivery: { ...current.delivery, pinCodes: clean } },
    { exportFile }
  );
  return { pinCodes: clean, mode, saveResult: saveResult || { method: mode } };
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
