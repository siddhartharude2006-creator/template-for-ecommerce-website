/**
 * Admin → Orders: order history from the live database, with a button to mark
 * each order done (and back to "to do" if it was clicked by mistake).
 * Needs the live API (VITE_API_BASE_URL); without it orders only exist in
 * each customer's own browser, so there is nothing to list here.
 */
import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { apiClient, isBackendConfigured } from '../../apiClient.js';
import { escapeHtml, formatCurrency } from '../../utils.js';

const PAYMENT_LABELS = {
  'contact-owner': 'Pay at shop / on delivery',
  cod: 'Cash on delivery',
  pickup: 'Pay at pickup',
};

const when = (iso) =>
  iso
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
    : '';

function orderCard(order) {
  const done = order.fulfilment === 'done';
  const items = (order.items || [])
    .map((i) => `<li>${escapeHtml(i.name)} × ${Number(i.qty)} — ${formatCurrency(Number(i.price) * Number(i.qty))}</li>`)
    .join('');
  const a = order.address;
  const where =
    order.deliveryMethod === 'delivery' && a
      ? `Delivery to ${escapeHtml(a.street)}, ${escapeHtml(a.city)} ${escapeHtml(a.pinCode)}`
      : 'Store pickup';
  const phone = escapeHtml(order.customer?.phone || '');
  return `
    <article class="c-admin-order ${done ? 'c-admin-order--done' : ''}" data-order="${escapeHtml(order.id)}">
      <div class="c-admin-order__head">
        <div>
          <h2 class="c-admin-order__id">${escapeHtml(order.id)}
            <span class="c-admin-badge ${done ? 'c-admin-badge--ok' : 'c-admin-badge--warn'}">${done ? 'Done' : 'To do'}</span>
            ${order.highValueConfirmation ? '<span class="c-admin-badge c-admin-badge--danger">Confirm by phone</span>' : ''}
          </h2>
          <p class="c-admin-order__meta">Placed ${escapeHtml(when(order.createdAt))}${done && order.completedAt ? ` · Done ${escapeHtml(when(order.completedAt))}` : ''}</p>
        </div>
        <button type="button" class="c-admin-btn ${done ? 'c-admin-btn--outline' : 'c-admin-btn--primary'} c-admin-btn--sm"
          data-set="${done ? 'open' : 'done'}" data-id="${escapeHtml(order.id)}">${done ? 'Reopen' : 'Mark as Done'}</button>
      </div>
      <div class="c-admin-order__grid">
        <div>
          <p class="c-admin-order__label">Customer</p>
          <p class="m-0">${escapeHtml(order.customer?.name)}</p>
          <p class="m-0"><a href="tel:${phone}">${phone}</a></p>
          <p class="m-0"><a href="mailto:${escapeHtml(order.customer?.email)}">${escapeHtml(order.customer?.email)}</a></p>
          <p class="c-admin-order__label" style="margin-top: var(--space-3);">Fulfilment</p>
          <p class="m-0">${where}</p>
          <p class="m-0">${escapeHtml(PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod)} · ${escapeHtml(order.status)}</p>
        </div>
        <div>
          <p class="c-admin-order__label">Items</p>
          <ul class="c-admin-order__items">${items}</ul>
          <p class="c-admin-order__total">
            ${order.deliveryCharge ? `Delivery ${formatCurrency(order.deliveryCharge)} · ` : ''}Total ${formatCurrency(order.total)}
          </p>
        </div>
      </div>
    </article>`;
}

if (initAdminShell('orders')) {
  const listEl = document.getElementById('orders-list');
  const noteEl = document.getElementById('orders-note');
  let orders = [];
  let filter = 'open';

  const render = () => {
    const counts = {
      open: orders.filter((o) => o.fulfilment !== 'done').length,
      done: orders.filter((o) => o.fulfilment === 'done').length,
      all: orders.length,
    };
    for (const key of Object.keys(counts)) document.getElementById(`count-${key}`).textContent = `(${counts[key]})`;
    const shown = orders.filter((o) => filter === 'all' || (filter === 'done') === (o.fulfilment === 'done'));
    listEl.innerHTML = shown.length
      ? shown.map(orderCard).join('')
      : `<div class="c-admin-panel"><p class="m-0 text-gray-500">${
          filter === 'open' ? 'No orders waiting. New orders appear here.' : 'Nothing here yet.'
        }</p></div>`;
  };

  const load = async () => {
    noteEl.textContent = 'Loading orders…';
    try {
      orders = (await apiClient.listOrders()) || [];
      noteEl.textContent = orders.length >= 500 ? 'Showing the 500 most recent orders.' : '';
      render();
    } catch (err) {
      noteEl.textContent = '';
      listEl.innerHTML = '';
      showToast(err.message || 'Could not load orders.', 'error');
      if (err.status === 401) setTimeout(() => (window.location.href = '/admin/index.html'), 1500);
    }
  };

  if (!isBackendConfigured()) {
    listEl.innerHTML =
      '<div class="c-admin-panel"><p class="m-0">Order history needs the live database. Until it is connected, orders are only saved in each customer\'s own browser, so they cannot be shown here.</p></div>';
  } else {
    document.querySelectorAll('[data-filter]').forEach((tab) =>
      tab.addEventListener('click', () => {
        filter = tab.dataset.filter;
        document.querySelectorAll('[data-filter]').forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
        });
        render();
      })
    );
    document.getElementById('orders-refresh-btn')?.addEventListener('click', load);

    listEl.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-set]');
      if (!btn) return;
      btn.disabled = true;
      try {
        const updated = await apiClient.setOrderFulfilment(btn.dataset.id, btn.dataset.set);
        orders = orders.map((o) => (o.id === updated.id ? updated : o));
        render();
        showToast(updated.fulfilment === 'done' ? 'Order marked as done.' : 'Order moved back to To Do.', 'success');
      } catch (err) {
        btn.disabled = false;
        showToast(err.message || 'Could not update the order.', 'error');
      }
    });
    load();
  }
}
