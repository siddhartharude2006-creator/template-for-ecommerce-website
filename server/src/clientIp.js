/**
 * Gives Express the visitor's real IP address inside a Netlify Function.
 *
 * Used by netlify/functions/api.mjs as serverless-http's `request` hook.
 * serverless-http sets req.ip from an AWS field Netlify doesn't send, so
 * req.ip was undefined and the login lockout treated every visitor as the
 * same person: five wrong passwords from anyone locked the owner out too.
 * Netlify's edge sets this header itself, so visitors can't fake it (unlike
 * the start of X-Forwarded-For).
 */
export function applyClientIp(req, event) {
  const ip = event?.headers?.['x-nf-client-connection-ip'];
  if (ip) req.ip = ip;
}
