/**
 * Business configuration — centralized store settings with Admin Settings override support.
 */
function readAdminShopOverrides() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = JSON.parse(localStorage.getItem('admin_shop_info') || 'null');
    if (!raw || typeof raw !== 'object') return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'string' && v.trim() && !v.includes('[')) {
        out[k] = v.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

const shopOverrides = readAdminShopOverrides();

export const config = {
  // Shop identity
  shop: {
    name: shopOverrides.name || 'Computer Town',
    address: shopOverrides.address || 'Shop 12, ABC Complex, JM Road, Shivajinagar',
    city: shopOverrides.city || 'Pune',
    phone: shopOverrides.phone || '+91 98765 43210',
    whatsapp: shopOverrides.whatsapp || '919876543210',
    email: 'support@computertown.in',
    mapsLink: shopOverrides.mapsLink || 'https://maps.google.com/?q=JM+Road+Shivajinagar+Pune',
    hours: {
      weekdays: '10:00 AM – 8:00 PM',
      saturday: '10:00 AM – 7:00 PM',
      sunday: 'Closed'
    }
  },

  // Delivery configuration
  delivery: {
    enabled: true,
    pinCodes: [
      '411001', '411002', '411003', '411004', '411005', '411006', '411007',
      '411008', '411009', '411010', '411011', '411012', '411013', '411014',
      '411015', '411016', '411017', '411018', '411019', '411020', '411021',
      '411022', '411023', '411024', '411025', '411026', '411027', '411028',
      '411030', '411031', '411032', '411033', '411034', '411035', '411036',
      '411037', '411038', '411039', '411040', '411041', '411042', '411043',
      '411044', '411045', '411046', '411047', '411048', '411057'
    ],
    charge: 99, // INR
    freeDeliveryThreshold: 20000, // Free delivery above this amount
    etaHours: 24, // Estimated delivery time in hours
    highValueThreshold: 50000 // Above this: WhatsApp/call confirmation required
  },

  // Payment configuration - simplified to Contact Owner only
  payments: {
    contactOwner: {
      enabled: true,
      description: 'Cash or UPI payment directly to owner at pickup or on delivery'
    }
  },

  // WhatsApp configuration
  whatsapp: {
    number: shopOverrides.whatsapp || '919876543210',
    defaultMessage: `Hi ${shopOverrides.name || 'Computer Town'}, I'm interested in your laptops.`
  },

  // SEO / Analytics
  seo: {
    siteName: `${shopOverrides.name || 'Computer Town'} — Laptops, Accessories & Services`,
    defaultDescription: 'Buy refurbished laptops, accessories & book repair services. Local delivery & store pickup. 6-month warranty.',
    ogImage: '/assets/images/placeholder-laptop.svg',
    twitterHandle: '@computertown'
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
