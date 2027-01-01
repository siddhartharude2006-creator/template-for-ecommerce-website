import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { openModal } from '../../../components/admin/modal/modal.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { watchFields } from '../../formErrors.js';
import { required } from '../../fieldChecks.js';
import { changePassword } from '../auth.js';
import { loadAll, save as saveProduct, saveToLocalStore, syncFromBackend } from '../products.js';
import { getCachedSettings, loadSettings, saveSettings, hasUnpublishedDraft, discardDraft, SETTINGS_FILE_PATH } from '../settingsStore.js';
import { parsePinCodes, normalizeSettings } from '../../shopSettings.js';
import { apiClient, getAuthToken, isBackendConfigured } from '../../apiClient.js';
import { escapeHtml } from '../../utils.js';
import { listFiles as listContentFiles, load as loadContent, save as saveContent } from '../content.js';
import { initSignInSecurity } from './signInSecurity.js';
import { triggerDownload } from '../storage.js';
import { backupFileName, createBackupZip, fetchLiveData, mergeSettings, planRestore, readBackup, runRestore } from '../backup.js';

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

  const pwErrors =
    pwForm &&
    watchFields(
      pwForm,
      {
        currentPassword: required('Enter your current password.'),
        newPassword: (v) => (String(v).length < 6 ? 'The new password needs at least 6 characters.' : null),
        confirmPassword: (v) => (v !== pwForm.elements.newPassword.value ? 'This does not match the new password.' : null),
      },
      { errorClass: 'c-admin-field__error' }
    );

  pwForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (pwFeedback) pwFeedback.hidden = true;
    const fd = new FormData(pwForm);
    const currentPassword = String(fd.get('currentPassword') || '');
    const newPassword = String(fd.get('newPassword') || '');

    if (!pwErrors.check()) return;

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

  /* ---------- Backup & restore ---------- */
  const exportBtn = document.getElementById('export-all-zip-btn');
  const importBtn = document.getElementById('import-backup-btn');
  const importInput = document.getElementById('import-backup-input');
  const backupStatus = document.getElementById('backup-status');
  const liveNotes = document.getElementById('backup-live-notes');
  if (liveNotes) liveNotes.hidden = !liveMode;

  /** Result in the page, where it stays. problems: [{ name, reason }]. */
  const showBackupStatus = (message, { isError = false, problems = [], signIn = false } = {}) => {
    const p = document.createElement('p');
    p.className = `m-0 ${isError ? 'text-error' : ''}`;
    p.textContent = message;
    backupStatus.replaceChildren(p);
    if (problems.length) {
      const list = document.createElement('ul');
      list.className = 'list-disc pl-5 mt-2';
      for (const { name, reason } of problems) {
        const li = document.createElement('li');
        li.textContent = `${name}: ${reason}`;
        list.append(li);
      }
      backupStatus.append(list);
    }
    if (signIn) {
      const link = document.createElement('a');
      link.href = '/admin/index.html';
      link.textContent = 'Sign in again';
      backupStatus.append(link);
    }
  };

  const setBackupBusy = (busy) => {
    exportBtn.disabled = busy;
    importBtn.disabled = busy;
  };

  const showBackupError = (message, err) => {
    showBackupStatus(message, { isError: true, signIn: err?.status === 401 });
    showToast(message, 'error');
  };

  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const draftTexts = () => listContentFiles().map((name) => ({ name, text: loadContent(name) }));

  exportBtn?.addEventListener('click', async () => {
    setBackupBusy(true);
    try {
      let data;
      if (liveMode) {
        showBackupStatus('Getting your products and orders…');
        data = await fetchLiveData(apiClient, getCachedSettings(), (n) => showBackupStatus(`Getting your orders… ${n} so far`));
      } else {
        data = { products: loadAll(), settings: getCachedSettings() };
      }
      triggerDownload(backupFileName(), createBackupZip({ ...data, content: draftTexts() }), 'application/zip');
      const what = [count(data.products.length, 'product'), ...(data.orders ? [count(data.orders.length, 'order')] : []), 'your shop details'];
      showBackupStatus(
        `Backup downloaded, with ${what.join(', ')}.${data.orders ? ' It holds customer details: keep it somewhere private.' : ''}`
      );
      showToast('Backup ZIP downloaded!', 'success');
    } catch (err) {
      showBackupError(`No backup was made. ${err.message || 'Please try again.'}`, err);
    } finally {
      setBackupBusy(false);
    }
  });

  const restoreDrafts = async (content) => {
    const known = content.filter(({ name }) => listContentFiles().includes(name));
    for (const { name, text } of known) await saveContent(name, text, { exportFile: false });
    return known.length;
  };

  const showRestoredSettings = () => {
    fillShopForm(shopForm, getCachedSettings());
    showFieldErrors(shopForm, {});
    refreshModeNote();
  };

  /** No live database: everything goes into this browser, as before. */
  async function restoreInBrowser(backup) {
    const settings = backup.settings && mergeSettings(getCachedSettings(), backup.settings);
    if (settings) await saveSettings(settings, { exportFile: false }); // first: it may be refused
    backup.products.forEach((product) => saveToLocalStore(product));
    const texts = await restoreDrafts(backup.content);
    if (settings) showRestoredSettings();
    const message = `Restored ${count(backup.products.length + texts + (settings ? 1 : 0), 'item')} from the backup, in this browser.`;
    showBackupStatus(message);
    showToast(message, 'success');
  }

  const productNames = (products) =>
    `<details><summary>Show names</summary><ul class="list-disc pl-5">${products.map((p) => `<li>${escapeHtml(p.name)}</li>`).join('')}</ul></details>`;

  function restorePlanHtml(backup, plan) {
    const parts = [];
    if (plan.overwrite.length) {
      parts.push(`<strong>${count(plan.overwrite.length, 'product')} will be overwritten.</strong> Prices, photos and descriptions go back to what they were in the backup. Stock numbers stay as they are today, so no sale is undone.${productNames(plan.overwrite)}`);
    }
    if (plan.create.length) {
      parts.push(`<strong>${count(plan.create.length, 'product')} will be added</strong>, because your shop does not have ${plan.create.length === 1 ? 'it' : 'them'} now. The stock number comes from the backup, so check it afterwards.${productNames(plan.create)}`);
    }
    parts.push(
      plan.settings
        ? '<strong>Your shop details will be replaced:</strong> name, address, contact details, opening hours, delivery and social links.'
        : 'Your shop details will not change.'
    );
    if (backup.content.length) parts.push('The Website Text drafts in this browser will be replaced. They are not shown on your website.');
    if (plan.skipped.length) {
      parts.push(`<strong>${count(plan.skipped.length, 'item')} cannot be restored</strong> and will be left out:<ul class="list-disc pl-5">${plan.skipped.map(({ name, reason }) => `<li>${escapeHtml(name)}: ${escapeHtml(reason)}</li>`).join('')}</ul>`);
    }
    parts.push(`Nothing is deleted. Orders are never restored${backup.orderCount ? ` (the file has ${count(backup.orderCount, 'order')})` : ''}; your orders stay as they are.`);
    return `<p class="m-0">This changes your live website straight away. There is no undo button. If you are not sure, cancel and download a new backup first.</p>
      <ul class="list-disc pl-5">${parts.map((part) => `<li class="mt-2">${part}</li>`).join('')}</ul>`;
  }

  async function restoreToLiveShop(backup, plan) {
    setBackupBusy(true);
    try {
      const { done, settingsDone, failed } = await runRestore(plan, {
        saveProduct: (product) => saveProduct(product, { exportFile: false }),
        saveSettings: (settings) => saveSettings(settings, { exportFile: false }),
        onProgress: (n, total) => showBackupStatus(`Restoring ${n} of ${total}… Please keep this page open.`),
      });
      const texts = await restoreDrafts(backup.content);
      if (settingsDone) showRestoredSettings();
      const restored = [count(done, 'product'), ...(settingsDone ? ['your shop details'] : []), ...(texts ? ['your Website Text drafts'] : [])].join(', ');
      const problems = [...failed, ...plan.skipped];
      if (!problems.length) {
        showBackupStatus(`Restored: ${restored}. Your website shows it within a minute or so.`);
        showToast('Backup restored!', 'success');
      } else {
        showBackupStatus(
          `Restored: ${restored}. ${count(problems.length, 'item')} could not be restored, see below.${failed.length ? ' You can restore the same file again; nothing will be added twice.' : ''}`,
          { isError: true, problems, signIn: !getAuthToken() }
        );
        showToast(`${count(problems.length, 'item')} could not be restored. See the list on this page.`, 'error');
      }
    } catch (err) {
      showBackupError(`The restore stopped early. ${err.message || ''} You can restore the same file again; nothing will be added twice.`, err);
    } finally {
      setBackupBusy(false);
    }
  }

  async function confirmLiveRestore(fileName, backup) {
    await syncFromBackend(); // today's products, also for saveProduct() below
    const settings = (await apiClient.getSettings()) || getCachedSettings();
    const plan = planRestore(backup, { products: loadAll(), settings });
    if (!plan.create.length && !plan.overwrite.length && !plan.settings && !backup.content.length) {
      showBackupStatus(plan.skipped.length ? 'Nothing in this file can be restored. Nothing was changed.' : 'Your shop already matches this file. Nothing was changed.', {
        isError: plan.skipped.length > 0,
        problems: plan.skipped,
      });
      return;
    }
    showBackupStatus('Nothing has been changed yet.');
    openModal({
      title: `Restore ${fileName}?`,
      bodyHtml: restorePlanHtml(backup, plan),
      footerHtml: `
        <button type="button" class="c-admin-btn c-admin-btn--outline" data-modal-close>Cancel</button>
        <button type="button" class="c-admin-btn c-admin-btn--danger" data-restore-ok>Restore Now</button>`,
      onMount: (dialog, close) => {
        dialog.querySelector('[data-restore-ok]').addEventListener('click', () => {
          close();
          restoreToLiveShop(backup, plan);
        });
      },
    });
  }

  importBtn?.addEventListener('click', () => importInput.click());

  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    setBackupBusy(true);
    showBackupStatus('Checking the backup file…');
    try {
      const backup = await readBackup(file.name, await file.arrayBuffer());
      if (liveMode) await confirmLiveRestore(file.name, backup);
      else await restoreInBrowser(backup);
    } catch (err) {
      showBackupError(`The backup was not restored. ${err.message || 'The file could not be read.'}`, err);
    } finally {
      importInput.value = '';
      setBackupBusy(false);
    }
  });
}
