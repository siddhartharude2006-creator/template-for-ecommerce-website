import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { adminConfig } from '../../admin-config.js';
import { changePassword } from '../auth.js';
import { loadAll, saveToLocalStore } from '../products.js';
import { load as loadPins, save as savePins } from '../pinCodes.js';
import { listFiles as listContentFiles, load as loadContent, save as saveContent } from '../content.js';
import { createZipBlob, parseZipArrayBuffer, triggerDownload } from '../storage.js';

const SHOP_INFO_KEY = 'admin_shop_info';

function getShopInfo() {
  try {
    const stored = JSON.parse(localStorage.getItem(SHOP_INFO_KEY) || 'null');
    if (stored) return { ...adminConfig.shopInfo, ...stored };
  } catch {
    // ignore
  }
  return { ...adminConfig.shopInfo };
}

if (initAdminShell('settings')) {
  const shopForm = document.getElementById('shop-info-form');
  const pwForm = document.getElementById('password-change-form');

  const info = getShopInfo();
  if (shopForm) {
    shopForm.elements.name.value = info.name || '';
    shopForm.elements.phone.value = info.phone || '';
    shopForm.elements.whatsapp.value = info.whatsapp || '';
    shopForm.elements.city.value = info.city || '';
    shopForm.elements.address.value = info.address || '';
    shopForm.elements.mapsLink.value = info.mapsLink || '';

    shopForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(shopForm);
      const next = {
        name: String(fd.get('name') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        whatsapp: String(fd.get('whatsapp') || '').trim(),
        city: String(fd.get('city') || '').trim(),
        address: String(fd.get('address') || '').trim(),
        mapsLink: String(fd.get('mapsLink') || '').trim(),
      };
      localStorage.setItem(SHOP_INFO_KEY, JSON.stringify(next));
      showToast('Shop details saved!', 'success');
    });
  }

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
      name: 'config/shop-backup.json',
      content: JSON.stringify(
        {
          shopInfo: getShopInfo(),
          deliveryPinCodes: loadPins(),
          exportedAt: new Date().toISOString(),
        },
        null,
        2
      ),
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
          } else if (entry.name.endsWith('shop-backup.json')) {
            const meta = JSON.parse(entry.text);
            if (meta.shopInfo) localStorage.setItem(SHOP_INFO_KEY, JSON.stringify(meta.shopInfo));
            if (Array.isArray(meta.deliveryPinCodes)) {
              await savePins(meta.deliveryPinCodes, { exportFile: false });
            }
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
        if (Array.isArray(data.deliveryPinCodes)) {
          await savePins(data.deliveryPinCodes, { exportFile: false });
        }
        if (data.shopInfo) {
          localStorage.setItem(SHOP_INFO_KEY, JSON.stringify(data.shopInfo));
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
