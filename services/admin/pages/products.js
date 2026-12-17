import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { openConfirmDialog } from '../../../components/admin/modal/modal.js';
import { openProductFormModal } from '../../../components/admin/product-form/product-form.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { loadAll, getBySlug, deleteProduct, syncFromBackend } from '../products.js';
import { escapeHtml } from '../../utils.js';

if (initAdminShell('products')) {
  const searchInput = document.getElementById('product-search');
  const typeSelect = document.getElementById('product-type-filter');
  const tbody = document.getElementById('products-table-body');

  const renderTable = () => {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const type = typeSelect?.value || 'all';

    const items = loadAll().filter((p) => {
      if (type !== 'all' && p.category !== type) return false;
      if (query) {
        const match = `${p.name} ${p.brand || ''} ${p.model || ''}`.toLowerCase();
        if (!match.includes(query)) return false;
      }
      return true;
    });

    if (!items.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-gray-500 py-6">No matching products found.</td>
        </tr>`;
      return;
    }

    tbody.innerHTML = items
      .map((p) => {
        const isService = p.category === 'service';
        const priceLabel = isService
          ? Number(p.price) > 0
            ? `From ₹${Number(p.price).toLocaleString('en-IN')}`
            : 'Free Estimate'
          : `₹${Number(p.price || 0).toLocaleString('en-IN')}`;
        const stockLabel = isService ? '—' : String(p.stock ?? 0);
        const condLabel = p.conditionGrade || p.condition || '—';

        return `
          <tr>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td style="text-transform:capitalize;">${escapeHtml(p.category)}</td>
            <td>${escapeHtml(priceLabel)}</td>
            <td>${escapeHtml(stockLabel)}</td>
            <td>${escapeHtml(condLabel)}</td>
            <td>
              <div class="flex gap-2">
                <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-edit="${escapeHtml(p.slug)}">Edit</button>
                <button type="button" class="c-admin-btn c-admin-btn--danger c-admin-btn--sm" data-delete="${escapeHtml(p.slug)}">Delete</button>
              </div>
            </td>
          </tr>`;
      })
      .join('');
  };

  tbody?.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      const product = getBySlug(editBtn.dataset.edit);
      if (product) openProductFormModal(product, renderTable);
      return;
    }

    const delBtn = e.target.closest('[data-delete]');
    if (delBtn) {
      const product = getBySlug(delBtn.dataset.delete);
      if (!product) return;
      openConfirmDialog({
        title: 'Remove Product?',
        message: `Are you sure you want to remove "${product.name}" from your shop?`,
        confirmLabel: 'Yes, Remove',
        onConfirm: async () => {
          try {
            await deleteProduct(product.slug);
            showToast(`Removed "${product.name}".`, 'info');
            renderTable();
          } catch (err) {
            showToast(err.message || 'Could not remove product.', 'error');
          }
        },
      });
    }
  });

  document.getElementById('btn-add-product')?.addEventListener('click', () => {
    openProductFormModal(null, renderTable);
  });

  searchInput?.addEventListener('input', renderTable);
  typeSelect?.addEventListener('change', renderTable);

  renderTable();

  // Backend mode: refresh from the live database, then redraw.
  syncFromBackend()
    .then((refreshed) => refreshed && renderTable())
    .catch((err) => showToast(`Could not load live products: ${err.message}`, 'error'));
}
