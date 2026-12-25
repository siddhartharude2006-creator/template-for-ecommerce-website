import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { changePassword } from '../auth.js';
import { loadAll, saveToLocalStore } from '../products.js';
import { save as savePins } from '../pinCodes.js';
import { getCachedSettings, loadSettings, saveSettings, hasUnpublishedDraft, discardDraft, SETTINGS_FILE_PATH } from '../settingsStore.js';
import { parsePinCodes, normalizeSettings } from '../../shopSettings.js';
import { isBackendConfigured } from '../../apiClient.js';
import { listFiles as listContentFiles, load as loadContent, save as saveContent } from '../content.js';
import { initSignInSecurity } from './signInSecurity.js';
import { createZipBlob, parseZipArrayBuffer, triggerDownload } from '../storage.js';

/* ---------- Shop details form <-> settings object ---------- */
const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  keys.slice(0, -1).forEach((k) => {
    o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {};
    o = o[k];
  });
  o[keys[keys.length - 1]] = value;
}

function fillShopForm(form, settings) {
  for (const el of form.elements) {
    if (!el.name) continue;
    const value = getPath(settings, el.name);
    if (el.type === 'checkbox') el.checked = Boolean(value);
    else if (el.name === 'delivery.pinCodes') el.value = (value || []).join(', ');
    else el.value = value ?? '';
  }
  updatePinCount(form);
}

function readShopForm(form) {
  const out = normalizeSettings(getCachedSettings());
  for (const el of form.elements) {
    if (!el.name) continue;
    let value = el.type === 'checkbox' ? el.checked : el.value.trim();
    if (el.name === 'delivery.pinCodes') value = el.value.split(/[\s,;]+/).filter(Boolean);
    setPath(out, el.name, value);
  }
  return out;
}

function updatePinCount(form) {
  const count = document.getElementById('si-pin-count');
  const field = form.elements['delivery.pinCodes'];
  if (count && field) count.textContent = `(${parsePinCodes(field.value).length} valid PIN codes)`;
}

function showFieldErrors(form, errors = {}) {
  form.querySelectorAll('[data-error-for]').forEach((p) => {
    const name = p.getAttribute('data-error-for');
    const msg = errors[name];
    p.textContent = msg || '';
    p.hidden = !msg;
    const input = form.elements[name];
    if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  });
  const first = Object.keys(errors)[0];
  if (first) form.elements[first]?.focus();
}

