/**
 * Cart Drawer Component JavaScript
 * Handles cart drawer open/close, item rendering, quantity updates
 */

import { config, getDeliveryCharge, requiresHighValueConfirmation } from '../../services/config.js';
import { cart } from '../../services/cart.js';
import { delivery } from '../../services/delivery.js';
import { escapeHtml } from '../../services/utils.js';
import { showToast } from '../../services/forms.js';
import { MAX_QTY_PER_ITEM } from '../../services/orderLimits.js';

export function initCartDrawer(root = document) {
  const drawer = root.querySelector('[data-component="cart-drawer"]');
  if (!drawer || drawer.dataset.initialized === 'true') return;
  drawer.dataset.initialized = 'true';

  const closeEls = drawer.querySelectorAll('[data-cart-close]');
  const list = drawer.querySelector('[data-cart-items]');
  const empty = drawer.querySelector('[data-cart-empty]');
  const title = drawer.querySelector('#cart-drawer-title');
  const statusEl = drawer.querySelector('[data-cart-status]');
  let lastSummary = '';
  const undoBar = drawer.querySelector('[data-cart-undo]');
  const undoText = drawer.querySelector('[data-cart-undo-text]');
  const undoBtn = drawer.querySelector('[data-cart-undo-btn]');
  let removed = null; // the last line taken out, until the cart is closed or Undo is pressed
  const summarySection = drawer.querySelector('[data-cart-summary]');
  const subtotalEl = drawer.querySelector('[data-subtotal]');
  const deliveryEl = drawer.querySelector('[data-delivery]');
  const totalEl = drawer.querySelector('[data-total]');
  const chargeEl = drawer.querySelector('[data-delivery-charge]');
  const deliveryMethodRadios = drawer.querySelectorAll('input[name="delivery-method"]');
  const pinCodeSection = drawer.querySelector('[data-pin-input]');
  const pinCodeInput = drawer.querySelector('[data-pin-code]');
  const pinCheckBtn = drawer.querySelector('[data-pin-check]');
  const pinMessageEl = drawer.querySelector('[data-pin-message]');
  const whatsappNoticeEl = drawer.querySelector('[data-whatsapp-notice]');
  const checkoutBtn = drawer.querySelector('[data-cart-checkout]');

  let deliveryMethod = localStorage.getItem('laptop-shop-delivery-method') || 'pickup';
  if (!config.delivery.enabled) {
    deliveryMethod = 'pickup';
    drawer.querySelector('[data-delivery-method="delivery"]').closest('label').hidden = true;
  }
  let currentPinCode = localStorage.getItem('laptop-shop-delivery-pin') || '';

  deliveryMethodRadios.forEach((radio) => {
    radio.checked = radio.value === deliveryMethod;
  });
  if (pinCodeSection) pinCodeSection.hidden = deliveryMethod !== 'delivery';
  if (pinCodeInput && currentPinCode) pinCodeInput.value = currentPinCode;

  function open() {
    if (typeof drawer.showModal === 'function') {
      if (!drawer.open) drawer.showModal();
    } else {
      drawer.setAttribute('open', '');
    }
    document.body.style.overflow = 'hidden';
    render();
  }

  function close() {
    if (typeof drawer.close === 'function' && drawer.open) {
      drawer.close();
    } else {
      drawer.removeAttribute('open');
    }
    document.body.style.overflow = '';
  }

  window.addEventListener('cart:toggle', () => {
    if (drawer.open) {
      close();
    } else {
      open();
    }
  });

  closeEls.forEach((el) => el.addEventListener('click', close));
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) close();
  });
  drawer.addEventListener('close', () => {
    document.body.style.overflow = '';
    offerUndo(null);
  });

  function offerUndo(line) {
    removed = line;
    undoBar.hidden = !line;
    if (!line) return;
    undoText.textContent = `Removed ${line.item.name || 'the item'}.`;
    statusEl.textContent = `${undoText.textContent} ${statusEl.textContent}. An Undo button is above the list.`;
  }

  undoBtn.addEventListener('click', async () => {
    const line = removed;
    if (!line) return;
    offerUndo(null);
    const changes = await cart.restore(line);
    changes.forEach((message) => showToast(message, 'warning'));
    const row = [...list.querySelectorAll('.c-cart-drawer__item')].find((el) => el.dataset.slug === (line.item.slug || line.item.productId));
    (row?.querySelector('.c-cart-drawer__item-remove') || title).focus(); // the Undo button is gone
  });

  /** Which row control has the focus, so it can be found again after a rebuild. */
  function focusedControl() {
    const el = list.ownerDocument.activeElement;
    const row = el?.closest?.('.c-cart-drawer__item');
    if (!row || !list.contains(row)) return null;
    const index = [...list.querySelectorAll('.c-cart-drawer__item')].indexOf(row);
    const selector = el.dataset.action
      ? `[data-action="${el.dataset.action}"]`
      : el.tagName === 'INPUT' ? '.c-cart-drawer__qty-input' : '.c-cart-drawer__item-remove';
    return { slug: row.dataset.slug, index, selector };
  }

  function restoreFocus(was) {
    if (!was) return;
    const rows = [...list.querySelectorAll('.c-cart-drawer__item')];
    const same = rows.find((row) => row.dataset.slug === was.slug);
    const target = same
      ? same.querySelector(was.selector)
      : rows[Math.min(was.index, rows.length - 1)]?.querySelector('.c-cart-drawer__item-remove');
    (target || title)?.focus();
  }

  /** Say the new count and total once it changes while the drawer is open. */
  function announce(items) {
    const count = items.reduce((sum, item) => sum + (item.qty || item.quantity || 1), 0);
    const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * (item.qty || item.quantity || 1), 0);
    const summary = count
      ? `${count} ${count === 1 ? 'item' : 'items'} in cart, subtotal ₹${subtotal.toLocaleString('en-IN')}`
      : 'Your cart is empty';
    if (statusEl && drawer.open && lastSummary && summary !== lastSummary) statusEl.textContent = summary;
    lastSummary = summary;
  }

  function render() {
    if (!list || !empty) return;
    const items = cart.items || [];
    const focused = focusedControl();
    announce(items);
    // A list only while it has rows: the empty message is not a list item.
    if (items.length) list.setAttribute('role', 'list');
    else list.removeAttribute('role');

    if (items.length === 0) {
      empty.hidden = false;
      if (summarySection) summarySection.hidden = true;
      list.querySelectorAll('.c-cart-drawer__item').forEach((n) => n.remove());
      restoreFocus(focused);
      return;
    }

    empty.hidden = true;
    if (summarySection) summarySection.hidden = false;

    const existingItems = list.querySelectorAll('.c-cart-drawer__item');
    existingItems.forEach((n) => n.remove());

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      const slug = item.slug || item.productId;
      const qty = item.qty || item.quantity || 1;
      const price = Number(item.price || 0);
      const li = document.createElement('div');
      li.className = 'c-cart-drawer__item';
      li.dataset.slug = slug;
      li.setAttribute('role', 'listitem');
      const name = escapeHtml(item.name || slug);
      const maxAttr = Number(item.maxStock || MAX_QTY_PER_ITEM);
      li.innerHTML = `
        <img class="c-cart-drawer__item-image" src="${escapeHtml(item.image || '/assets/images/placeholder-laptop.svg')}" alt="" loading="lazy" width="64" height="48">
        <div class="c-cart-drawer__item-info">
          <p class="c-cart-drawer__item-name">${escapeHtml(item.name || slug)}</p>
          <p class="c-cart-drawer__item-price">₹${price.toLocaleString('en-IN')}</p>
          <div class="c-cart-drawer__item-qty">
            <button type="button" class="c-cart-drawer__qty-btn" data-action="decrease" data-slug="${escapeHtml(slug)}" aria-label="Decrease quantity of ${name}">−</button>
            <input type="number" class="c-cart-drawer__qty-input" value="${qty}" min="1" max="${maxAttr}" data-slug="${escapeHtml(slug)}" aria-label="Quantity of ${name}">
            <button type="button" class="c-cart-drawer__qty-btn" data-action="increase" data-slug="${escapeHtml(slug)}" aria-label="Increase quantity of ${name}">+</button>
          </div>
        </div>
        <div class="c-cart-drawer__item-end">
          <p class="c-cart-drawer__item-total">₹${(price * qty).toLocaleString('en-IN')}</p>
          <button type="button" class="c-cart-drawer__item-remove" data-slug="${escapeHtml(slug)}" aria-label="Remove ${escapeHtml(item.name || slug)}">Remove</button>
        </div>
      `;
      fragment.appendChild(li);
    });
    list.appendChild(fragment);

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price || 0) * (item.qty || item.quantity || 1),
      0
    );
    const deliveryCost = deliveryMethod === 'delivery' ? getDeliveryCharge(subtotal) : 0;
    if (subtotalEl) subtotalEl.textContent = '₹' + subtotal.toLocaleString('en-IN');
    if (deliveryEl) deliveryEl.textContent = deliveryCost === 0 && deliveryMethod === 'delivery' ? 'Free' : '₹' + deliveryCost.toLocaleString('en-IN');
    // What delivery would cost for this cart, from the shop's settings.
    const charge = getDeliveryCharge(subtotal);
    if (chargeEl) chargeEl.textContent = config.delivery.enabled ? `${charge ? `₹${charge.toLocaleString('en-IN')}` : 'Free'}, ` : '';
    if (totalEl) totalEl.textContent = '₹' + (subtotal + deliveryCost).toLocaleString('en-IN');
    if (whatsappNoticeEl) whatsappNoticeEl.hidden = !requiresHighValueConfirmation(subtotal);

    attachItemListeners();
    restoreFocus(focused);
  }

  function attachItemListeners() {
    if (!list) return;
    list.querySelectorAll('.c-cart-drawer__qty-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const slug = btn.dataset.slug;
        const action = btn.dataset.action;
        const input = list.querySelector(`input[data-slug="${slug}"]`);
        let qty = parseInt(input?.value || '1', 10);

        if (action === 'increase') qty++;
        if (action === 'decrease') qty = Math.max(1, qty - 1);

        await cart.updateQuantity(slug, qty);
      });
    });

    list.querySelectorAll('.c-cart-drawer__qty-input').forEach((input) => {
      input.addEventListener('change', async () => {
        const slug = input.dataset.slug;
        const raw = parseInt(input.value || '1', 10);
        const qty = Number.isNaN(raw) || raw < 1 ? 1 : raw;
        await cart.updateQuantity(slug, qty);
      });
    });

    list.querySelectorAll('.c-cart-drawer__item-remove').forEach((btn) => {
      btn.addEventListener('click', async () => {
        offerUndo(await cart.remove(btn.dataset.slug));
      });
    });
  }

  window.addEventListener('cart:updated', render);

  deliveryMethodRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      deliveryMethod = radio.value;
      localStorage.setItem('laptop-shop-delivery-method', deliveryMethod);
      if (pinCodeSection) {
        pinCodeSection.hidden = deliveryMethod !== 'delivery';
      }
      render();
    });
  });

  async function runPinCheck() {
    if (!pinMessageEl) return;
    const result = await delivery.checkPinCode(currentPinCode);
    if (!result.valid) {
      pinMessageEl.className = 'c-cart-drawer__pin-message c-cart-drawer__pin-message--error';
      pinMessageEl.textContent = result.message;
      return;
    }
    if (result.available) {
      pinMessageEl.className = 'c-cart-drawer__pin-message c-cart-drawer__pin-message--ok';
      pinMessageEl.textContent = `Local delivery available (within ${result.eta} hrs). Contact owner for payment on delivery.`;
    } else {
      pinMessageEl.className = 'c-cart-drawer__pin-message c-cart-drawer__pin-message--error';
      pinMessageEl.textContent = `Delivery unavailable for ${currentPinCode}. Please select Store Pickup.`;
    }
  }

  if (pinCodeInput) {
    pinCodeInput.addEventListener('input', () => {
      currentPinCode = pinCodeInput.value.replace(/\D/g, '').slice(0, 6);
      pinCodeInput.value = currentPinCode;
      localStorage.setItem('laptop-shop-delivery-pin', currentPinCode);
      if (pinMessageEl) pinMessageEl.textContent = '';
    });
    pinCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runPinCheck();
      }
    });
  }

  pinCheckBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    runPinCheck();
  });

  checkoutBtn?.addEventListener('click', () => {
    if (!cart.items.length) return;
    close();
    window.location.href = '/checkout.html';
  });

  render();
}

export default { initCartDrawer };
