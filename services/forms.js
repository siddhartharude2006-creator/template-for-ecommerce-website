/**
 * Form validation and submission module
 */
import { emailProblem, phoneProblem } from './fieldChecks.js';

// Validation rules
const rules = {
  required: (value) => {
    if (!value || (typeof value === 'string' && !value.trim())) {
      return 'This field is required';
    }
    return null;
  },
  email: (value) => {
    return value ? emailProblem(value) : null;
  },
  phone: (value) => {
    return value ? phoneProblem(value) : null;
  },
  minLength: (min) => (value) => {
    if (value && value.length < min) {
      return `Must be at least ${min} characters`;
    }
    return null;
  },
  maxLength: (max) => (value) => {
    if (value && value.length > max) {
      return `Must not exceed ${max} characters`;
    }
    return null;
  },
  pattern: (regex, message) => (value) => {
    if (value && !regex.test(value)) {
      return message || 'Invalid format';
    }
    return null;
  },
};

// Validate a form object against rules
export function validateForm(formData, validationRules) {
  const errors = {};
  let isValid = true;

  for (const [field, fieldRules] of Object.entries(validationRules)) {
    const value = formData[field];
    for (const rule of fieldRules) {
      const error = rule(value);
      if (error) {
        errors[field] = error;
        isValid = false;
        break; // Stop at first error for this field
      }
    }
  }

  return { isValid, errors };
}

// Submit form data to endpoint
export async function submitForm(endpoint, data, options = {}) {
  const defaultOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  };

  const fetchOptions = { ...defaultOptions, ...options };

  try {
    const response = await fetch(endpoint, fetchOptions);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Form submission error:', error);
    throw error;
  }
}

// Messages that appear for a few seconds. Errors and warnings stay longer and
// are read out at once; the rest wait for the screen reader to finish.
const MAX_TOASTS = 3;
let region = null;

/** Build the live regions early: screen readers only announce changes to ones that already exist. */
export function initToasts() {
  if (region?.isConnected) return region;
  region = document.createElement('div');
  region.className = 'c-toast-region';
  for (const role of ['alert', 'status']) {
    const list = document.createElement('div');
    list.className = 'c-toast-region__list';
    list.setAttribute('role', role);
    // Without this a screen reader repeats every message still on screen.
    list.setAttribute('aria-atomic', 'false');
    region.appendChild(list);
  }
  document.body.appendChild(region);
  return region;
}

/** An open dialog (the cart) covers the page, so messages have to be inside it. */
function placeRegion() {
  const host = initToasts();
  const dialog = document.querySelector('dialog[open]');
  const parent = dialog || document.body;
  if (host.parentElement !== parent) {
    parent.appendChild(host);
    dialog?.addEventListener('close', () => document.body.appendChild(host), { once: true });
  }
  return host;
}

export function showToast(message, type = 'info', duration) {
  const urgent = type === 'error' || type === 'warning';
  const host = placeRegion();
  const list = host.querySelector(`[role="${urgent ? 'alert' : 'status'}"]`);

  const toast = document.createElement('div');
  toast.className = `c-toast c-toast--${type}`;
  const text = document.createElement('span');
  text.textContent = message;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'c-toast__close';
  close.setAttribute('aria-label', 'Dismiss message');
  close.textContent = '×';
  close.addEventListener('click', () => toast.remove());
  toast.append(text, close);

  // Pressing "+" again should not stack the same sentence.
  [...host.querySelectorAll('.c-toast')].find((t) => t.firstChild.textContent === message)?.remove();
  const open = host.querySelectorAll('.c-toast');
  if (open.length >= MAX_TOASTS) open[0].remove();
  list.appendChild(toast);

  setTimeout(() => toast.remove(), duration ?? (urgent ? 7000 : 4000));
}

// Validation helpers
export const validators = {
  required: rules.required,
  email: rules.email,
  phone: rules.phone,
  minLength: (min) => rules.minLength(min),
  maxLength: (max) => rules.maxLength(max),
  pattern: (regex, message) => rules.pattern(regex, message),
};
