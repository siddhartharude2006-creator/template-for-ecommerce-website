/**
 * Admin → Dashboard → Website Health (live mode only): is the shop working
 * now, and what went wrong in the last 30 days (server/src/problems.js).
 */
import { apiClient } from '../../apiClient.js';
import { escapeHtml } from '../../utils.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { openConfirmDialog } from '../../../components/admin/modal/modal.js';
import { describeHealth, describeProblem } from '../problemText.js';

const SHOWN = 10;
const byId = (id) => document.getElementById(id);

async function showStatus() {
  const el = byId('health-status');
  el.textContent = 'Checking…';
  const health = await apiClient.getHealth().catch((err) => err.data || null);
  const { tone, label, text } = describeHealth(health);
  el.innerHTML = `<span class="c-admin-badge c-admin-badge--${tone}">${escapeHtml(label)}</span> <span>${escapeHtml(text)}</span>`;
}

async function showProblems() {
  const list = byId('health-problems');
  try {
    const problems = await apiClient.listProblems();
    byId('health-clear-btn').hidden = !problems.length;
    const rows = problems.slice(0, SHOWN).map((problem) => {
      const { title, when, recent, details } = describeProblem(problem);
      return `<li class="c-admin-problems__item">
        <p class="m-0"><strong>${escapeHtml(title)}</strong> ${recent ? '<span class="c-admin-badge c-admin-badge--warn">Last 24 hours</span>' : ''}</p>
        <p class="c-admin-page-desc">${escapeHtml(when)}</p>
        <details><summary>Details for your developer</summary><pre class="c-admin-problems__details">${escapeHtml(details)}</pre></details>
      </li>`;
    });
    if (problems.length > SHOWN) rows.push(`<li>and ${problems.length - SHOWN} more</li>`);
    list.innerHTML = rows.join('') || '<li>No problems recorded in the last 30 days.</li>';
  } catch {
    list.innerHTML = '<li>Could not load the list of problems.</li>';
  }
}

export function initSiteHealth() {
  const panel = byId('health-panel');
  if (!panel) return;
  panel.hidden = false;
  const refresh = () => Promise.all([showStatus(), showProblems()]);
  byId('health-check-btn').addEventListener('click', refresh);
  byId('health-clear-btn').addEventListener('click', () =>
    openConfirmDialog({
      title: 'Clear the List?',
      message: 'This removes the recorded problems. If one is not fixed, it appears again the next time it happens.',
      confirmLabel: 'Clear List',
      danger: false,
      onConfirm: async () => {
        try {
          await apiClient.clearProblems();
          await showProblems();
        } catch (err) {
          showToast(err.message || 'Could not clear the list.', 'error');
        }
      },
    })
  );
  refresh();
}
