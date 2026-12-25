/**
 * Admin → Settings → Two-Step Sign-In and Recent Sign-Ins (live mode only).
 * The setup key is shown once and never saved in the browser. The owner has to
 * pass a test code before the "switch it on" step appears, and the value to
 * save carries check characters, so a mistyped key can't lock them out.
 */
import { apiClient } from '../../apiClient.js';
import { config } from '../../config.js';
import { escapeHtml } from '../../utils.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { describeSignIn, otpauthUrl } from '../signInText.js';

const STATUS = {
  on: 'On. Signing in needs your password and a code from your authenticator app.',
  off: 'Off. Turn it on so that a leaked password is not enough to get into your shop.',
  invalid:
    'Off, because the ADMIN_TOTP_SECRET value where your site is hosted is mistyped or incomplete. Copy it again, or create a new key below and replace it.',
};

const byId = (id) => document.getElementById(id);

async function showSignIns() {
  const list = byId('signins-list');
  try {
    const rows = await apiClient.listSignIns();
    list.innerHTML = rows.length
      ? rows
          .map((row) => {
            const { text, detail, tone } = describeSignIn(row);
            return `<li class="c-admin-signins__item"><span class="c-admin-badge c-admin-badge--${tone}">${escapeHtml(text)}</span> <span>${escapeHtml(detail)}</span></li>`;
          })
          .join('')
      : '<li>Nothing recorded yet.</li>';
  } catch {
    list.innerHTML = '<li>Could not load the sign-in history.</li>';
  }
}

export async function initSignInSecurity() {
  const panel = byId('signin-security-panel');
  if (!panel) return;
  panel.hidden = false;
  let secret = '';
  let setting = '';

  byId('twofactor-start').addEventListener('click', async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    try {
      ({ secret, setting } = await apiClient.newTwoFactorKey());
      byId('twofactor-key').textContent = secret.match(/.{1,4}/g).join(' ');
      byId('twofactor-setting').textContent = setting;
      byId('twofactor-link').href = otpauthUrl(secret, config.shop.name);
      byId('twofactor-steps').hidden = false;
      byId('twofactor-finish').hidden = true;
      byId('twofactor-result').textContent = '';
      button.textContent = 'Create a Different Key';
    } catch (err) {
      showToast(err.message || 'Could not create a key.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied.', 'success');
    } catch {
      showToast('Could not copy. Please select the text and copy it.', 'error');
    }
  };
  byId('twofactor-copy').addEventListener('click', () => copy(secret));
  byId('twofactor-copy-setting').addEventListener('click', () => copy(setting));

  byId('twofactor-test-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const result = byId('twofactor-result');
    try {
      const { ok } = await apiClient.testTwoFactorCode(secret, byId('twofactor-code').value);
      result.textContent = ok
        ? 'The code is right. One step left.'
        : 'That code does not match. Check the key in the app, and that your phone sets its time automatically.';
      result.className = `text-sm mt-2 mb-0 ${ok ? 'text-success' : 'text-error'}`;
      if (ok) byId('twofactor-finish').hidden = false;
    } catch (err) {
      result.textContent = err.message || 'Could not test the code.';
      result.className = 'text-sm mt-2 mb-0 text-error';
    }
  });

  showSignIns();
  try {
    const { twoFactor } = await apiClient.getSignInStatus();
    byId('twofactor-status').textContent = STATUS[twoFactor] || STATUS.off;
    byId('twofactor-setup').hidden = twoFactor === 'on';
  } catch {
    byId('twofactor-status').textContent = 'Could not check this right now. Please reload the page.';
  }
}
