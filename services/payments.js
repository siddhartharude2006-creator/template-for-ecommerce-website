import { config, isCodAvailable, isDeliveryAvailable } from './config.js';
import { showToast } from './forms.js';

/**
 * Payments module
 */
export const payments = {
  buildUpiUrl(amount, orderId) {
    const upiId = config.payments?.upi?.vpa || 'apexlaptophub@upi';
    const merchant = encodeURIComponent(config.payments?.upi?.name || config.shop.name);
    return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${merchant}&am=${encodeURIComponent(amount)}&cu=INR&tn=${encodeURIComponent(`Order ${orderId}`)}&tr=${encodeURIComponent(orderId)}`;
  },

  async initiateUPI(amount, orderId) {
    const upiUrl = this.buildUpiUrl(amount, orderId);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(config.payments?.upi?.vpa || '').catch(() => {});
    }
    showToast('UPI payment details ready on your order confirmation.', 'info');
    return { success: true, method: 'upi', url: upiUrl, vpa: config.payments?.upi?.vpa };
  },

  async initiateCard(amount, orderId) {
    const gatewayUrl = config.payments?.cards?.gatewayUrl;
    if (gatewayUrl && !gatewayUrl.includes('[')) {
      return { success: true, method: 'card', url: `${gatewayUrl}?amount=${amount}&order=${orderId}` };
    }
    return { success: true, method: 'card', sandbox: true };
  },

  async checkCODEligibility(pinCode, amount) {
    const normalizedPin = String(pinCode || '').replace(/\s/g, '');
    const maxAmount = Number(config.payments?.cod?.maxAmount || 50000);
    const codEnabled = Boolean(config.payments?.cod?.enabled);
    const serviceable = /^\d{6}$/.test(normalizedPin) && isDeliveryAvailable(normalizedPin) && isCodAvailable(normalizedPin);
    const withinLimit = Number(amount || 0) <= maxAmount;

    return {
      available: codEnabled && serviceable && withinLimit,
      maxAmount,
      reason: !codEnabled
        ? 'COD is currently disabled'
        : !serviceable
          ? 'COD not available for this PIN code'
          : !withinLimit
            ? `COD available only up to ₹${maxAmount.toLocaleString('en-IN')}`
            : '',
    };
  },

  async getPaymentMethods(cartTotal, pinCode, deliveryMethod = 'pickup') {
    const codEligible = await this.checkCODEligibility(pinCode, cartTotal);

    return [
      {
        id: 'upi',
        name: 'UPI (GPay / PhonePe / Paytm)',
        icon: '/assets/images/payment-upi.svg',
        enabled: Boolean(config.payments?.upi?.enabled),
        description: `Pay via UPI ID (${config.payments?.upi?.vpa || 'UPI'})`,
      },
      {
        id: 'card',
        name: 'Credit / Debit / RuPay Card',
        icon: '/assets/images/payment-cards.svg',
        enabled: Boolean(config.payments?.cards?.enabled),
        description: 'Sandbox test card authorization',
      },
      {
        id: 'netbanking',
        name: 'Net Banking',
        icon: '/assets/images/payment-netbanking.svg',
        enabled: Boolean(config.payments?.netBanking?.enabled),
        description: 'Instant bank transfer verification',
      },
      {
        id: 'cod',
        name: 'Cash on Delivery',
        icon: '/assets/images/payment-cod.svg',
        enabled: deliveryMethod === 'delivery' && codEligible.available,
        description:
          deliveryMethod !== 'delivery'
            ? 'Select Local Delivery to check COD eligibility'
            : codEligible.available
              ? `Available (max ₹${codEligible.maxAmount.toLocaleString('en-IN')})`
              : codEligible.reason,
      },
      {
        id: 'pickup',
        name: 'Cash / UPI at Store Pickup',
        icon: '/assets/images/payment-cards.svg',
        enabled: deliveryMethod === 'pickup' && Boolean(config.payments?.cashAtPickup?.enabled),
        description:
          deliveryMethod === 'pickup'
            ? 'Pay when you inspect & collect from our shop'
            : 'Available only for Store Pickup orders',
      },
    ];
  },
};
