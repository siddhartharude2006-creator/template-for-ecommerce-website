/**
 * Admin → Orders: order history from the live database, with a button to mark
 * each order done (and back to "to do" if it was clicked by mistake), or
 * cancel it, which puts its stock back.
 * Needs the live API (VITE_API_BASE_URL); without it orders only exist in
 * each customer's own browser, so there is nothing to list here.
 */
import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { apiClient, isBackendConfigured } from '../../apiClient.js';
import { escapeHtml, formatCurrency } from '../../utils.js';
import { config } from '../../config.js';
import { loadSettings } from '../settingsStore.js';
import { openConfirmDialog } from '../../../components/admin/modal/modal.js';
import { cancelledOnWhatsappUrl, confirmOnWhatsappUrl, isOpen, openOrdersFromSamePhone } from '../orderContact.js';

const PAYMENT_LABELS = {
  'contact-owner': 'Pay at shop / on delivery',
  cod: 'Cash on delivery',
  pickup: 'Pay at pickup',
};

const when = (iso) =>
  iso
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
    : '';

function orderCard(order, allOrders) {
  const open = isOpen(order);
  const cancelled = order.fulfilment === 'cancelled';
  const [badge, tone] = cancelled ? ['Cancelled', 'danger'] : open ? ['To do', 'warn'] : ['Done', 'ok'];
  const finished = cancelled ? ['Cancelled', order.cancelledAt] : ['Done', order.completedAt];
  const items = (order.items || [])
    .map((i) => `<li>${escapeHtml(i.name)} × ${Number(i.qty)} — ${formatCurrency(Number(i.price) * Number(i.qty))}</li>`)
    .join('');
  const a = order.address;
  const where =
    order.deliveryMethod === 'delivery' && a
      ? `Delivery to ${escapeHtml(a.street)}, ${escapeHtml(a.city)} ${escapeHtml(a.pinCode)}`
      : 'Store pickup';
  const phone = escapeHtml(order.customer?.phone || '');
  const samePhone = open ? openOrdersFromSamePhone(order, allOrders) : 0;
  const whatsappUrl = cancelled ? cancelledOnWhatsappUrl(order, config.shop.name) : open ? confirmOnWhatsappUrl(order, config.shop.name) : '';
  return `
    <article class="c-admin-order ${open ? '' : 'c-admin-order--done'}" data-order="${escapeHtml(order.id)}">
      <div class="c-admin-order__head">
        <div>
          <h2 class="c-admin-order__id">${escapeHtml(order.id)}
            <span class="c-admin-badge c-admin-badge--${tone}">${badge}</span>
            ${order.highValueConfirmation && !cancelled ? '<span class="c-admin-badge c-admin-badge--danger">Confirm by phone</span>' : ''}
            ${samePhone > 1 ? `<span class="c-admin-badge c-admin-badge--warn">${samePhone} open orders from this phone</span>` : ''}
          </h2>
          <p class="c-admin-order__meta">Placed ${escapeHtml(when(order.createdAt))}${!open && finished[1] ? ` · ${finished[0]} ${escapeHtml(when(finished[1]))}` : ''}</p>
        </div>
        <div class="flex flex-wrap gap-2">
        ${whatsappUrl ? `<a class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer">${cancelled ? 'Tell Customer on WhatsApp' : 'Confirm on WhatsApp'}</a>` : ''}
        ${open ? `<button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-cancel="${escapeHtml(order.id)}">Cancel Order</button>` : ''}
        ${
          cancelled
            ? ''
            : `<button type="button" class="c-admin-btn ${open ? 'c-admin-btn--primary' : 'c-admin-btn--outline'} c-admin-btn--sm"
          data-set="${open ? 'done' : 'open'}" data-id="${escapeHtml(order.id)}">${open ? 'Mark as Done' : 'Reopen'}</button>`
        }
        </div>
      </div>
      <div class="c-admin-order__grid">
        <div>
          <p class="c-admin-order__label">Customer</p>
          <p class="m-0">${escapeHtml(order.customer?.name)}</p>
          <p class="m-0"><a href="tel:${phone}">${phone}</a></p>
          <p class="m-0"><a href="mailto:${escapeHtml(order.customer?.email)}">${escapeHtml(order.customer?.email)}</a></p>
          <p class="c-admin-order__label" style="margin-top: var(--space-3);">Fulfilment</p>
          <p class="m-0">${where}</p>
          <p class="m-0">${escapeHtml(PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod)}${cancelled ? '' : ` · ${escapeHtml(order.status)}`}</p>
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
      open: orders.filter(isOpen).length,
      done: orders.filter((o) => o.fulfilment === 'done').length,
      cancelled: orders.filter((o) => o.fulfilment === 'cancelled').length,
      all: orders.length,
    };
    for (const key of Object.keys(counts)) document.getElementById(`count-${key}`).textContent = `(${counts[key]})`;
    const shown = orders.filter((o) => filter === 'all' || (filter === 'open' ? isOpen(o) : o.fulfilment === filter));
    listEl.innerHTML = shown.length
      ? shown.map((o) => orderCard(o, orders)).join('')
      : `<div class="c-admin-panel"><p class="m-0 text-gray-500">${
          filter === 'open' ? 'No orders waiting. New orders appear here.' : 'Nothing here yet.'
        }</p></div>`;
  };

  const load = async () => {
    noteEl.textContent = 'Loading orders…';
    try {
      // The shop name goes into the WhatsApp message; loadSettings keeps the built-in one if it fails.
      const [list] = await Promise.all([apiClient.listOrders(), loadSettings()]);
      orders = list || [];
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

    const cancelOrder = async (id) => {
      try {
        const { stockNotReturned = [], ...updated } = await apiClient.setOrderFulfilment(id, 'cancelled');
        orders = orders.map((o) => (o.id === updated.id ? updated : o));
        render();
        if (stockNotReturned.length) {
          showToast(`Order cancelled, but the stock of ${stockNotReturned.join(', ')} was not put back. Check it in Quick Stock.`, 'warning', 10000);
        } else {
          showToast('Order cancelled and stock put back. Let the customer know: see the Cancelled tab.', 'success', 8000);
        }
      } catch (err) {
        showToast(err.message || 'Could not cancel the order.', 'error');
      }
    };

    listEl.addEventListener('click', async (e) => {
      const cancelBtn = e.target.closest('[data-cancel]');
      if (cancelBtn) {
        const order = orders.find((o) => o.id === cancelBtn.dataset.cancel);
        openConfirmDialog({
          title: 'Cancel This Order?',
          message: `Order ${order.id} for ${order.customer?.name || 'this customer'} will be cancelled and its items go back in stock. This cannot be undone.`,
          confirmLabel: 'Cancel the Order',
          cancelLabel: 'Keep the Order',
          onConfirm: () => cancelOrder(order.id),
        });
        return;
      }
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
