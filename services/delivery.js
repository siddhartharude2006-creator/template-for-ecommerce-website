import { config } from './config.js';

// Delivery module
export const delivery = {
  // Check if a PIN code is serviceable
  async checkPinCode(pinCode) {
    // PIN codes come from the shop settings (Admin → Settings), the same
    // list for every visitor — not from a per-browser localStorage copy.
    const pinCodes = config.delivery.pinCodes;
    const normalizedPin = String(pinCode || '').replace(/\s/g, '');
    if (!/^\d{6}$/.test(normalizedPin)) {
      return {
        valid: false,
        available: false,
        charge: config.delivery.charge,
        eta: config.delivery.etaHours,
        message: 'Please enter a valid 6-digit PIN code.',
      };
    }

    // Admin → Settings can switch delivery off entirely; the server then
    // refuses delivery orders, so never offer it here either.
    const isServiceable =
      config.delivery.enabled !== false && pinCodes.some((pc) => String(pc).replace(/\s/g, '') === normalizedPin);

    if (isServiceable) {
      return {
        valid: true,
        available: true,
        charge: config.delivery.charge,
        eta: config.delivery.etaHours,
        freeAbove: config.delivery.freeDeliveryThreshold,
      };
    }

    return {
      valid: true,
      available: false,
      charge: config.delivery.charge,
      eta: config.delivery.etaHours,
    };
  },

  // Get pickup info
  getPickupInfo() {
    return {
      address: config.shop.address,
      city: config.shop.city,
      phone: config.shop.phone,
      hours: 'Weekdays: 9:00 AM – 8:00 PM, Saturdays: 10:00 AM – 7:00 PM, Sundays: Closed',
    };
  },

  // Calculate delivery charge based on cart total
  calculateCharge(cartTotal) {
    if (cartTotal >= config.delivery.freeDeliveryThreshold) {
      return { charge: 0, free: true };
    }

    return { charge: config.delivery.charge, free: false };
  },
};
