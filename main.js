/**
 * Main entry point for Laptop Shop
 * Initializes styles, components, services, and application state
 */

import './assets/css/global.css';
import './components/button/button.css';
import './components/header/header.css';
import './components/footer/footer.css';
import './components/product-card/product-card.css';
import './components/cart-drawer/cart-drawer.css';
import './components/condition-badge/condition-badge.css';
import './components/price-display/price-display.css';
import './components/trust-badges/trust-badges.css';
import './components/whatsapp-fab/whatsapp-fab.css';
import './components/surface/surface.css';
import './components/keycap/keycap.css';
import './components/motion/motion.css';
import './components/toast/toast.css';
import './components/theme/theme.css';
import './components/order-progress/order-progress.css';

import { initComponents } from './services/components.js';
import { initCatalog, preloadCatalog } from './services/catalog.js';
import { formatCurrency } from './services/utils.js';
import { whatsapp } from './services/whatsapp.js';
import { cart } from './services/cart.js';
import { wishlist } from './services/wishlist.js';
import { filters } from './services/filters.js';
import { delivery } from './services/delivery.js';
import { initToasts, showToast } from './services/forms.js';
import { initMotion } from './services/motion.js';
import { applySettings } from './services/config.js';
import { applyShopBindings } from './services/shopBinding.js';
import { apiClient, isBackendConfigured } from './services/apiClient.js';
import { rememberPosition, restorePosition } from './services/returnPosition.js';
import { customerDetails } from './services/customerDetails.js';
import { initProblemReporter, reportProblem } from './services/problemReporter.js';

initProblemReporter();
rememberPosition();
customerDetails.migrate(); // deletes the password hashes of the old browser-only accounts

// Make utilities globally available
window.formatCurrency = formatCurrency;
window.whatsapp = whatsapp;
window.cart = cart;
window.wishlist = wishlist;
window.filters = filters;
window.delivery = delivery;

/**
 * Backend mode only: pull the latest shop settings (name, address, PIN
 * codes, ...) the admin saved, so every visitor sees them without a
 * rebuild. Falls back silently to the settings baked into this build.
 */
async function loadLiveSettings() {
  if (!isBackendConfigured()) return;
  try {
    const live = await apiClient.getSettings();
    if (live) applySettings(live);
  } catch (err) {
    console.warn('Using built-in shop settings; could not load live settings:', err.message);
  }
}

/**
 * Initialize the application
 */
async function initApp() {
  try {
    initToasts();

    // Ask for the products while the settings load, not after.
    preloadCatalog();
    await loadLiveSettings();
    applyShopBindings();

    // Visual effects (tilt, reveal, ripple) — presentation only
    initMotion();

    // Initialize components
    await initComponents();

    // Cart and buttons first, so they work even if the products can't be loaded
    await cart.init();
    setupGlobalListeners();

    // Render product, accessory, service, and detail views
    await initCatalog();
    restorePosition();
  } catch (error) {
    console.error('Failed to initialize app:', error);
    reportProblem({ error });
  }
}

/**
 * Set up global event listeners
 */
function setupGlobalListeners() {
  // Handle WhatsApp enquire buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-whatsapp-enquire]');
    if (btn) {
      e.preventDefault();
      const product = JSON.parse(btn.dataset.whatsappEnquire || '{}');
      whatsapp.enquire(product);
    }
  });

  // Handle Add to Cart buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (btn) {
      e.preventDefault();
      const productId = btn.dataset.addToCart;
      cart.add(productId, 1);
    }
  });

  // Handle Wishlist toggle buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wishlist-toggle]');
    if (btn) {
      e.preventDefault();
      const slug = btn.dataset.wishlistToggle;
      const added = wishlist.toggle(slug);
      btn.setAttribute('aria-pressed', String(added));
      // The spoken name has to contain the words on the button.
      const label = btn.getAttribute('aria-label');
      if (label) btn.setAttribute('aria-label', label.replace(/^Saved? /, added ? 'Saved ' : 'Save '));
      btn.classList.toggle('is-wishlisted', added);
      btn.textContent = added ? '♥ Saved' : '♡ Save';
      showToast(added ? 'Added to wishlist.' : 'Removed from wishlist.', 'info');
    }
  });

  // Handle filter form submissions
  document.addEventListener('submit', (e) => {
    if (e.target.matches('[data-filter-form]')) {
      e.preventDefault();
      const formData = new FormData(e.target);
      const filterState = Object.fromEntries(formData.entries());
      // Update URL and reload products
      const params = filters.stringifyParams(filterState);
      window.location.search = params;
    }
  });

  // Cart drawer toggle
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cart-toggle]');
    if (btn) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('cart:toggle'));
    }
  });
}

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

export { initApp };
