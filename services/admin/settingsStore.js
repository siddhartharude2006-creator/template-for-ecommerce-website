/**
 * Admin-side store for shop settings (name, address, city, PIN codes,
 * phone, hours, delivery charges, social links).
 *
 * Used by services/admin/pages/settings.js and services/admin/pinCodes.js,
 * so both admin pages read and write the same single source:
 *
 *  - Backend mode (VITE_API_BASE_URL set): GET/PUT /api/settings. A save is
 *    live for every visitor immediately.
 *  - Static mode: writes content/shop-settings.json (into the connected
 *    project folder, or as a download to copy there). It goes live on the
 *    next build/deploy. A draft copy is kept in this browser so the admin's
 *    forms keep showing their pending edits — the storefront never reads it.
 */
import { getSettings, applySettings } from '../config.js';
import { normalizeSettings, validateSettings } from '../shopSettings.js';
import { apiClient, isBackendConfigured } from '../apiClient.js';
import { saveJsonFile } from './storage.js';

const DRAFT_KEY = 'admin_settings_draft';
export const SETTINGS_FILE_PATH = 'content/shop-settings.json';

let cache = null;

function readDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    return draft ? normalizeSettings(draft) : null;
  } catch {
    return null;
  }
}

/** Settings as the admin should see them right now (sync). */
export function getCachedSettings() {
  if (cache) return cache;
  cache = (!isBackendConfigured() && readDraft()) || getSettings();
  return cache;
}

/** Refresh from the API in backend mode; otherwise the draft or the build's file. */
export async function loadSettings() {
  if (isBackendConfigured()) {
    try {
      const live = await apiClient.getSettings();
      if (live) {
        cache = normalizeSettings(live);
        applySettings(cache);
        return cache;
      }
    } catch (err) {
      console.warn('Could not load live settings, showing built-in ones:', err.message);
    }
  }
  return getCachedSettings();
}

/** True when this browser holds static-mode edits not yet in the deployed build. */
export function hasUnpublishedDraft() {
  if (isBackendConfigured()) return false;
  const draft = readDraft();
  return Boolean(draft) && JSON.stringify(draft) !== JSON.stringify(getSettings());
}

/**
 * Validate and save. Throws an Error (with .errors = { field: message }) on
 * invalid input or a failed API call, so callers can show it to the admin.
 * Returns { settings, mode: 'live' | 'file', saveResult? }.
 */
export async function saveSettings(next, { exportFile = true } = {}) {
  const errors = validateSettings(next);
  if (Object.keys(errors).length) {
    const err = new Error(Object.values(errors)[0]);
    err.errors = errors;
    throw err;
  }
  const clean = normalizeSettings(next);

  if (isBackendConfigured()) {
    const saved = await apiClient.updateSettings(clean);
    cache = normalizeSettings(saved || clean);
    applySettings(cache);
    return { settings: cache, mode: 'live' };
  }

  localStorage.setItem(DRAFT_KEY, JSON.stringify(clean));
  cache = clean;
  let saveResult = { method: 'local', path: SETTINGS_FILE_PATH };
  if (exportFile) saveResult = await saveJsonFile(SETTINGS_FILE_PATH, clean);
  return { settings: clean, mode: 'file', saveResult };
}

/** Write the current (draft) settings to content/shop-settings.json. */
export async function exportSettingsFile() {
  return saveJsonFile(SETTINGS_FILE_PATH, getCachedSettings());
}

/** Drop this browser's static-mode draft (back to the deployed settings). */
export function discardDraft() {
  localStorage.removeItem(DRAFT_KEY);
  cache = null;
}
