import { hashPassword } from './admin/auth.js';
import { validators } from './forms.js';

const USERS_KEY = 'laptop-shop-users';
const SESSION_KEY = 'laptop-shop-user-session';

function readUsers() {
  try {
    const raw = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export const customerAuth = {
  getCurrentUser() {
    try {
      const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (!session || !session.email || (session.expiresAt && session.expiresAt < Date.now())) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return session;
    } catch {
      return null;
    }
  },

  async register({ name, email, phone, password }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const rawPassword = String(password || '');

    if (!cleanName) throw new Error('Full name is required.');
    const emailErr = validators.email(cleanEmail);
    if (!cleanEmail || emailErr) throw new Error(emailErr || 'Valid email is required.');
    if (cleanPhone) {
      const phoneErr = validators.phone(cleanPhone);
      if (phoneErr) throw new Error(phoneErr);
    }
    if (rawPassword.length < 8 || !/[A-Za-z]/.test(rawPassword) || !/\d/.test(rawPassword)) {
      throw new Error('Password must be at least 8 characters and include letters and numbers.');
    }

    const users = readUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const passwordHash = await hashPassword(rawPassword);
    const user = {
      id: `USR-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      address: '',
      pinCode: '',
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    writeUsers(users);

    return this._startSession(user);
  },

  async login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');
    if (!cleanEmail || !rawPassword) {
      throw new Error('Email and password are required.');
    }
    const users = readUsers();
    const user = users.find((u) => u.email === cleanEmail);
    if (!user) {
      throw new Error('Invalid email or password.');
    }
    const candidateHash = await hashPassword(rawPassword);
    if (candidateHash !== user.passwordHash) {
      throw new Error('Invalid email or password.');
    }
    return this._startSession(user);
  },

  updateProfile({ name, phone, address, pinCode }) {
    const session = this.getCurrentUser();
    if (!session) throw new Error('Please sign in first.');
    const users = readUsers();
    const idx = users.findIndex((u) => u.email === session.email);
    if (idx === -1) throw new Error('Account not found.');

    users[idx] = {
      ...users[idx],
      name: String(name || users[idx].name).trim(),
      phone: String(phone || '').trim(),
      address: String(address || '').trim(),
      pinCode: String(pinCode || '').trim(),
    };
    writeUsers(users);
    return this._startSession(users[idx]);
  },

  logout() {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new CustomEvent('auth:changed'));
  },

  _startSession(user) {
    const session = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      address: user.address || '',
      pinCode: user.pinCode || '',
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    window.dispatchEvent(new CustomEvent('auth:changed'));
    return session;
  },
};
