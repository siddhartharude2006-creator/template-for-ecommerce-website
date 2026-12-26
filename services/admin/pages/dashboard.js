import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { openProductFormModal } from '../../../components/admin/product-form/product-form.js';
import { loadAll, syncFromBackend } from '../products.js';
import { escapeHtml } from '../../utils.js';
import { isBackendConfigured } from '../../apiClient.js';
import { initSiteHealth } from './siteHealth.js';
import { showToast } from '../../../components/admin/toast/toast.js';

if (initAdminShell('dashboard')) {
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
