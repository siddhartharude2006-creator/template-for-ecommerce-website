/**
 * "My details on this device": the name, phone, email, address and PIN a
 * customer keeps in this browser to fill in checkout. Nothing is sent to the
 * shop from here, and there is no password.
 */

const DETAILS_KEY = 'laptop-shop-my-details';
// Other places that hold what the customer typed; "remove" clears these too.
const CHECKOUT_DRAFT_KEY = 'laptop-shop-checkout-draft';
const CHECKED_PIN_KEY = 'laptop-shop-delivery-pin';
// Until January 2027 the site had accounts kept only in the browser, with password hashes.
const OLD_USERS_KEY = 'laptop-shop-users';
const OLD_SESSION_KEY = 'laptop-shop-user-session';

const FIELDS = ['name', 'phone', 'email', 'address', 'pinCode'];

/** Only the known fields, trimmed; null when there is nothing in them. */
function clean(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const details = Object.fromEntries(
    FIELDS.map((f) => [f, ['string', 'number'].includes(typeof raw[f]) ? String(raw[f]).trim() : ''])
  );
  return FIELDS.some((f) => details[f]) ? details : null;
}

/** Null for a missing or damaged value, and when the browser blocks storage. */
function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

/** The signed-in customer of the old accounts, else the newest one registered. */
function oldProfile() {
  const session = readJson(OLD_SESSION_KEY);
  const signedIn = clean(session);
  if (signedIn && !(session.expiresAt < Date.now())) return signedIn;

  const users = readJson(OLD_USERS_KEY);
  const registeredAt = (user) => Date.parse(user.createdAt) || 0;
  const newest = (Array.isArray(users) ? users : [])
    .filter(clean)
    .reduce((best, user) => (best && registeredAt(best) > registeredAt(user) ? best : user), null);
  return clean(newest) || signedIn;
}

function deleteOldAccounts() {
  localStorage.removeItem(OLD_USERS_KEY);
  localStorage.removeItem(OLD_SESSION_KEY);
}

export const customerDetails = {
  /**
   * Carry an old account over and delete its password hash. Runs on every
   * page; never throws. If the new copy can't be written, the old one stays
   * and the next page tries again.
   */
  migrate() {
    try {
      if (localStorage.getItem(OLD_USERS_KEY) === null && localStorage.getItem(OLD_SESSION_KEY) === null) return;
      const profile = clean(readJson(DETAILS_KEY)) ? null : oldProfile();
      if (profile) localStorage.setItem(DETAILS_KEY, JSON.stringify(profile));
      deleteOldAccounts();
    } catch {
      // Storage is full or blocked.
    }
  },

  /** The saved details, or null. */
  get() {
    this.migrate();
    return clean(readJson(DETAILS_KEY)) || oldProfile();
  },

  /** Throws a sentence for the customer when the browser won't keep them. */
  save(details) {
    try {
      localStorage.setItem(DETAILS_KEY, JSON.stringify(clean(details)));
      deleteOldAccounts();
    } catch {
      throw new Error('This browser could not save your details. Its storage may be full or switched off. You can still type them at checkout.');
    }
  },

  /** Forget the details everywhere except in orders. Returns what restore() needs. */
  remove() {
    const removed = { details: this.get() };
    try {
      removed.draft = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
      removed.checkedPin = localStorage.getItem(CHECKED_PIN_KEY);
      localStorage.removeItem(DETAILS_KEY);
      deleteOldAccounts();
      localStorage.removeItem(CHECKED_PIN_KEY);
      sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
    } catch {
      throw new Error('This browser did not let us remove your details. You can remove them by clearing this site\'s data in your browser settings.');
    }
    return removed;
  },

  /** Undo remove(). */
  restore({ details, draft, checkedPin }) {
    this.save(details);
    try {
      if (checkedPin) localStorage.setItem(CHECKED_PIN_KEY, checkedPin);
      if (draft) sessionStorage.setItem(CHECKOUT_DRAFT_KEY, draft);
    } catch {
      // The details themselves are back.
    }
  },
};

/**
 * What to put in the checkout fields. Anything the customer typed wins: first
 * what is in the form now, then the unfinished checkout, then the PIN checked
 * in the cart. Saved details only fill what is still empty.
 */
export function checkoutPrefill({ inForm = {}, draft, checkedPin, details }) {
  const pick = (field, ...rest) => [inForm[field], draft?.[field], ...rest].find((v) => String(v ?? '').trim()) || '';
  return {
    name: pick('name', details?.name),
    phone: pick('phone', details?.phone),
    email: pick('email', details?.email),
    pinCode: pick('pinCode', checkedPin, details?.pinCode),
    city: pick('city'),
    street: pick('street', details?.address),
  };
}
