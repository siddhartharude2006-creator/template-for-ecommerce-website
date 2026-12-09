import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { load, save, renderMarkdownPreview } from '../content.js';

if (initAdminShell('content')) {
  const textarea = document.getElementById('content-textarea');
  const preview = document.getElementById('content-preview');
  const tabs = document.querySelectorAll('[data-content-file]');
  const saveBtn = document.getElementById('content-save-btn');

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
          ? 'Saved straight to your shop folder!'
          : 'Saved & downloaded updated text file!';
      showToast(msg, 'success');
    } catch (err) {
      showToast(err.message || 'Could not save text.', 'error');
    } finally {
      saveBtn.disabled = false;
    }
  });

  openTab(activeFile);
}
