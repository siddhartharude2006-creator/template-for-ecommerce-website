import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { openProductFormModal } from '../../../components/admin/product-form/product-form.js';
import { loadAll, syncFromBackend } from '../products.js';
import { escapeHtml } from '../../utils.js';
import { isBackendConfigured } from '../../apiClient.js';
import { initSiteHealth } from './siteHealth.js';
import { notificationsOn, switchNotifications, timeAgo } from '../orderAlerts.js';
import { showToast } from '../../../components/admin/toast/toast.js';

/** "3 orders to do. The newest arrived 5 minutes ago." */
function initOrdersPanel() {
  const textEl = document.getElementById('dash-orders-text');
  const button = document.getElementById('dash-notify-btn');
  const noteEl = document.getElementById('dash-notify-note');
  document.getElementById('dash-orders').hidden = false;
  window.addEventListener('admin:orders', ({ detail: { open, newest, isNew } }) => {
    const text = open
      ? `${isNew ? 'New order! ' : ''}${open} order${open === 1 ? '' : 's'} to do. The newest arrived ${timeAgo(newest.createdAt)}.`
      : 'No orders waiting.';
    if (textEl.textContent !== text) textEl.textContent = text;
  });
  window.addEventListener('admin:orders-failed', ({ detail }) => {
    textEl.textContent =
      detail.status === 401 ? 'Your login has ended, so new orders are not checked. Log out and sign in again.' : 'Could not check for orders just now. Trying again every minute.';
  });
  const label = () => (button.textContent = notificationsOn() ? 'Turn Off Computer Notifications' : 'Turn On Computer Notifications');
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      noteEl.textContent = await switchNotifications(!notificationsOn());
    } catch (err) {
      noteEl.textContent = err.message;
    } finally {
      button.disabled = false;
      label();
      button.focus();
    }
  });
  label();
}

if (initAdminShell('dashboard')) {
  if (isBackendConfigured()) initOrdersPanel();
  const renderStats = () => {
    const all = loadAll();
    const laptops = all.filter((p) => p.category === 'laptop');
    const accessories = all.filter((p) => p.category === 'accessory');
    const services = all.filter((p) => p.category === 'service');

    document.getElementById('stat-laptops').textContent = String(laptops.length);
    document.getElementById('stat-accessories').textContent = String(accessories.length);
    document.getElementById('stat-services').textContent = String(services.length);

    const lowStock = all.filter((p) => p.category !== 'service' && Number(p.stock) <= 2);
    const lowStockList = document.getElementById('low-stock-list');
    if (lowStock.length === 0) {
      lowStockList.innerHTML = '<p class="text-sm text-success m-0">All products have healthy stock levels.</p>';
    } else {
      lowStockList.innerHTML = `
        <ul class="space-y-2 m-0">
          ${lowStock
            .map(
              (p) => `
            <li class="flex items-center justify-between p-2 border border-gray-200 rounded-lg">
              <span class="font-medium text-sm">${escapeHtml(p.name)}</span>
              <span class="c-admin-badge ${Number(p.stock) === 0 ? 'c-admin-badge--danger' : 'c-admin-badge--warn'}">
                ${Number(p.stock) === 0 ? 'Out of stock' : `${Number(p.stock)} left`}
              </span>
            </li>`
            )
            .join('')}
        </ul>`;
    }
  };

  document.getElementById('dash-add-product')?.addEventListener('click', () => {
    openProductFormModal(null, renderStats);
  });

  renderStats();
  if (isBackendConfigured()) initSiteHealth();

  // Backend mode: refresh from the live database, then redraw.
  syncFromBackend()
    .then((refreshed) => refreshed && renderStats())
    .catch((err) => showToast(`Could not load live products: ${err.message}`, 'error'));
}
