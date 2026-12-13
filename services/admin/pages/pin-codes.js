import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { load, save, addPin, removePin, parseBulk } from '../pinCodes.js';
import { triggerDownload } from '../storage.js';
import { escapeHtml } from '../../utils.js';
import { loadSettings, exportSettingsFile, hasUnpublishedDraft } from '../settingsStore.js';
import { isBackendConfigured } from '../../apiClient.js';

if (initAdminShell('pin-codes')) {
  const listEl = document.getElementById('pin-list');
  const countEl = document.getElementById('pin-count');
  const singleInput = document.getElementById('single-pin-input');
  const bulkInput = document.getElementById('bulk-pin-input');

  const downloadBtn = document.getElementById('pin-download-btn');
  const liveMode = isBackendConfigured();
  if (downloadBtn && !liveMode) downloadBtn.textContent = 'Publish to Website File';

  const publishNote = () =>
    liveMode
      ? 'Changes are live for customers as soon as you make them.'
      : hasUnpublishedDraft()
        ? 'You have unpublished changes. Click "Publish to Website File", then redeploy the site.'
        : 'Saved. Changes reach customers after you publish and redeploy.';

  const render = () => {
    const pins = load();
    const note = document.getElementById('pin-publish-note');
    if (note) note.textContent = publishNote();
    if (countEl) countEl.textContent = String(pins.length);

    if (!pins.length) {
      listEl.innerHTML = '<p class="text-sm text-gray-500 m-0">No delivery PIN codes added yet. Only store pickup is shown.</p>';
      return;
    }

    listEl.innerHTML = pins
      .map(
        (pin) => `
        <span class="c-admin-pin-chip">
          <span>${escapeHtml(pin)}</span>
          <button type="button" class="c-admin-pin-chip__remove" data-remove-pin="${escapeHtml(pin)}" aria-label="Remove PIN code ${escapeHtml(pin)}">×</button>
        </span>`
      )
      .join('');
  };

  document.getElementById('pin-add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await addPin(singleInput.value, { exportFile: false });
      singleInput.value = '';
      render();
      showToast('PIN code added!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
      singleInput.focus();
    }
  });

  document.getElementById('pin-bulk-add-btn')?.addEventListener('click', async () => {
    const { valid, invalid } = parseBulk(bulkInput.value);
    if (!valid.length) {
      showToast('Please enter valid 6-digit PIN codes (e.g., 400001).', 'error');
      return;
    }
    const merged = Array.from(new Set([...load(), ...valid]));
    try {
      await save(merged, { exportFile: false });
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }
    bulkInput.value = '';
    render();
    if (invalid.length) {
      showToast(`Added ${valid.length} PIN(s). Skipped invalid: ${invalid.join(', ')}`, 'warning');
    } else {
      showToast(`Added ${valid.length} PIN code(s)!`, 'success');
    }
  });

  listEl?.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-remove-pin]');
    if (!btn) return;
    try {
      await removePin(btn.dataset.removePin, { exportFile: false });
    } catch (err) {
      showToast(err.message, 'error');
      return;
    }
    render();
    showToast(`Removed ${btn.dataset.removePin}.`, 'info');
  });

  downloadBtn?.addEventListener('click', async () => {
    if (liveMode) {
      const pins = load();
      triggerDownload('delivery-pin-codes.json', JSON.stringify({ deliveryPinCodes: pins }, null, 2), 'application/json');
      showToast('Downloaded delivery PIN codes list.', 'success');
      return;
    }
    const result = await exportSettingsFile();
    showToast(
      result.method === 'folder'
        ? 'Saved to content/shop-settings.json in your shop folder. Redeploy to publish.'
        : 'Downloaded shop-settings.json — put it in the content/ folder and redeploy.',
      'success'
    );
  });

  loadSettings().then(render);
  render();
}
