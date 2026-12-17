/**
 * Runtime shop-detail binding.
 *
 * Called by main.js after settings are loaded (and after the admin saves new
 * settings in backend mode). Fills any element marked with:
 *   data-shop="phone"         → textContent = the "phone" token
 *   data-shop-href="phoneHref" → href = the "phoneHref" token
 * Token keys are the ones from services/shopSettings.js → settingsTokens()
 * (name, phone, phoneHref, whatsappHref, email, emailHref, fullAddress,
 * mapsLink, deliveryPinSummary, ...).
 *
 * In static mode the build already wrote these values into the HTML (via
 * vite-plugins/shop-settings.js), so this is a no-op visually; in backend
 * mode it swaps in the live values fetched from the API.
 */
import { config, getSettings, BUILD_SHOP_NAME } from './config.js';
import { settingsTokens } from './shopSettings.js';

export function applyShopBindings(root = document) {
  if (!root?.querySelectorAll) return;
  const tokens = settingsTokens(getSettings());

  root.querySelectorAll('[data-shop]').forEach((el) => {
    const key = el.getAttribute('data-shop');
    if (key in tokens) el.textContent = tokens[key];
  });

  root.querySelectorAll('[data-shop-href]').forEach((el) => {
    const key = el.getAttribute('data-shop-href');
    if (key in tokens && tokens[key]) el.setAttribute('href', tokens[key]);
  });

  // Swap the build-time shop name in the tab title ("Checkout — <name>")
  // for the live one; leave titles that don't end with it alone.
  if (typeof document !== 'undefined' && root === document && BUILD_SHOP_NAME !== config.shop.name) {
    const suffix = ` — ${BUILD_SHOP_NAME}`;
    if (document.title.endsWith(suffix)) {
      document.title = document.title.slice(0, -suffix.length) + ` — ${config.shop.name}`;
    }
  }
}
