import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { loadAll, updateStock, syncFromBackend } from '../products.js';
import { escapeHtml } from '../../utils.js';

if (initAdminShell('quick-stock')) {
  const searchInput = document.getElementById('stock-search');
  const tbody = document.getElementById('stock-table-body');
  const saveAllBtn = document.getElementById('save-all-stock-btn');
  const pendingChanges = new Map();

  const statusBadge = (qty) => {
    const n = Number(qty || 0);
    if (n === 0) return '<span class="c-admin-badge c-admin-badge--danger">Out of Stock</span>';
    if (n <= 2) return '<span class="c-admin-badge c-admin-badge--warn">Low Stock</span>';
    return '<span class="c-admin-badge c-admin-badge--ok">In Stock</span>';
  };

  const renderTable = () => {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const items = loadAll().filter((p) => {
      if (p.category === 'service') return false;
      if (query && !`${p.name} ${p.brand || ''}`.toLowerCase().includes(query)) return false;
      return true;
    });

    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-gray-500 py-6">No matching items.</td></tr>';
      return;
    }

    tbody.innerHTML = items
      .map((p) => {
        const currentQty = pendingChanges.has(p.slug) ? pendingChanges.get(p.slug) : Number(p.stock ?? 0);
        return `
          <tr>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td style="text-transform:capitalize;">${escapeHtml(p.category)}</td>
            <td>${escapeHtml(p.conditionGrade || p.condition || '—')}</td>
            <td>₹${Number(p.price || 0).toLocaleString('en-IN')}</td>
            <td>
              <input
                type="number"
                min="0"
                class="c-admin-field__input"
                style="width: 96px; min-height: 40px;"
                value="${currentQty}"
                data-stock-input="${escapeHtml(p.slug)}"
                aria-label="Stock for ${escapeHtml(p.name)}"
              >
            </td>
            <td data-status-cell="${escapeHtml(p.slug)}">${statusBadge(currentQty)}</td>
          </tr>`;
      })
      .join('');
  };

  tbody?.addEventListener('input', (e) => {
    const input = e.target.closest('[data-stock-input]');
    if (!input) return;
    const slug = input.dataset.stockInput;
    const qty = Math.max(0, Math.floor(Number(input.value) || 0));
    pendingChanges.set(slug, qty);
    const cell = tbody.querySelector(`[data-status-cell="${slug}"]`);
    if (cell) cell.innerHTML = statusBadge(qty);
  });

  tbody?.addEventListener('keydown', async (e) => {
    const input = e.target.closest('[data-stock-input]');
    if (!input || e.key !== 'Enter') return;
    e.preventDefault();
    const slug = input.dataset.stockInput;
    const qty = Math.max(0, Math.floor(Number(input.value) || 0));
    await updateStock(slug, qty, { exportFile: true });
    pendingChanges.delete(slug);
    showToast('Stock updated!', 'success');
  });

  saveAllBtn?.addEventListener('click', async () => {
    if (pendingChanges.size === 0) {
      showToast('No stock numbers were changed.', 'info');
      return;
    }

    saveAllBtn.disabled = true;
    try {
      let count = 0;
      for (const [slug, qty] of pendingChanges.entries()) {
        await updateStock(slug, qty, { exportFile: true });
        count += 1;
      }
      pendingChanges.clear();
      showToast(`Saved stock for ${count} item(s)!`, 'success');
      renderTable();
    } catch (err) {
      showToast(err.message || 'Could not save stock changes.', 'error');
    } finally {
      saveAllBtn.disabled = false;
    }
  });

  searchInput?.addEventListener('input', renderTable);
  renderTable();

  // Backend mode: refresh from the live database, then redraw.
  syncFromBackend()
    .then((refreshed) => refreshed && renderTable())
    .catch((err) => showToast(`Could not load live products: ${err.message}`, 'error'));
}