if (initAdminShell('settings')) {
  const shopForm = document.getElementById('shop-info-form');
  const pwForm = document.getElementById('password-change-form');
  const modeNote = document.getElementById('settings-mode-note');
  const discardBtn = document.getElementById('settings-discard-btn');
  const liveMode = isBackendConfigured();

  const refreshModeNote = () => {
    if (!modeNote) return;
    if (liveMode) {
      modeNote.textContent = 'Changes you save here are live on your website immediately.';
    } else if (hasUnpublishedDraft()) {
      modeNote.textContent = `You have unpublished changes. Save to write ${SETTINGS_FILE_PATH}, then redeploy the site to publish them.`;
    } else {
      modeNote.textContent = `Saving writes ${SETTINGS_FILE_PATH} (to your connected shop folder, or as a download). Redeploy the site to publish changes.`;
    }
    if (discardBtn) discardBtn.hidden = liveMode || !hasUnpublishedDraft();
  };

  if (shopForm) {
    fillShopForm(shopForm, getCachedSettings());
    refreshModeNote();
    loadSettings().then((settings) => {
      fillShopForm(shopForm, settings);
      refreshModeNote();
    });

    shopForm.elements['delivery.pinCodes']?.addEventListener('input', () => updatePinCount(shopForm));

    shopForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('settings-save-btn');
      if (saveBtn) saveBtn.disabled = true;
      try {
        const { mode, saveResult } = await saveSettings(readShopForm(shopForm), { exportFile: true });
        showFieldErrors(shopForm, {});
        fillShopForm(shopForm, getCachedSettings());
        if (mode === 'live') {
          showToast('Shop details saved — live on your website now.', 'success');
        } else if (saveResult?.method === 'folder') {
          showToast(`Saved to ${SETTINGS_FILE_PATH} in your shop folder. Redeploy to publish.`, 'success');
        } else {
          showToast('Downloaded shop-settings.json — put it in the content/ folder and redeploy.', 'success');
        }
      } catch (err) {
        if (err.errors) showFieldErrors(shopForm, err.errors);
        showToast(err.message || 'Could not save shop details.', 'error');
      } finally {
        if (saveBtn) saveBtn.disabled = false;
        refreshModeNote();
      }
    });

    discardBtn?.addEventListener('click', () => {
      discardDraft();
      fillShopForm(shopForm, getCachedSettings());
      showFieldErrors(shopForm, {});
      refreshModeNote();
      showToast('Unpublished changes discarded.', 'info');
    });
  }

  if (liveMode && pwForm) {
    const panel = pwForm.closest('.c-admin-panel');
    if (panel) {
      panel.querySelector('.c-admin-panel__title').textContent = 'Admin Password';
      pwForm.hidden = true;
      const note = document.createElement('p');
      note.className = 'c-admin-page-desc';
      note.textContent =
        'Your live server checks the admin password. To change it, update the ADMIN_PASSWORD setting where the server is hosted and restart it. Everyone who is signed in, on any device, is then signed out.';
      pwForm.after(note);
    }
  }

  if (liveMode) initSignInSecurity();

  const pwFeedback = document.getElementById('pw-feedback');
  const togglePwBtn = document.getElementById('toggle-pw-visibility');

  togglePwBtn?.addEventListener('click', () => {
    const inputs = ['pw-current', 'pw-new', 'pw-confirm']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const show = inputs[0]?.type === 'password';
    inputs.forEach((input) => {
      input.type = show ? 'text' : 'password';
    });
    togglePwBtn.textContent = show ? 'Hide Passwords' : 'Show Passwords';
  });

  const setPwFeedback = (msg, isError = false) => {
    if (!pwFeedback) return;
    pwFeedback.textContent = msg;
    pwFeedback.className = `text-sm mt-3 mb-0 ${isError ? 'text-error' : 'text-success'}`;
    pwFeedback.hidden = false;
  };

  pwForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (pwFeedback) pwFeedback.hidden = true;
    const fd = new FormData(pwForm);
    const currentPassword = String(fd.get('currentPassword') || '');
    const newPassword = String(fd.get('newPassword') || '');
    const confirmPassword = String(fd.get('confirmPassword') || '');

    if (!currentPassword) {
      setPwFeedback('Please enter your current password.', true);
      showToast('Please enter your current password.', 'error');
      return;
    }

    if (newPassword.length < 6) {
      setPwFeedback('New password must be at least 6 characters.', true);
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwFeedback('New passwords do not match.', true);
      showToast('New passwords do not match.', 'error');
      return;
    }

    try {
      await changePassword(currentPassword, newPassword);
      pwForm.reset();
      setPwFeedback('Password updated! Use your new password next time you sign in.', false);
      showToast('Password updated!', 'success');
    } catch (err) {
      const msg = err.message || 'Could not update password.';
      setPwFeedback(msg, true);
      showToast(msg, 'error');
    }
  });

  document.getElementById('export-all-zip-btn')?.addEventListener('click', () => {
    const files = [];
    for (const product of loadAll()) {
      files.push({
        name: `product-data/${product.slug}.json`,
        content: JSON.stringify(product, null, 2) + '\n',
      });
    }
    for (const fileName of listContentFiles()) {
      files.push({
        name: `content/${fileName}`,
        content: loadContent(fileName),
      });
    }
    files.push({
      name: SETTINGS_FILE_PATH,
      content: JSON.stringify(getCachedSettings(), null, 2) + '\n',
    });

    const zipBlob = createZipBlob(files);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerDownload(`laptop-shop-backup-${dateStamp}.zip`, zipBlob, 'application/zip');
    showToast('Backup ZIP downloaded!', 'success');
  });

  document.getElementById('import-backup-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.name.endsWith('.zip')) {
        const buffer = await file.arrayBuffer();
        const entries = await parseZipArrayBuffer(buffer);
        let restored = 0;

        for (const entry of entries) {
          if (entry.name.startsWith('product-data/') && entry.name.endsWith('.json')) {
            const product = JSON.parse(entry.text);
            if (product?.slug) {
              saveToLocalStore(product);
              restored += 1;
            }
          } else if (entry.name.startsWith('content/') && entry.name.endsWith('.md')) {
            const fileName = entry.name.split('/').pop();
            await saveContent(fileName, entry.text, { exportFile: false });
            restored += 1;
          } else if (entry.name.endsWith('shop-settings.json')) {
            await saveSettings(JSON.parse(entry.text), { exportFile: false });
            restored += 1;
          } else if (entry.name.endsWith('shop-backup.json')) {
            // Older backups: { shopInfo, deliveryPinCodes }
            const meta = JSON.parse(entry.text);
            const current = getCachedSettings();
            await saveSettings(
              {
                ...current,
                shop: { ...current.shop, ...(meta.shopInfo || {}) },
                delivery: { ...current.delivery, pinCodes: meta.deliveryPinCodes || current.delivery.pinCodes },
              },
              { exportFile: false }
            );
            restored += 1;
          }
        }
        showToast(`Restored ${restored} item(s) from backup ZIP!`, 'success');
      } else {
        const text = await file.text();
        const data = JSON.parse(text);
        if (Array.isArray(data.products)) {
          data.products.forEach((p) => p?.slug && saveToLocalStore(p));
        } else if (data.slug && data.name) {
          saveToLocalStore(data);
        }
        if (data.shop && typeof data.shop === 'object') {
          await saveSettings(data, { exportFile: false });
        } else if (Array.isArray(data.deliveryPinCodes)) {
          await savePins(data.deliveryPinCodes, { exportFile: false });
        }
        showToast('Backup file restored!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Invalid backup file.', 'error');
    } finally {
      e.target.value = '';
    }
  });
}
