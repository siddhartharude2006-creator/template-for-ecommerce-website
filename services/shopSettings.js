/**
 * Shop settings — pure helpers (no DOM, no import.meta) so the same code
 * runs in the browser (services/config.js, the admin Settings page) and in
 * Node (vite.config.js's HTML token plugin, tests).
 *
 * The data itself lives in content/shop-settings.json (static mode) or in
 * MongoDB via server/ (backend mode). These helpers only clean, validate
 * and format it.
 */

export const DEFAULT_SETTINGS = Object.freeze({
  shop: {
    name: 'My Laptop Shop',
    tagline: 'Tested refurbished laptops, accessories & local repair services.',
    address: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    phone: '',
    whatsapp: '',
    email: '',
    mapsLink: '',
    siteUrl: '',
    hours: { weekdays: '', saturday: '', sunday: 'Closed' },
  },
  delivery: {
    enabled: true,
    pinCodes: [],
    charge: 0,
    freeDeliveryThreshold: 0,
    etaHours: 24,
    highValueThreshold: 50000,
  },
  social: { instagram: '', facebook: '', twitter: '', youtube: '' },
});

const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
const num = (v, fallback) => {
  const n = Number(v);
  return v !== '' && v !== null && v !== undefined && Number.isFinite(n) && n >= 0 ? n : fallback;
};
const digits = (v) => str(v).replace(/\D/g, '');
// Links end up in href attributes; anything but http(s) (e.g. javascript:) is dropped.
const link = (v) => (/^https?:\/\/\S+$/i.test(str(v)) ? str(v) : '');

/** Parse PIN codes from an array or free text ("411001, 411002 411003"). */
export function parsePinCodes(input) {
  const tokens = Array.isArray(input) ? input : str(input).split(/[\s,;]+/);
  const seen = new Set();
  const out = [];
  for (const t of tokens) {
    const pin = str(t);
    if (/^\d{6}$/.test(pin) && !seen.has(pin)) {
      seen.add(pin);
      out.push(pin);
    }
  }
  return out;
}

/** Fill defaults and coerce types. Never throws. */
export function normalizeSettings(raw = {}) {
  const d = DEFAULT_SETTINGS;
  const s = raw && typeof raw === 'object' ? raw : {};
  const shop = s.shop || {};
  const hours = shop.hours || {};
  const delivery = s.delivery || {};
  const social = s.social || {};

  return {
    shop: {
      name: str(shop.name) || d.shop.name,
      tagline: str(shop.tagline) || d.shop.tagline,
      address: str(shop.address),
      city: str(shop.city),
      state: str(shop.state),
      pincode: str(shop.pincode),
      country: str(shop.country) || d.shop.country,
      phone: str(shop.phone),
      whatsapp: digits(shop.whatsapp),
      email: str(shop.email),
      mapsLink: link(shop.mapsLink),
      siteUrl: link(shop.siteUrl).replace(/\/+$/, ''),
      hours: {
        weekdays: str(hours.weekdays),
        saturday: str(hours.saturday),
        sunday: str(hours.sunday) || d.shop.hours.sunday,
      },
    },
    delivery: {
      enabled: delivery.enabled === undefined ? d.delivery.enabled : Boolean(delivery.enabled),
      pinCodes: parsePinCodes(delivery.pinCodes || []),
      charge: num(delivery.charge, d.delivery.charge),
      freeDeliveryThreshold: num(delivery.freeDeliveryThreshold, d.delivery.freeDeliveryThreshold),
      etaHours: num(delivery.etaHours, d.delivery.etaHours),
      highValueThreshold: num(delivery.highValueThreshold, d.delivery.highValueThreshold),
    },
    social: {
      instagram: link(social.instagram),
      facebook: link(social.facebook),
      twitter: link(social.twitter),
      youtube: link(social.youtube),
    },
  };
}

const isUrl = (v) => !v || /^https?:\/\/\S+$/i.test(v);

/**
 * Validate settings the admin is about to save. Returns { field: message }
 * (empty object = valid). Field keys use dot paths, e.g. "shop.pincode".
 */
