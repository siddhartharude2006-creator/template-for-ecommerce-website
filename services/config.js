/**
 * Business configuration.
 *
 * All shop details (name, address, city, PIN codes, phone, hours, delivery
 * charges, social links) come from content/shop-settings.json — the admin
 * edits them from Admin → Settings. Nothing business-specific is hard-coded
 * here. In backend mode (VITE_API_BASE_URL set) the storefront fetches the
 * latest settings from the API at startup and calls applySettings(), so an
 * admin's change is live for every visitor without a rebuild.
 */
import shopSettingsFile from './shopSettingsFile.js';
import { normalizeSettings } from './shopSettings.js';
import { defaultWhatsappMessage } from './componentTemplate.js';

const initial = normalizeSettings(shopSettingsFile);

/** Shop name baked into the HTML at build time (used to swap it for a live one). */
export const BUILD_SHOP_NAME = initial.shop.name;

export const config = {
  // Shop identity (filled from settings below)
  shop: { ...initial.shop, hours: { ...initial.shop.hours } },

  // Delivery configuration (filled from settings below)
  delivery: { ...initial.delivery, pinCodes: [...initial.delivery.pinCodes] },

  // Social links (filled from settings below)
  social: { ...initial.social },

  // Payment configuration - simplified to Contact Owner only
  payments: {
    contactOwner: {
      enabled: true,
      description: 'Cash or UPI payment directly to owner at pickup or on delivery'
    }
  },

  // WhatsApp + SEO values are derived from the shop settings (see applySettings).
  whatsapp: { number: '', defaultMessage: '' },
  seo: {
    siteName: '',
    defaultDescription: 'Buy refurbished laptops, accessories & book repair services. Local delivery & store pickup, with a shop warranty.',
    ogImage: '/assets/images/placeholder-laptop.svg',
  },

  analytics: {
    ga4Id: '',
    metaPixelId: ''
  },

  // Currency & locale
  currency: 'INR',
  locale: 'en-IN',

  // Feature flags
  features: {
    reviews: true,
    wishlist: true,
    compare: false,
    recentlyViewed: true
  },

  // MongoDB-backed product API (server/, see server/README.md).
  // Unset (empty string) by default: the site keeps using the static
  // product-data/*.json catalog + the admin panel's local-file/localStorage
  // workflow, exactly as today. Set VITE_API_BASE_URL (e.g. in a .env file
  // picked up by Vite) once a real backend is deployed, and the storefront
  // + admin panel start reading/writing products through that API instead.
  backend: {
    apiBaseUrl: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || ''
  }
};

/**
 * Apply a settings object (content/shop-settings.json shape, or the API's
 * GET /api/settings response) to `config` in place. Everything that reads
 * config at render time (header, footer, delivery checks, WhatsApp links)
 * then shows the new values.
 */
export function applySettings(raw) {
  const s = normalizeSettings(raw);
  Object.assign(config.shop, s.shop, { hours: { ...s.shop.hours } });
  Object.assign(config.delivery, s.delivery, { pinCodes: [...s.delivery.pinCodes] });
  Object.assign(config.social, s.social);
  config.whatsapp.number = s.shop.whatsapp;
  config.whatsapp.defaultMessage = defaultWhatsappMessage(s.shop.name);
  config.seo.siteName = `${s.shop.name} — Laptops, Accessories & Services`;
  return config;
}

/** Current settings in content/shop-settings.json shape (for the admin form). */
export function getSettings() {
  return normalizeSettings({ shop: config.shop, delivery: config.delivery, social: config.social });
}

applySettings(initial);

/**
 * Helper: Check if PIN code is serviceable for delivery
 */
export function isDeliveryAvailable(pinCode) {
  return config.delivery.pinCodes.includes(String(pinCode).trim());
}

/**
 * Helper: Check if PIN code is eligible for COD
 */
export function isCodAvailable(pinCode) {
  const codPins = config.payments?.cod?.pinCodes;
  if (!Array.isArray(codPins)) return false;
  return codPins.includes(String(pinCode).trim());
}

/**
 * Helper: Calculate delivery charge
 */
export function getDeliveryCharge(subtotal) {
  if (!config.delivery.enabled) return 0;
  if (subtotal >= config.delivery.freeDeliveryThreshold) return 0;
  return config.delivery.charge;
}

/**
 * Helper: Check if order requires high-value confirmation
 */
export function requiresHighValueConfirmation(subtotal) {
  return subtotal >= config.delivery.highValueThreshold;
}
