/**
 * Header Component JavaScript
 * Handles mobile menu, cart toggle, search
 */

import { config } from '../../services/config.js';

export function initHeader(root = document) {
  const header = root.querySelector('[data-component="header"]');
  if (!header || header.dataset.initialized === 'true') return;
  header.dataset.initialized = 'true';

  const menuToggle = header.querySelector('[data-component="mobile-menu-toggle"]');
  const mobileMenu = header.querySelector('.c-header__mobile-menu');
  const mobileMenuClose = header.querySelector('[data-component="mobile-menu-close"]');
  const overlay = header.querySelector('.c-header__overlay') || createOverlay();

  function openMenu() {
    mobileMenu.hidden = false;
    header.classList.add('is-menu-open'); // lifts the menu above the page overlay
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    menuToggle.setAttribute('aria-expanded', 'true');
    const closeBtn = mobileMenu.querySelector('[data-component="mobile-menu-close"]');
    closeBtn.focus();
  }

  function closeMenu() {
    mobileMenu.hidden = true;
    header.classList.remove('is-menu-open');
    overlay.hidden = true;
    document.body.style.overflow = '';
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.focus();
  }

  function createOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'c-header__overlay';
    overlay.hidden = true;
    document.body.appendChild(overlay);
    return overlay;
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', openMenu);
    mobileMenuClose?.addEventListener('click', closeMenu);
    overlay.addEventListener('click', closeMenu);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileMenu.hidden) {
        closeMenu();
      }
    });
  }

  // Mark the current section so its nav key lights up
  header.querySelectorAll('.c-header__nav-link').forEach((link) => {
    if (link.pathname === window.location.pathname) link.setAttribute('aria-current', 'page');
  });

  const cartToggle = header.querySelector('[data-component="cart-toggle"]');
  if (cartToggle) {
    cartToggle.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('cart:toggle'));
    });
  }

  function updateCartCount() {
    try {
      const raw = localStorage.getItem('laptop-shop-cart') || localStorage.getItem('cart') || '[]';
      const cart = JSON.parse(raw);
      const count = cart.reduce((sum, item) => sum + (item.qty || item.quantity || 1), 0);
      const countEl = header.querySelector('.c-header__cart-count');
      if (countEl) {
        countEl.textContent = count;
        countEl.hidden = count === 0;
      }
    } catch (e) {
      console.warn('Cart count update failed:', e);
    }
  }

  function updateWishlistCount() {
    try {
      const items = JSON.parse(localStorage.getItem('laptop-shop-wishlist') || '[]');
      const count = Array.isArray(items) ? items.length : 0;
      const countEl = header.querySelector('.c-header__wishlist-count');
      if (countEl) {
        countEl.textContent = count;
        countEl.hidden = count === 0;
      }
    } catch {
      // ignore
    }
  }

  updateCartCount();
  updateWishlistCount();
  window.addEventListener('storage', () => {
    updateCartCount();
    updateWishlistCount();
  });
  window.addEventListener('cart:updated', updateCartCount);
  window.addEventListener('wishlist:updated', updateWishlistCount);

  populatePlaceholders(header);
}

function populatePlaceholders(root) {
  const placeholders = {
    '{{shopName}}': config.shop.name,
    '{{shopPhone}}': config.shop.phone,
    '{{shopWhatsApp}}': config.shop.whatsapp,
    '{{shopHours}}': `${config.shop.hours.weekdays} (Mon-Fri), ${config.shop.hours.saturday} (Sat)`,
    '{{shopAddress}}': config.shop.address,
  };

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  textNodes.forEach(node => {
    let text = node.textContent;
    Object.entries(placeholders).forEach(([placeholder, value]) => {
      if (text.includes(placeholder)) {
        text = text.replaceAll(placeholder, value);
      }
    });
    if (text !== node.textContent) {
      node.textContent = text;
    }
  });

  const attrSelectors = [
    '[href*="{{"]',
    '[src*="{{"]',
    '[action*="{{"]'
  ];

  attrSelectors.forEach(selector => {
    root.querySelectorAll(selector).forEach(el => {
      ['href', 'src', 'action'].forEach(attr => {
        if (el.hasAttribute(attr)) {
          let value = el.getAttribute(attr);
          Object.entries(placeholders).forEach(([placeholder, replacement]) => {
            value = value.replaceAll(placeholder, replacement);
          });
          el.setAttribute(attr, value);
        }
      });
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initHeader());
} else {
  initHeader();
}

export default { initHeader };