export function validateSettings(raw) {
  const errors = {};
  const s = raw || {};
  const shop = s.shop || {};
  const delivery = s.delivery || {};

  if (!str(shop.name)) errors['shop.name'] = 'Please enter the shop name.';
  if (!str(shop.phone)) errors['shop.phone'] = 'Please enter a phone number.';
  else if (digits(shop.phone).length < 10) errors['shop.phone'] = 'Phone number looks too short.';
  if (str(shop.whatsapp) && !/^\d{10,15}$/.test(digits(shop.whatsapp))) {
    errors['shop.whatsapp'] = 'WhatsApp number must be 10–15 digits, with country code (e.g. 919876543210).';
  }
  if (str(shop.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(shop.email))) {
    errors['shop.email'] = 'Please enter a valid email address.';
  }
  if (str(shop.pincode) && !/^\d{6}$/.test(str(shop.pincode))) {
    errors['shop.pincode'] = 'Shop PIN code must be exactly 6 digits.';
  }
  if (!isUrl(str(shop.mapsLink))) errors['shop.mapsLink'] = 'Maps link must start with http:// or https://';
  if (!isUrl(str(shop.siteUrl))) errors['shop.siteUrl'] = 'Website address must start with http:// or https://';

  if (delivery.pinCodes !== undefined) {
    const tokens = Array.isArray(delivery.pinCodes)
      ? delivery.pinCodes
      : str(delivery.pinCodes).split(/[\s,;]+/).filter(Boolean);
    const bad = tokens.map(str).filter((t) => t && !/^\d{6}$/.test(t));
    if (bad.length) errors['delivery.pinCodes'] = `Not valid 6-digit PIN codes: ${bad.slice(0, 5).join(', ')}`;
  }
  for (const key of ['charge', 'freeDeliveryThreshold', 'etaHours', 'highValueThreshold']) {
    const v = delivery[key];
    if (v !== undefined && v !== '' && !(Number(v) >= 0)) errors[`delivery.${key}`] = 'Must be 0 or more.';
  }
  for (const [key, val] of Object.entries(s.social || {})) {
    if (!isUrl(str(val))) errors[`social.${key}`] = 'Link must start with http:// or https://';
  }
  return errors;
}

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** Compress a PIN list into readable ranges: "411001–411028, 411030". */
export function summarizePinCodes(pins = []) {
  const nums = [...new Set(pins.map(Number))].filter(Number.isFinite).sort((a, b) => a - b);
  const parts = [];
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    parts.push(j > i ? `${nums[i]}–${nums[j]}` : String(nums[i]));
    i = j;
  }
  return parts.join(', ');
}

/**
 * Flat map of display values used to fill `{{shop.*}}` tokens in pages
 * (build time) and `data-shop="..."` elements (runtime).
 */
export function settingsTokens(raw) {
  const s = normalizeSettings(raw);
  const { shop, delivery } = s;
  const phoneDigits = digits(shop.phone);
  const phoneTel = phoneDigits ? `+${phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits}` : '';
  const wa = shop.whatsapp;
  const waDisplay = wa.length > 10 ? `+${wa.slice(0, wa.length - 10)} ${wa.slice(-10, -5)} ${wa.slice(-5)}` : wa;
  const statePin = [shop.state, shop.pincode].filter(Boolean).join(' ');
  const fullAddress = [shop.address, shop.city, statePin].filter(Boolean).join(', ');

  return {
    name: shop.name,
    tagline: shop.tagline,
    address: shop.address,
    city: shop.city,
    state: shop.state,
    pincode: shop.pincode,
    country: shop.country,
    fullAddress,
    addressCity: [shop.address, shop.city].filter(Boolean).join(', '),
    phone: shop.phone,
    phoneTel,
    phoneHref: phoneTel ? `tel:${phoneTel}` : '',
    whatsapp: wa,
    whatsappDisplay: waDisplay,
    whatsappHref: wa ? `https://wa.me/${wa}` : '',
    email: shop.email,
    emailHref: shop.email ? `mailto:${shop.email}` : '',
    mapsLink: shop.mapsLink,
    siteUrl: shop.siteUrl,
    hoursWeekdays: shop.hours.weekdays,
    hoursSaturday: shop.hours.saturday,
    hoursSunday: shop.hours.sunday,
    hoursSummary: [
      shop.hours.weekdays && `Mon–Fri ${shop.hours.weekdays}`,
      shop.hours.saturday && `Sat ${shop.hours.saturday}`,
      shop.hours.sunday && `Sun ${shop.hours.sunday}`,
    ]
      .filter(Boolean)
      .join(' · '),
    deliveryCharge: inr(delivery.charge),
    freeDeliveryThreshold: inr(delivery.freeDeliveryThreshold),
    deliveryEta: `${delivery.etaHours} hours`,
    deliveryPinSummary: summarizePinCodes(delivery.pinCodes),
    deliveryPinCount: String(delivery.pinCodes.length),
  };
}

const escapeHtml = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// For values placed inside a JSON string in a <script type="application/ld+json">:
// JSON-escape, and neutralise "</" so the value can't close the script tag.
const escapeJsonString = (v) => JSON.stringify(String(v)).slice(1, -1).replace(/</g, '\\u003c');

const TOKEN_RE = /\{\{\s*shop\.([a-zA-Z]+)\s*\}\}/g;

/**
 * Replace `{{shop.key}}` tokens in a string. Unknown keys are left as-is.
 * escape: 'html' (default), 'json' (inside a JSON string), or false (raw).
 */
export function fillShopTokens(text, raw, { escape = 'html' } = {}) {
  const tokens = settingsTokens(raw);
  const enc = escape === 'json' ? escapeJsonString : escape ? escapeHtml : (v) => String(v);
  return String(text).replace(TOKEN_RE, (m, key) => (key in tokens ? enc(tokens[key]) : m));
}

/**
 * Fill tokens in a whole HTML document: JSON-escaped inside
 * <script type="application/ld+json"> blocks, HTML-escaped everywhere else.
 */
export function fillShopTokensInHtml(html, raw) {
  const parts = String(html).split(/(<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>)/i);
  return parts
    .map((part) =>
      /^<script[^>]*application\/ld\+json/i.test(part)
        ? fillShopTokens(part, raw, { escape: 'json' })
        : fillShopTokens(part, raw, { escape: 'html' })
    )
    .join('');
}
