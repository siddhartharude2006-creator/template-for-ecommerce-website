import { config } from './config.js';

/**
 * Admin configuration
 * Default password is "changeme123" (SHA-256 hashed).
 * Shopkeeper can change it from Settings -> Change Password.
 */
export const adminConfig = {
  passwordHash: '14451bb0b58d91b6a9e62315604a83b159270daebb4f424ad7bbf3b2d9a6c8fc',
  sessionTTL: 1800000, // 30 minutes
  maxAttempts: 5,
  lockoutMs: 900000, // 15 minutes
  deliveryPinCodes: [...config.delivery.pinCodes],
  shopInfo: {
    name: config.shop.name,
    address: config.shop.address,
    city: config.shop.city,
    phone: config.shop.phone,
    whatsapp: config.shop.whatsapp,
    mapsLink: config.shop.mapsLink,
  },
};

if (import.meta.hot) {
  import.meta.hot.accept();
}
