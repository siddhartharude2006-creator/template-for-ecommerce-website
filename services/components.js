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

function interpolateTemplate(html) {
  const replacements = {
    '{{shopName}}': config.shop.name,
    '{{shopTagline}}': 'Tested refurbished laptops, accessories & local repair services.',
    '{{shopPhone}}': config.shop.phone,
    '{{shopWhatsApp}}': config.shop.whatsapp,
    '{{whatsappDefaultMessage}}': encodeURIComponent(config.whatsapp?.defaultMessage || ''),
    '{{shopHours}}': `${config.shop.hours.weekdays} (Mon-Fri), ${config.shop.hours.saturday} (Sat)`,
    '{{shopAddress}}': config.shop.address,
    '{{currentYear}}': String(new Date().getFullYear()),
    '{{facebookUrl}}': config.social?.facebook || '#',
    '{{instagramUrl}}': config.social?.instagram || '#',
    '{{twitterUrl}}': config.social?.twitter || '#',
    '{{youtubeUrl}}': config.social?.youtube || '#',
  };

  let output = html;
  for (const [token, value] of Object.entries(replacements)) {
    output = output.replaceAll(token, value);
  }
  return output;
}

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
        if (this.children.length === 0) {
          this.innerHTML = interpolateTemplate(rawHtml);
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
}
