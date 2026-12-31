/**
 * Component registry and auto-registration
 * Loads and registers all web components using bundled HTML templates
 */

import headerHtml from '../components/header/header.html?raw';
import footerHtml from '../components/footer/footer.html?raw';
import cartDrawerHtml from '../components/cart-drawer/cart-drawer.html?raw';
import productCardHtml from '../components/product-card/product-card.html?raw';
import filterSidebarHtml from '../components/filter-sidebar/filter-sidebar.html?raw';
import whatsappFabHtml from '../components/whatsapp-fab/whatsapp-fab.html?raw';

import { config } from './config.js';
import { interpolateTemplate } from './componentTemplate.js';
import { initHeader } from '../components/header/header.js';
import { initFooter } from '../components/footer/footer.js';
import { initCartDrawer } from '../components/cart-drawer/cart-drawer.js';

const COMPONENT_TEMPLATES = {
  'header-component': headerHtml,
  'footer-component': footerHtml,
  'cart-drawer-component': cartDrawerHtml,
  'product-card-component': productCardHtml,
  'filter-sidebar-component': filterSidebarHtml,
  'whatsapp-fab-component': whatsappFabHtml,
};

/**
 * Register a custom element
 */
export function registerComponent(name, elementClass) {
  if (!customElements.get(name)) {
    customElements.define(name, elementClass);
  }
}

/**
 * Auto-register components from bundled HTML templates
 */
export async function loadComponents() {
  for (const [name, rawHtml] of Object.entries(COMPONENT_TEMPLATES)) {
    class TemplateComponent extends HTMLElement {
      connectedCallback() {
        // Empty → render. `data-prerendered` (header markup written at build
        // time by vite-plugins/prerender-header.js so the first paint has no
        // layout shift) → re-render with the live config, which differs from
        // the build-time settings only in backend mode.
        if (this.children.length === 0 || this.hasAttribute('data-prerendered')) {
          this.removeAttribute('data-prerendered');
          this.innerHTML = interpolateTemplate(rawHtml, config);
        }
      }
    }

    registerComponent(name, TemplateComponent);
  }
}

/**
 * Initialize all components and bind component behaviors
 */
export async function initComponents() {
  await loadComponents();
  initHeader(document);
  initFooter(document);
  initCartDrawer(document);
  window.shopTheme?.sync(); // the switches have just been (re)written
}
