import { requireAuth, logout } from '../../../services/admin/auth.js';
import { escapeHtml } from '../../../services/utils.js';
import {
  supportsFileSystemAccess,
  hasConnectedFolder,
  pickWorkspaceDirectory,
} from '../../../services/admin/storage.js';
import { showToast } from '../toast/toast.js';
import { apiClient, isBackendConfigured } from '../../../services/apiClient.js';
import { watchOrders } from '../../../services/admin/orderAlerts.js';
import { initProblemReporter } from '../../../services/problemReporter.js';

initProblemReporter();

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', href: '/admin/dashboard.html' },
  { id: 'orders', label: 'Orders', href: '/admin/orders.html' },
  { id: 'products', label: 'Products', href: '/admin/products.html' },
  { id: 'quick-stock', label: 'Quick Stock', href: '/admin/quick-stock.html' },
  { id: 'reviews', label: 'Reviews', href: '/admin/reviews.html' },
  { id: 'pin-codes', label: 'Delivery PIN Codes', href: '/admin/pin-codes.html' },
  { id: 'content', label: 'Website Text Drafts', href: '/admin/content.html' },
  { id: 'settings', label: 'Settings & Backup', href: '/admin/settings.html' },
];

function getShopName() {
  try {
    const custom = JSON.parse(localStorage.getItem('admin_shop_info') || 'null');
    if (custom?.name && custom.name !== '[Shop Name]') return custom.name;
  } catch {
    // ignore
  }
  return 'Laptop Shop';
}

/** The number next to Orders, and "New order" in the top bar and tab title. */
function startOrderAlerts() {
  const count = document.getElementById('admin-orders-count');
  const fresh = document.getElementById('admin-new-order');
  const title = document.title;
  const alerts = watchOrders({
    getSummary: () => apiClient.getOrderSummary(),
    onError: (err) => window.dispatchEvent(new CustomEvent('admin:orders-failed', { detail: err })),
    onChange: (summary) => {
      count.hidden = !summary.open;
      count.className = `c-admin-badge c-admin-nav__count c-admin-badge--${summary.isNew ? 'danger' : 'warn'}`;
      count.innerHTML = `${Number(summary.open)}<span class="visually-hidden"> to do${summary.isNew ? ', new order' : ''}</span>`;
      fresh.hidden = !summary.isNew;
      document.title = `${summary.isNew ? '(New order) ' : ''}${title}`;
      window.dispatchEvent(new CustomEvent('admin:orders', { detail: summary }));
    },
  });
  window.addEventListener('admin:orders-changed', alerts.check); // the Orders page changed or showed some
}

export function initAdminShell(activeId) {
  if (!requireAuth()) return false;

  const root = document.getElementById('admin-shell-root');
  if (!root) return true;

  const shopName = getShopName();
  const navHtml = NAV_ITEMS.map(
    (item) => `
      <a
        href="${item.href}"
        class="c-admin-nav__link"
        ${item.id === activeId ? 'aria-current="page"' : ''}
      >
        <span>${item.label}</span>${item.id === 'orders' ? '<span id="admin-orders-count" class="c-admin-badge c-admin-nav__count" hidden></span>' : ''}
      </a>`
  ).join('');

  const pageMain = document.getElementById('admin-page-content');
  const mainContentNodes = pageMain ? Array.from(pageMain.childNodes) : [];

  root.innerHTML = `
    <div class="c-admin-shell">
      <header class="c-admin-header" role="banner">
        <div class="c-admin-header__inner">
          <div class="c-admin-header__left">
            <button
              type="button"
              class="c-admin-header__menu-btn"
              id="admin-menu-open"
              aria-label="Open navigation menu"
              aria-expanded="false"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>
            <a href="/admin/orders.html" class="c-admin-badge c-admin-badge--warn" id="admin-new-order" hidden>New order</a>
            <a href="/admin/dashboard.html" class="c-admin-header__brand">
              <span>${escapeHtml(shopName)} Admin</span>
            </a>
          </div>
          <div class="c-admin-header__actions">
            ${
              // Only for the file-based mode; with the live database nothing is written to a folder.
              supportsFileSystemAccess() && !isBackendConfigured()
                ? `<button type="button" class="c-admin-header__btn ${hasConnectedFolder() ? 'c-admin-header__btn--connected' : ''}" id="admin-connect-folder">
                    ${hasConnectedFolder() ? 'Folder Connected' : 'Connect Shop Folder'}
                  </button>`
                : ''
            }
            <a href="/index.html" target="_blank" rel="noopener" class="c-admin-header__btn">View Store</a>
            <button type="button" class="c-admin-header__btn" id="admin-logout-btn">Log Out</button>
          </div>
        </div>
      </header>

      <div class="c-admin-workspace">
        <div class="c-admin-sidebar__backdrop" id="admin-sidebar-backdrop"></div>
        <aside class="c-admin-sidebar" id="admin-sidebar" aria-label="Admin navigation">
          <div class="c-admin-sidebar__mobile-top">
            <strong>Menu</strong>
            <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" id="admin-menu-close" aria-label="Close navigation menu">Close</button>
          </div>
          <nav class="c-admin-nav">${navHtml}</nav>
        </aside>
        <main class="c-admin-main" id="admin-main-slot"></main>
      </div>
    </div>
  `;

  const mainSlot = document.getElementById('admin-main-slot');
  if (mainSlot && mainContentNodes.length) {
    mainContentNodes.forEach((n) => mainSlot.appendChild(n));
  }

  const sidebar = document.getElementById('admin-sidebar');
  const backdrop = document.getElementById('admin-sidebar-backdrop');
  const openBtn = document.getElementById('admin-menu-open');
  const closeBtn = document.getElementById('admin-menu-close');

  const toggleMenu = (open) => {
    sidebar?.classList.toggle('is-open', open);
    backdrop?.classList.toggle('is-open', open);
    openBtn?.setAttribute('aria-expanded', String(open));
  };

  openBtn?.addEventListener('click', () => toggleMenu(true));
  closeBtn?.addEventListener('click', () => toggleMenu(false));
  backdrop?.addEventListener('click', () => toggleMenu(false));

  document.getElementById('admin-logout-btn')?.addEventListener('click', () => {
    logout();
    window.location.replace('/admin/index.html');
  });

  if (isBackendConfigured()) startOrderAlerts();

  const folderBtn = document.getElementById('admin-connect-folder');
  folderBtn?.addEventListener('click', async () => {
    try {
      await pickWorkspaceDirectory();
      folderBtn.textContent = 'Folder Connected';
      folderBtn.classList.add('c-admin-header__btn--connected');
      showToast('Shop folder connected! Changes will save straight to it.', 'success');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast(err.message || 'Could not connect folder.', 'warning');
      }
    }
  });

  return true;
}
