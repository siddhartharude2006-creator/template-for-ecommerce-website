/**
 * What is wrong with a typed value, in plain words. Each check returns a
 * sentence, or null when the value is fine.
 */

const text = (value) => String(value ?? '').trim();

export const required = (message) => (value) => (text(value) ? null : message);

export function phoneProblem(value) {
  const typed = text(value);
  if (!typed) return 'Enter your 10-digit mobile number.';
  const compact = typed.replace(/[\s()-]/g, '');
  if (/^\+?(00)?(91)?0?[6-9]\d{9}$/.test(compact)) return null;
  if (!/^\+?\d+$/.test(compact)) return 'Use digits only, for example 98765 43210.';
  let digits = compact.replace(/^\+/, '');
  // Take off the country code and leading zero before counting.
  if (/^(\+|00)/.test(compact) || digits.length > 10) digits = digits.replace(/^(00)?91/, '');
  digits = digits.replace(/^0/, '');
  if (digits.length !== 10) return `A mobile number has 10 digits; this one has ${digits.length}.`;
  return 'An Indian mobile number starts with 6, 7, 8 or 9.';
}

export function emailProblem(value) {
  const typed = text(value);
  if (!typed) return 'Enter your email address.';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed)) return null;
  if (/\s/.test(typed)) return 'An email address has no spaces.';
  if (!typed.includes('@')) return 'The email address is missing the @, for example name@example.com.';
  return 'Check the part after the @, for example @gmail.com.';
}

export function passwordProblem(value) {
  const typed = String(value ?? '');
  if (!typed) return 'Choose a password: at least 8 characters, with letters and numbers.';
  if (typed.length < 8) return `Use at least 8 characters; this has ${typed.length}.`;
  if (!/[A-Za-z]/.test(typed) || !/\d/.test(typed)) return 'Use both letters and numbers.';
  return null;
}

export function pinProblem(value) {
  const typed = text(value);
  if (/^[1-9]\d{5}$/.test(typed)) return null;
  if (!typed) return 'Enter your 6-digit PIN code.';
  if (/^\d+$/.test(typed) && typed.length !== 6) return `A PIN code has 6 digits; this one has ${typed.length}.`;
  return 'Enter a 6-digit PIN code, for example 411001.';
}

/** Empty is fine; anything else has to pass `check`. */
export const optional = (check) => (value) => (text(value) ? check(value) : null);

/** Number fields of the admin product form. */
export const numberProblem =
  (message, { whole = false, max = Infinity, emptyOk = false } = {}) =>
  (value) => {
    const typed = String(value ?? '').trim();
    if (!typed) return emptyOk ? null : message;
    const number = Number(typed);
    const ok = number >= 0 && number <= max && (!whole || Number.isInteger(number));
    return ok ? null : message;
  };
