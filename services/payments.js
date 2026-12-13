/**
 * Payments module - simplified to Contact Owner only
 */
export const payments = {
  async getPaymentMethods(_cartTotal, _pinCode, deliveryMethod = 'pickup') {
    const isDelivery = deliveryMethod === 'delivery';

    return [
      {
        id: 'contact-owner',
        name: isDelivery ? 'Contact Owner (Cash/UPI on Delivery)' : 'Contact Owner (Cash/UPI at Store Pickup)',
        icon: isDelivery ? '/assets/images/payment-cod.svg' : '/assets/images/payment-cards.svg',
        enabled: true,
        description: isDelivery
          ? 'Our team will call/WhatsApp to confirm. Pay cash or UPI when delivered.'
          : 'Pay cash or UPI when you inspect & collect from our shop.',
      },
    ];
  },
};
