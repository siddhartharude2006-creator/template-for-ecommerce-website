/** Wording for Admin → Settings → Recent Sign-Ins, and the authenticator link. Pure, so Node tests can import it. */

const RESULTS = {
  success: ['Signed in', 'ok'],
  wrong_password: ['Wrong password', 'warn'],
  // The dangerous ones: whoever this was knows the password.
  no_code: ['Right password, no code entered', 'danger'],
  wrong_code: ['Right password, wrong code', 'danger'],
};

export function describeSignIn({ at, result, network, device }) {
  const [text, tone] = RESULTS[result] || ['Failed attempt', 'warn'];
  const when = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
  return { text, tone, detail: [when, device, network && `network ${network}`].filter(Boolean).join(' · ') };
}

/** Opens an authenticator app with the key filled in, when tapped on the phone that has the app. */
export function otpauthUrl(secret, shopName) {
  const issuer = `${shopName || 'Shop'} Admin`;
  return `otpauth://totp/${encodeURIComponent(issuer)}:owner?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
}
