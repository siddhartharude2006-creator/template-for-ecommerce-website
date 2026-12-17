/**
 * Fills the `{{token}}` placeholders used in components/*.html templates
 * (header, footer, ...) with shop details. Pure — shared by the browser
 * (services/components.js, with the live config) and the build
 * (vite-plugins/prerender-header.js, with content/shop-settings.json).
 */
import { escapeHtml } from './utils.js';
import { normalizeSettings } from './shopSettings.js';

/** Footer tagline used until the admin sets their own (Admin → Settings → Tagline). */
export const DEFAULT_TAGLINE = 'Tested refurbished laptops, accessories & local repair services.';

/** Default WhatsApp greeting for the shop (also used by services/config.js). */
export function defaultWhatsappMessage(shopName) {
  return `Hi ${shopName}, I'm interested in your laptops.`;
}

/**
 * @param {string} html  template with {{shopName}}-style tokens
 * @param {object} cfg   { shop, social, whatsapp: { defaultMessage } } —
 *                       the shape of services/config.js `config`
 * @param {Date} [now]
 */
export function interpolateTemplate(html, cfg, now = new Date()) {
  const shop = cfg?.shop || {};
  const hours = shop.hours || {};
  const social = cfg?.social || {};
  const replacements = {
    '{{shopName}}': escapeHtml(shop.name),
    '{{shopTagline}}': escapeHtml(shop.tagline || DEFAULT_TAGLINE),
    '{{shopPhone}}': escapeHtml(shop.phone),
    '{{shopWhatsApp}}': escapeHtml(shop.whatsapp),
    '{{whatsappDefaultMessage}}': encodeURIComponent(cfg?.whatsapp?.defaultMessage || ''),
    '{{shopHours}}': escapeHtml(`${hours.weekdays} (Mon-Fri), ${hours.saturday} (Sat)`),
    '{{shopAddress}}': escapeHtml(shop.address),
    '{{currentYear}}': String(now.getFullYear()),
    '{{facebookUrl}}': escapeHtml(social.facebook || '#'),
    '{{instagramUrl}}': escapeHtml(social.instagram || '#'),
    '{{twitterUrl}}': escapeHtml(social.twitter || '#'),
    '{{youtubeUrl}}': escapeHtml(social.youtube || '#'),
  };

  let output = html;
  for (const [token, value] of Object.entries(replacements)) {
    output = output.replaceAll(token, value);
  }
  return output;
}

/** Template config built from a content/shop-settings.json object. */
export function templateConfigFromSettings(raw) {
  const s = normalizeSettings(raw);
  return {
    shop: s.shop,
    social: s.social,
    whatsapp: { number: s.shop.whatsapp, defaultMessage: defaultWhatsappMessage(s.shop.name) },
  };
}
