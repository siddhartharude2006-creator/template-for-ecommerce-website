/**
 * Tells the shop when a page breaks in a customer's browser, so the owner
 * sees it under Admin → Dashboard → Website Health instead of losing the sale
 * silently. Live mode only; started by main.js and the admin shell.
 *
 * Sent: the error text, the page (without anything after "?") and the script
 * position. Never form contents; the server scrubs the text again
 * (server/src/problems.js).
 */
import { apiClient, isBackendConfigured } from './apiClient.js';

const MAX_PER_PAGE = 5;
// Not faults in the shop: hidden third-party errors, harmless browser notices, and lost connections.
const NOISE = /^(Script error\.?|ResizeObserver loop.*|(TypeError: )?(Failed to fetch|Load failed|NetworkError when attempting.*|cancelled)|AbortError.*)$/i;

/** The report to send, or null when the error isn't the shop's. Pure, so Node tests can use it. */
export function buildReport({ error, message, source = '', line = 0, column = 0 }, { origin, page }) {
  const name = error?.name && !String(message || '').includes(error.name) ? `${error.name}: ` : '';
  const text = String(message || error?.message || error || '').replace(/^Uncaught (\(in promise\) )?/, '');
  const full = `${name}${text}`.trim();
  // Answers from our own API (sold out, wrong PIN, no connection) are shown to the customer already.
  if (!text || NOISE.test(full) || NOISE.test(text) || error?.status || typeof error?.code === 'string') return null;
  const position = source ? null : /((?:https?|[a-z-]+extension):\/\/[^\s()]+?):(\d+):(\d+)/.exec(error?.stack || '');
  const file = source || position?.[1] || '';
  if (file && !file.startsWith(`${origin}/`)) return null; // a browser extension or another site's script
  return {
    message: full.slice(0, 500),
    page,
    source: file.split(/[?#]/)[0],
    line: line || Number(position?.[2]) || 0,
    column: column || Number(position?.[3]) || 0,
  };
}

const sent = new Set();

export function reportProblem(details) {
  if (!isBackendConfigured() || sent.size >= MAX_PER_PAGE) return;
  const report = buildReport(details, { origin: window.location.origin, page: window.location.pathname });
  if (!report || sent.has(report.message)) return;
  sent.add(report.message);
  apiClient.reportProblem(report);
}

export function initProblemReporter() {
  window.addEventListener('error', (e) => {
    // Only script errors; a photo that fails to load has no message.
    if (e.message) reportProblem({ error: e.error, message: e.message, source: e.filename, line: e.lineno, column: e.colno });
  });
  window.addEventListener('unhandledrejection', (e) => reportProblem({ error: e.reason }));
}
