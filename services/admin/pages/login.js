import { checkSession, login, isLockedOut, getLockoutRemainingMs } from '../auth.js';

if (checkSession()) {
  window.location.replace('/admin/dashboard.html');
}

const form = document.getElementById('admin-login-form');
const passwordInput = document.getElementById('admin-password');
const toggleBtn = document.getElementById('toggle-login-password');
const errorEl = document.getElementById('login-error');
const noticeEl = document.getElementById('login-notice');
const submitBtn = document.getElementById('login-submit');

toggleBtn?.addEventListener('click', () => {
  if (!passwordInput) return;
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  toggleBtn.textContent = isHidden ? 'Hide' : 'Show';
  toggleBtn.setAttribute('aria-pressed', String(isHidden));
  toggleBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
});

const params = new URLSearchParams(window.location.search);
if (params.get('reason') === 'expired' && noticeEl) {
  noticeEl.textContent = 'Your session timed out for safety. Please sign in again.';
  noticeEl.className = 'mb-4 text-sm text-warning';
  noticeEl.hidden = false;
}

if (isLockedOut() && errorEl) {
  const mins = Math.ceil(getLockoutRemainingMs() / 60000);
  errorEl.textContent = `Too many wrong passwords. Try again in ${mins} minute(s).`;
  errorEl.hidden = false;
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (errorEl) errorEl.hidden = true;

  const password = passwordInput?.value || '';
  if (!password) {
    if (errorEl) {
      errorEl.textContent = 'Please enter your password.';
      errorEl.hidden = false;
    }
    passwordInput?.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in...';

  try {
    await login(password);
    const redirectTo = sessionStorage.getItem('admin_redirect_after_login');
    sessionStorage.removeItem('admin_redirect_after_login');
    window.location.replace(redirectTo || '/admin/dashboard.html');
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message || 'Sign in failed.';
      errorEl.hidden = false;
    }
    passwordInput?.focus();
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign In';
  }
});
