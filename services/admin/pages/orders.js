/**
 * Admin → Orders: order history from the live database, with a button to mark
 * each order done (and back to "to do" if it was clicked by mistake), or
 * cancel it, which puts its stock back. Each of these can be undone, in the
 * message and with a button on the order. Also keeps serial numbers and a
 * private note on an order, and removes a customer's details on request.
 * Each tab is loaded page by page, so old open orders are never left out.
 * Needs the live API (VITE_API_BASE_URL); without it orders only exist in
 * each customer's own browser, so there is nothing to list here.
 */
import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { apiClient, isBackendConfigured } from '../../apiClient.js';
import { escapeHtml, formatCurrency } from '../../utils.js';
import { config } from '../../config.js';
import { loadSettings } from '../settingsStore.js';
import { openConfirmDialog, openModal } from '../../../components/admin/modal/modal.js';
import { hasNewOrder, markOrdersSeen } from '../orderAlerts.js';
import { cancelledOnWhatsappUrl, confirmOnWhatsappUrl, formatDay, isOpen, openOrdersFromSamePhone, readyOnWhatsappUrl, warrantyEnd, warrantyOnWhatsappUrl } from '../orderContact.js';

const PAYMENT_LABELS = {
  'contact-owner': 'Pay at shop / on delivery',
  cod: 'Cash on delivery',
  pickup: 'Pay at pickup',
};

const when = (iso) =>
  iso
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
    : '';

/** Under an item: its serial numbers and how long the warranty runs. */
function itemRecord(order, item) {
  const end = warrantyEnd(order, item);
  const parts = [];
  if (item.serials?.length) parts.push(`Serial number: ${escapeHtml(item.serials.join(', '))}`);
  if (end) {
    const lastMoment = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
    parts.push(`${lastMoment > new Date() ? 'Warranty until' : 'Warranty ended'} ${escapeHtml(formatDay(end))}`);
  }
  return parts.length ? `<span class="c-admin-order__record">${parts.join(' · ')}</span>` : '';
}

/** Form with one serial number per laptop or accessory in the order, and the note. */
function openDetails(order, onSave) {
  const goods = (order.items || []).filter((i) => i.category !== 'service');
  const fields = goods
    .map((item) =>
      Array.from({ length: Number(item.qty) || 1 }, (_, n) => {
        const label = `Serial number of ${item.name}${item.qty > 1 ? ` (${n + 1} of ${item.qty})` : ''}`;
        return `<label class="c-admin-field"><span class="c-admin-field__label">${escapeHtml(label)}</span>
          <input class="c-admin-field__input" data-serial="${escapeHtml(item.slug)}" maxlength="60" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${escapeHtml(item.serials?.[n] || '')}"></label>`;
      }).join('')
    )
    .join('');
  openModal({
    title: 'Serial Number & Note',
    bodyHtml: `<form id="order-details-form" class="c-admin-order__form">
        <p class="c-admin-field__hint m-0">Order ${escapeHtml(order.id)}. The serial number is on a sticker under the laptop. With it you can check that a laptop brought in for warranty is the one you sold.</p>
        ${fields}
        ${
          order.erasedAt
            ? ''
            : `<label class="c-admin-field"><span class="c-admin-field__label">Private note (customers never see it)</span>
          <textarea class="c-admin-field__textarea" name="note" rows="3" maxlength="1000">${escapeHtml(order.note || '')}</textarea></label>`
        }
        <p class="c-admin-field__error" role="alert" hidden></p>
      </form>`,
    footerHtml: `<button type="button" class="c-admin-btn c-admin-btn--outline" data-modal-close>Close Without Saving</button>
      <button type="submit" form="order-details-form" class="c-admin-btn c-admin-btn--primary">Save</button>`,
    onMount: (dialog, close) => {
      const form = dialog.querySelector('form');
      const saveBtn = dialog.querySelector('[type="submit"]');
      const errorEl = dialog.querySelector('[role="alert"]');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const serials = Object.fromEntries(goods.map((i) => [i.slug, []]));
        form.querySelectorAll('[data-serial]').forEach((input) => serials[input.dataset.serial].push(input.value));
        saveBtn.disabled = true;
        errorEl.hidden = true;
        try {
          await onSave({ note: form.elements.note?.value, serials });
          close();
        } catch (err) {
          errorEl.textContent = err.message || 'Could not save.';
          errorEl.hidden = false;
          saveBtn.disabled = false;
        }
      });
    },
  });
}

