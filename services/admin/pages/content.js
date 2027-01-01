import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { isBackendConfigured } from '../../apiClient.js';
import { load, save, renderMarkdownPreview } from '../content.js';

if (initAdminShell('content')) {
  const textarea = document.getElementById('content-textarea');
  const preview = document.getElementById('content-preview');
  const tabs = document.querySelectorAll('[data-content-file]');
  const saveBtn = document.getElementById('content-save-btn');

  document.getElementById('content-save-note').textContent = isBackendConfigured()
    ? 'Save Draft keeps the text in this browser only and downloads a copy as a file. It is not stored in your online shop, so you will not see it on another computer or phone.'
    : 'Save Draft keeps the text in this browser and writes a file: into your shop folder if you connected it, otherwise as a download. Putting your website online again does not publish it either.';

  let activeFile = 'hero-headlines.md';

  const syncPreview = () => {
    preview.innerHTML = renderMarkdownPreview(textarea.value);
  };

  const openTab = (filename) => {
    activeFile = filename;
    tabs.forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.contentFile === filename);
    });
    textarea.value = load(filename);
    syncPreview();
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => openTab(tab.dataset.contentFile));
  });

  textarea?.addEventListener('input', syncPreview);

  saveBtn?.addEventListener('click', async () => {
    saveBtn.disabled = true;
    try {
      const { saveResult } = await save(activeFile, textarea.value, { exportFile: true });
      const msg =
        saveResult.method === 'folder'
          ? 'Draft saved to your shop folder. Your website has not changed.'
          : 'Draft saved in this browser, and a copy downloaded. Your website has not changed.';
      showToast(msg, 'success');
    } catch (err) {
      showToast(err.message || 'Could not save text.', 'error');
    } finally {
      saveBtn.disabled = false;
    }
  });

  openTab(activeFile);
}
