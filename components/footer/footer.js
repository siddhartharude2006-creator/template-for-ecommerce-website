/**
 * Footer Component JavaScript
 * Handles dynamic year and contact link updates
 */

import { config } from '../../services/config.js';

export function initFooter(root = document) {
  const footer = root.querySelector('[data-component="footer"]');
  if (!footer || footer.dataset.initialized === 'true') return;
  footer.dataset.initialized = 'true';

  updateYear();
  updateContactLinks();
}

function updateYear() {
  const yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

function updateContactLinks() {
  // Update WhatsApp links
  const whatsappLinks = document.querySelectorAll('a[href*="wa.me"]');
  whatsappLinks.forEach(link => {
    if (link.href.includes('[WhatsApp Number]')) {
      const cleanNumber = config.shop.whatsapp.replace(/\D/g, '');
      link.href = `https://wa.me/${cleanNumber}`;
    }
  });

  // Update phone links
  const phoneLinks = document.querySelectorAll('a[href^="tel:"]');
  phoneLinks.forEach(link => {
    if (link.href.includes('[Phone Number]')) {
      link.href = `tel:${config.shop.phone}`;
    }
  });

  // Update maps link
  const mapsLinks = document.querySelectorAll('a[href="[Maps Link]"]');
  mapsLinks.forEach(link => {
    link.href = config.shop.mapsLink;
  });

  // Update social links — hide unconfigured '#' placeholders to avoid dead links
  const socialContainer = document.querySelector('.c-footer__social');
  const socialLinks = document.querySelectorAll('.c-footer__social-link');
  let visibleSocial = 0;
  socialLinks.forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (href.includes('[Facebook Page URL]')) {
      link.setAttribute('href', config.social?.facebook || '');
    } else if (href.includes('[Instagram URL]')) {
      link.setAttribute('href', config.social?.instagram || '');
    } else if (href.includes('[Twitter URL]')) {
      link.setAttribute('href', config.social?.twitter || '');
    } else if (href.includes('[YouTube Channel URL]')) {
      link.setAttribute('href', config.social?.youtube || '');
    }
    const finalHref = link.getAttribute('href') || '';
    if (!finalHref || finalHref === '#') {
      link.hidden = true;
    } else {
      visibleSocial += 1;
    }
  });
  if (socialContainer && visibleSocial === 0) {
    socialContainer.hidden = true;
  }

  // Update address text
  const addressLines = document.querySelectorAll('.c-footer__address-line span');
  addressLines.forEach(span => {
    if (span.textContent.includes('[Shop Address]')) {
      span.textContent = `${config.shop.address}, ${config.shop.city}`;
    }
  });

  // Update hours
  const hoursElements = document.querySelectorAll('.c-footer__hours span');
  hoursElements.forEach(el => {
    if (el.textContent.includes('9AM-8PM')) {
      el.textContent = `Mon-Sat: ${config.shop.hours.weekdays} | Sun: ${config.shop.hours.sunday}`;
    }
  });
}

// Auto-init
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initFooter());
} else {
  initFooter();
}