function orderCard(order, openContacts) {
  const open = isOpen(order);
  const cancelled = order.fulfilment === 'cancelled';
  const ready = open && Boolean(order.readyAt);
  const delivery = order.deliveryMethod === 'delivery';
  const [badge, tone] = cancelled ? ['Cancelled', 'danger'] : ready ? [delivery ? 'On its way' : 'Ready to collect', 'ok'] : open ? ['To do', 'warn'] : ['Done', 'ok'];
  const finished = cancelled ? ['Cancelled', order.cancelledAt] : ['Done', order.completedAt];
  const items = (order.items || [])
    .map((i) => `<li>${escapeHtml(i.name)} × ${Number(i.qty)} — ${formatCurrency(Number(i.price) * Number(i.qty))}${itemRecord(order, i)}</li>`)
    .join('');
  const a = order.address;
  const where =
    order.deliveryMethod === 'delivery' && a
      ? `Delivery to ${escapeHtml(a.street)}, ${escapeHtml(a.city)} ${escapeHtml(a.pinCode)}`
      : order.deliveryMethod === 'delivery'
        ? 'Local delivery'
        : 'Store pickup';
  const phone = escapeHtml(order.customer?.phone || '');
  const samePhone = open ? openOrdersFromSamePhone(order, openContacts) : 0;
  const [whatsappUrl, whatsappLabel] = cancelled
    ? [cancelledOnWhatsappUrl(order, config.shop.name), 'Tell Customer on WhatsApp']
    : ready
      ? [readyOnWhatsappUrl(order, config.shop), delivery ? 'Tell Customer It Is on Its Way' : 'Tell Customer It Is Ready']
    : open
      ? [confirmOnWhatsappUrl(order, config.shop.name, config.shop.siteUrl), 'Confirm on WhatsApp']
      : [warrantyOnWhatsappUrl(order, config.shop.name), 'Send Warranty on WhatsApp'];
  const id = escapeHtml(order.id);
  return `
    <article class="c-admin-order ${open ? '' : 'c-admin-order--done'}" data-order="${escapeHtml(order.id)}">
      <div class="c-admin-order__head">
        <div>
          <h2 class="c-admin-order__id">${escapeHtml(order.id)}
            <span class="c-admin-badge c-admin-badge--${tone}">${badge}</span>
            ${order.highValueConfirmation && !cancelled ? '<span class="c-admin-badge c-admin-badge--danger">Confirm by phone</span>' : ''}
            ${samePhone > 1 ? `<span class="c-admin-badge c-admin-badge--warn">${samePhone} open orders from this phone</span>` : ''}
          </h2>
          <p class="c-admin-order__meta">Placed ${escapeHtml(when(order.createdAt))}${ready ? ` · ${delivery ? 'Left' : 'Ready'} ${escapeHtml(when(order.readyAt))}` : ''}${!open && finished[1] ? ` · ${finished[0]} ${escapeHtml(when(finished[1]))}` : ''}</p>
        </div>
        <div class="flex flex-wrap gap-2">
        ${whatsappUrl ? `<a class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer">${whatsappLabel}</a>` : ''}
        <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-details="${id}">Serial Number &amp; Note</button>
        ${open ? `<button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-cancel="${escapeHtml(order.id)}">Cancel Order</button>
        <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-ready="${id}">${ready ? (delivery ? 'Not on Its Way Yet' : 'Not Ready Yet') : delivery ? 'On Its Way' : 'Mark Ready'}</button>` : ''}
        ${cancelled && !order.erasedAt ? `<button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-uncancel="${id}">Bring Order Back</button>` : ''}
        ${
          cancelled || order.erasedAt
            ? ''
            : `<button type="button" class="c-admin-btn ${open ? 'c-admin-btn--primary' : 'c-admin-btn--outline'} c-admin-btn--sm"
          data-set="${open ? 'done' : 'open'}" data-id="${escapeHtml(order.id)}">${open ? 'Mark as Done' : 'Reopen'}</button>`
        }
        </div>
      </div>
      <div class="c-admin-order__grid">
        <div>
          <p class="c-admin-order__label">Customer</p>
          ${
            order.erasedAt
              ? `<p class="m-0">Details removed on ${escapeHtml(formatDay(new Date(order.erasedAt)))}</p>`
              : `<p class="m-0">${escapeHtml(order.customer?.name)}</p>
          <p class="m-0"><a href="tel:${phone}">${phone}</a></p>
          <p class="m-0"><a href="mailto:${escapeHtml(order.customer?.email)}">${escapeHtml(order.customer?.email)}</a></p>
          ${open ? '' : `<button type="button" class="c-admin-order__link" data-erase="${id}">Remove customer details</button>`}`
          }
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
          ${order.note ? `<p class="c-admin-order__label" style="margin-top: var(--space-3);">Your note</p><p class="c-admin-order__note">${escapeHtml(order.note)}</p>` : ''}
        </div>
      </div>
    </article>`;
}

if (initAdminShell('orders')) {
  const listEl = document.getElementById('orders-list');
  const noteEl = document.getElementById('orders-note');
  const searchEl = document.getElementById('orders-search');
  const moreBtn = document.getElementById('orders-more-btn');
  let orders = [];
  let counts = { open: 0, done: 0, cancelled: 0 };
  let openContacts = [];
  let next = null;
  let filter = 'open';
  let search = '';
  let latest = 0; // only the newest request may change the page
  let loading = null; // the options of the load that is running
  const newBar = document.getElementById('orders-new');

  const tabOf = (order) => (isOpen(order) ? 'open' : order.fulfilment);

  const render = () => {
    const all = counts.open + counts.done + counts.cancelled;
    for (const [key, count] of Object.entries({ ...counts, all })) document.getElementById(`count-${key}`).textContent = `(${count})`;
    const shown = orders.filter((o) => filter === 'all' || tabOf(o) === filter);
    moreBtn.hidden = !next;
    if (shown.length) listEl.innerHTML = shown.map((o) => orderCard(o, openContacts)).join('');
    else {
      const elsewhere = search && all ? ' Look in the other tabs.' : '';
      const text = search ? `No order here matches “${search}”.${elsewhere}` : filter === 'open' ? 'No orders waiting. New orders appear here.' : 'Nothing here yet.';
      listEl.innerHTML = next ? '' : `<div class="c-admin-panel"><p class="m-0 text-gray-500">${escapeHtml(text)}</p></div>`;
    }
  };

  /** Show an order as it is now, without loading the list again. */
  const replace = (updated) => {
    const before = orders.find((o) => o.id === updated.id);
    if (before && tabOf(before) !== tabOf(updated)) {
      counts[tabOf(before)] -= 1;
      counts[tabOf(updated)] += 1;
      openContacts = openContacts.filter((o) => o.id !== updated.id);
      if (isOpen(updated)) openContacts.push({ id: updated.id, phone: updated.customer?.phone });
    }
    orders = orders.map((o) => (o.id === updated.id ? updated : o));
    render();
    window.dispatchEvent(new CustomEvent('admin:orders-changed')); // the number in the menu
    // An answer on its way may be older than this change: ask again.
    if (loading || !before) load(loading || {});
  };

  /**
   * Redrawing the list drops the keyboard focus: put it back on the order, or
   * on the tab if it moved. Not when the owner is already somewhere else.
   */
  const focusOrder = (id) =>
    setTimeout(() => {
      const at = document.activeElement;
      if (at && at !== document.body && at !== moreBtn && !listEl.contains(at)) return;
      const card = [...listEl.querySelectorAll('[data-order]')].find((el) => el.dataset.order === id);
      (card?.querySelector('[data-details]') || document.querySelector('[data-filter].is-active')).focus();
    }); // after an open dialog has closed

  const load = async ({ more = false } = {}) => {
    latest += 1;
    const mine = latest;
    loading = { more };
    noteEl.textContent = 'Loading orders…';
    try {
      // The shop name goes into the WhatsApp message; loadSettings keeps the built-in one if it fails.
      const [page] = await Promise.all([
        apiClient.listOrders({ fulfilment: filter === 'all' ? undefined : filter, search, cursor: more ? next : undefined }),
        loadSettings(),
      ]);
      if (mine !== latest) return;
      const known = new Set(more ? orders.map((o) => o.id) : []);
      const added = page.orders.filter((o) => !known.has(o.id));
      const wasOnButton = document.activeElement === moreBtn;
      orders = [...(more ? orders : []), ...added];
      ({ next, counts, openContacts } = page);
      noteEl.textContent = '';
      render();
      if (!more && !search && ['open', 'all'].includes(filter)) {
        newBar.hidden = true;
        if (orders.length) markOrdersSeen(orders[0].createdAt);
        window.dispatchEvent(new CustomEvent('admin:orders-changed'));
      }
      if (more && wasOnButton && added.length) focusOrder(added[0].id);
    } catch (err) {
      if (mine !== latest) return;
      noteEl.textContent = '';
      if (!more) {
        orders = [];
        next = null;
        moreBtn.hidden = true;
        listEl.innerHTML = '';
      }
      showToast(err.message || 'Could not load orders.', 'error');
      if (err.status === 401) setTimeout(() => (window.location.href = '/admin/index.html'), 1500);
    } finally {
      if (mine === latest) loading = null;
    }
  };

  if (!isBackendConfigured()) {
    searchEl.closest('form').hidden = true;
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
        load();
      })
    );
    // Never redraw under the owner's hands: offer it.
    window.addEventListener('admin:orders', ({ detail }) => {
      newBar.hidden = !hasNewOrder(detail) || orders.some((o) => o.id === detail.newest.id);
      document.getElementById('orders-new-text').textContent = newBar.hidden ? '' : `New order ${detail.newest.id} has arrived.`;
    });
    document.getElementById('orders-new-btn').addEventListener('click', () => {
      searchEl.value = '';
      search = '';
      document.querySelector('[data-filter="open"]').click();
      document.querySelector('[data-filter="open"]').focus();
    });
    document.getElementById('orders-refresh-btn')?.addEventListener('click', () => load());
    moreBtn.addEventListener('click', () => loading || load({ more: true }));

    let typing;
    const searchNow = () => {
      clearTimeout(typing);
      const text = searchEl.value.trim();
      if (text === search) return;
      search = text;
      load();
    };
    searchEl.addEventListener('input', () => {
      clearTimeout(typing);
      typing = setTimeout(searchNow, 400);
    });
    searchEl.closest('form').addEventListener('submit', (e) => {
      e.preventDefault();
      searchNow();
    });

    const undoWith = (onClick) => ({ label: 'Undo', onClick });

    /** One change to an order: show the result, keep the keyboard on it, and offer Undo. */
    const change = async (id, request, message, undo, btn) => {
      if (btn) btn.disabled = true;
      try {
        replace(await request());
        focusOrder(id);
        showToast(message, 'success', undefined, undo ? undoWith(undo) : null);
      } catch (err) {
        if (btn) btn.disabled = false;
        showToast(err.message || 'Could not update the order.', 'error', 8000);
      }
    };
    const uncancelOrder = (id, btn) =>
      change(id, () => apiClient.uncancelOrder(id), 'The order is open again and its items are taken out of stock. If you told the customer it was cancelled, tell them again.', null, btn);
    const setReady = (order, ready, btn) => {
      const delivery = order.deliveryMethod === 'delivery';
      return change(
        order.id,
        () => apiClient.setOrderReady(order.id, ready),
        ready ? `Marked as ${delivery ? 'on its way' : 'ready to collect'}. Now tell the customer on WhatsApp.` : 'Taken back: the customer no longer sees it.',
        () => setReady(order, !ready),
        btn
      );
    };
    /** Undo "Done", or undo "Reopen" with the day it was done before, so the warranty dates stay. */
    const setBack = (before) =>
      change(
        before.id,
        () => apiClient.setOrderFulfilment(before.id, isOpen(before) ? 'open' : 'done', { completedAt: before.completedAt || undefined }),
        isOpen(before) ? 'Undone: the order is back in To Do.' : 'Undone: the order is marked as done again.'
      );

    const cancelOrder = async (id) => {
      try {
        const { stockNotReturned = [], ...updated } = await apiClient.setOrderFulfilment(id, 'cancelled');
        replace(updated);
        focusOrder(id);
        if (stockNotReturned.length) {
          showToast(`Order cancelled, but the stock of ${stockNotReturned.join(', ')} was not put back. Check it in Quick Stock.`, 'warning', 10000);
        } else {
          showToast('Order cancelled and stock put back. Let the customer know: see the Cancelled tab.', 'success', 12000, undoWith(() => uncancelOrder(id)));
        }
      } catch (err) {
        showToast(err.message || 'Could not cancel the order.', 'error');
      }
    };

    const eraseCustomer = async (id) => {
      try {
        replace(await apiClient.eraseOrderCustomer(id));
        focusOrder(id);
        showToast('Customer details removed from this order.', 'success');
      } catch (err) {
        showToast(err.message || 'Could not remove the details.', 'error');
      }
    };

    const setFulfilment = async (btn, before) => {
      btn.disabled = true;
      try {
        const { alreadyDone, ...updated } = await apiClient.setOrderFulfilment(btn.dataset.id, btn.dataset.set);
        replace(updated);
        focusOrder(updated.id);
        if (alreadyDone) {
          showToast(`This order was already marked as done on ${when(updated.completedAt)}. That date stays.`, 'info', 8000);
          return;
        }
        const warranty = updated.items.some((i) => warrantyEnd(updated, i));
        showToast(
          updated.fulfilment !== 'done'
            ? 'Order moved back to To Do.'
            : warranty
              ? 'Order marked as done. In the Done tab you can add the serial number and send the warranty on WhatsApp.'
              : 'Order marked as done.',
          'success',
          undefined,
          undoWith(() => setBack(before))
        );
      } catch (err) {
        btn.disabled = false;
        showToast(err.message || 'Could not update the order.', 'error');
      }
    };

    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const order = orders.find((o) => o.id === (btn.dataset.cancel || btn.dataset.ready || btn.dataset.uncancel || btn.dataset.details || btn.dataset.erase || btn.dataset.id));
      if (!order) return;
      if (btn.dataset.set) setFulfilment(btn, order);
      if (btn.dataset.ready) setReady(order, !order.readyAt, btn);
      if (btn.dataset.uncancel) uncancelOrder(order.id, btn);
      if (btn.dataset.details) {
        openDetails(order, async (details) => {
          replace(await apiClient.setOrderDetails(order.id, details));
          focusOrder(order.id);
          showToast('Saved.', 'success');
        });
      }
      if (btn.dataset.cancel) {
        openConfirmDialog({
          title: 'Cancel This Order?',
          message: `Order ${order.id} for ${order.customer?.name || 'this customer'} will be cancelled and its items go back in stock. You can bring it back later while the items are still in stock.`,
          confirmLabel: 'Cancel the Order',
          cancelLabel: 'Keep the Order',
          onConfirm: () => cancelOrder(order.id),
        });
      }
      if (btn.dataset.erase) {
        openConfirmDialog({
          title: 'Remove Customer Details?',
          message: `The name, phone, email and address of ${order.customer?.name || 'this customer'} and your note will be removed from order ${order.id}. Items, serial numbers and totals stay. Use this when a customer asks you to delete their data. Keep a copy first if you still need the details for your bills or a warranty. This cannot be undone.`,
          confirmLabel: 'Remove the Details',
          cancelLabel: 'Keep Them',
          onConfirm: () => eraseCustomer(order.id),
        });
      }
    });
    load();
  }
}
