/**
 * Form validation and submission module
 */

// Validation rules
const rules = {
  required: (value) => {
    if (!value || (typeof value === 'string' && !value.trim())) {
      return 'This field is required';
    }
    return null;
  },
  email: (value) => {
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Invalid email format';
    }
    return null;
  },
  phone: (value) => {
    if (value && !/^\+?(00)?(91)?0?[6-9]\d{9}$/.test(value.replace(/[\s()-]/g, ''))) {
      return 'Invalid Indian phone number';
    }
    return null;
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

// Show toast notification
export function showToast(message, type = 'info', duration = 3000) {
  // Create toast element
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-lg text-white z-50 transition-opacity duration-300`;
  
  const bgColors = {
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
  };
  
  toast.style.backgroundColor = bgColors[type] || bgColors.info;
  toast.textContent = message;
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(20px)';
  
  document.body.appendChild(toast);
  
  // Animate in
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  });
  
  // Animate out and remove
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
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
