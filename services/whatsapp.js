import { config } from './config.js';
import { showToast } from './forms.js';

// WhatsApp module
export const whatsapp = {
  getNumber() {
    return (config.shop.whatsapp || '').replace(/\D/g, '');
  },

  // Build pre-filled product enquiry URL
  async buildProductEnquiryUrl(product) {
    const whatsappNumber = this.getNumber();
    const warrantyPart =
      product.warrantyMonths && product.warrantyMonths !== 'N/A'
        ? ` Does it come with ${product.warrantyMonths}-month warranty?`
        : '';
    const message = `Hi, I'm interested in the ${product.name} (${product.slug}). Price: ₹${product.price}. Is it available?${warrantyPart}`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  },

  // Build pre-filled service booking URL
  async buildServiceBookingUrl(formData) {
    const whatsappNumber = this.getNumber();
    const {
      customerName = '',
      phone = '',
      brand = '',
      model = '',
      issue = '',
      preferredDate = '',
      serviceType = 'repair/upgrade',
    } = formData;

    const message = [
      `Hi ${config.shop.name}, I'd like to book a ${serviceType} service.`,
      customerName ? `Name: ${customerName}` : '',
      phone ? `Phone: ${phone}` : '',
      brand || model ? `Laptop: ${brand} ${model}`.trim() : '',
      issue ? `Details: ${issue}` : '',
      preferredDate ? `Preferred Date: ${preferredDate}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  },

  // Build pre-filled contact inquiry URL
  async buildContactUrl(formData) {
    const whatsappNumber = this.getNumber();
    const { name = '', email = '', phone = '', subject = 'General Inquiry', message = '' } = formData;
    const text = [
      `Hi ${config.shop.name}, new website inquiry:`,
      `Subject: ${subject}`,
      `Name: ${name}`,
      email ? `Email: ${email}` : '',
      phone ? `Phone: ${phone}` : '',
      `Message: ${message}`,
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
  },

  buildOrderStatusUrl(orderId) {
    const message = `Hi ${config.shop.name}, is my order ${orderId ? `${String(orderId).slice(0, 40)} ` : ''}ready?`;
    return `https://wa.me/${this.getNumber()}?text=${encodeURIComponent(message)}`;
  },

  /** A customer asks to cancel or change an order that is not finished. */
  buildOrderHelpUrl(order) {
    const message = `Hi ${config.shop.name}, about my order ${order.id}: I would like to cancel or change it. `;
    return `https://wa.me/${this.getNumber()}?text=${encodeURIComponent(message)}`;
  },

  /** No number: the customer picks who gets it. */
  buildShareUrl({ text, url }) {
    return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
  },

  // For a search the website could not answer
  buildSearchRequestUrl(query) {
    const message = `Hi, I searched your website for "${String(query).slice(0, 100)}" and did not find it. Can you help?`;
    return `https://wa.me/${this.getNumber()}?text=${encodeURIComponent(message)}`;
  },

  // Open WhatsApp URL safely without blocking alerts
  open(url) {
    const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
    if (isMobile) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => showToast('WhatsApp link opened and copied to clipboard.', 'success'),
        () => showToast('WhatsApp chat opened in a new tab.', 'info')
      );
    }
  },

  // Quick enquire button
  async enquire(product) {
    const url = await this.buildProductEnquiryUrl(product);
    this.open(url);
  },

  buildPhotoRequestUrl(product) {
    const message = `Hi, I'm interested in the ${product.name} (${product.slug}). Price: ₹${product.price}. Could you send me real photos of it?`;
    return `https://wa.me/${this.getNumber()}?text=${encodeURIComponent(message)}`;
  },

  // For products without a photo on the site
  askForPhotos(product) {
    this.open(this.buildPhotoRequestUrl(product));
  },

  // Booking form submit handler
  async handleBookingSubmit(formData) {
    const url = await this.buildServiceBookingUrl(formData);
    this.open(url);
    showToast('Service booking prepared for WhatsApp!', 'success');
    return url;
  },

  // Contact form submit handler
  async handleContactSubmit(formData) {
    const url = await this.buildContactUrl(formData);
    this.open(url);
    showToast('Your message is ready to send via WhatsApp!', 'success');
    return url;
  },
};
