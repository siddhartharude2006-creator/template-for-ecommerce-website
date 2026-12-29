import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { loadAll, updateStock, syncFromBackend } from '../products.js';
import { escapeHtml } from '../../utils.js';

if (initAdminShell('quick-stock')) {
  const searchInput = document.getElementById('stock-search');
  const tbody = document.getElementById('stock-table-body');
  const saveAllBtn = document.getElementById('save-all-stock-btn');
  const pendingChanges = new Map(); // slug → { qty, seen }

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
        const currentQty = pendingChanges.get(p.slug)?.qty ?? Number(p.stock ?? 0);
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

  const typedQty = (input) => Math.max(0, Math.floor(Number(input.value) || 0));
  const remember = (input) => {
    const slug = input.dataset.stockInput;
    // The number that was on screen when the owner started typing.
    const seen = pendingChanges.get(slug)?.seen ?? Number(loadAll().find((p) => p.slug === slug)?.stock ?? 0);
    pendingChanges.set(slug, { qty: typedQty(input), seen });
  };

  /** Saves what was typed. Returns { saved, notes }; notes name items whose stock changed meanwhile. */
  const savePending = async (slugs) => {
    let saved = 0;
    const notes = [];
    for (const slug of slugs) {
      const change = pendingChanges.get(slug);
      const { qty, seen } = change;
      try {
        await updateStock(slug, qty, { exportFile: true, seen });
        saved += 1;
        const newer = pendingChanges.get(slug);
        if (newer !== change) {
          newer.seen = qty; // typed while this save was running: still to be saved
          continue;
        }
      } catch (err) {
        if (err.code !== 'stock_changed') throw err;
        const name = loadAll().find((p) => p.slug === slug)?.name || slug;
        notes.push(`${name}: stock changed to ${err.stock} while you were editing, so your number was not saved. Check it and save again.`);
      }
      pendingChanges.delete(slug);
    }
    return { saved, notes };
  };

  tbody?.addEventListener('input', (e) => {
    const input = e.target.closest('[data-stock-input]');
    if (!input) return;
    remember(input);
    const cell = tbody.querySelector(`[data-status-cell="${input.dataset.stockInput}"]`);
    if (cell) cell.innerHTML = statusBadge(typedQty(input));
  });

  const save = async (slugs, successText) => {
    saveAllBtn.disabled = true;
    try {
      const { saved, notes } = await savePending(slugs);
      if (saved) showToast(successText(saved), 'success');
      notes.forEach((note) => showToast(note, 'warning', 10000));
      if (notes.length || slugs.length > 1) renderTable();
    } catch (err) {
      showToast(err.message || 'Could not save stock changes.', 'error');
    } finally {
      saveAllBtn.disabled = false;
    }
  };

  tbody?.addEventListener('keydown', (e) => {
    const input = e.target.closest('[data-stock-input]');
    if (!input || e.key !== 'Enter') return;
    e.preventDefault();
    if (saveAllBtn.disabled) return; // a save is running
    remember(input);
    save([input.dataset.stockInput], () => 'Stock updated!');
  });

  saveAllBtn?.addEventListener('click', () => {
    if (pendingChanges.size === 0) {
      showToast('No stock numbers were changed.', 'info');
      return;
    }
    save([...pendingChanges.keys()], (count) => `Saved stock for ${count} item(s)!`);
  });

  searchInput?.addEventListener('input', renderTable);
  renderTable();

  // Backend mode: refresh from the live database, then redraw.
  syncFromBackend()
    .then((refreshed) => refreshed && renderTable())
    .catch((err) => showToast(`Could not load live products: ${err.message}`, 'error'));
}
