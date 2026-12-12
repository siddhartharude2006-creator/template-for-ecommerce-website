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
    name: shopOverrides.name || 'Apex Laptop Hub',
    address: shopOverrides.address || '128, 100 Feet Road, Indiranagar',
    city: shopOverrides.city || 'Bengaluru',
    phone: shopOverrides.phone || '+91 98765 43210',
    whatsapp: shopOverrides.whatsapp || '919876543210',
    email: 'support@apexlaptophub.in',
    mapsLink: shopOverrides.mapsLink || 'https://maps.google.com/?q=Indiranagar+Bengaluru',
    hours: {
      weekdays: '9:00 AM – 8:00 PM',
      saturday: '10:00 AM – 7:00 PM',
      sunday: 'Closed'
    }
  },

  // Delivery configuration
  delivery: {
    enabled: true,
    pinCodes: [
      '110001', '110002', '110003', '110004', '110005',
      '400001', '400002', '400003', '400004', '400005',
      '560001', '560002', '560003', '560004', '560005'
    ],
    charge: 99, // INR
    freeDeliveryThreshold: 20000, // Free delivery above this amount
    etaHours: 24, // Estimated delivery time in hours
    highValueThreshold: 50000 // Above this: WhatsApp/call confirmation required
  },

  // Payment configuration
  payments: {
    upi: {
      enabled: true,
      vpa: 'apexlaptophub@upi',
      name: shopOverrides.name || 'Apex Laptop Hub'
    },
    cards: {
      enabled: true,
      gatewayUrl: ''
    },
    netBanking: { enabled: true },
    cashAtPickup: { enabled: true },
    cod: {
      enabled: true,
      maxAmount: 50000,
      pinCodes: ['110001', '110002', '110003', '400001', '560001']
    }
  },

  // WhatsApp configuration
  whatsapp: {
    number: shopOverrides.whatsapp || '919876543210',
    defaultMessage: `Hi ${shopOverrides.name || 'Apex Laptop Hub'}, I'm interested in your laptops.`
  },

  // SEO / Analytics
  seo: {
    siteName: `${shopOverrides.name || 'Apex Laptop Hub'} — Laptops, Accessories & Services`,
    defaultDescription: 'Buy refurbished laptops, accessories & book repair services. Local delivery & store pickup. 6-month warranty.',
    ogImage: '/assets/images/placeholder-laptop.svg',
    twitterHandle: '@apexlaptophub'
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
  return config.payments.cod.pinCodes.includes(String(pinCode).trim());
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
