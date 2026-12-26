import { escapeHtml } from '../../../services/utils.js';

/**
 * Accessible modal & confirmation dialog helpers (.c-admin-modal)
 */

export function openModal({ title, bodyHtml, footerHtml = '', onMount }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'c-admin-modal';
  dialog.setAttribute('aria-modal', 'true');

  dialog.innerHTML = `
    <div class="c-admin-modal__head">
      <h2 class="heading-3 m-0">${escapeHtml(title)}</h2>
      <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-modal-close aria-label="Close dialog">Close</button>
    </div>
    <div class="c-admin-modal__body">${bodyHtml}</div>
    ${footerHtml ? `<div class="c-admin-modal__foot">${footerHtml}</div>` : ''}
  `;

  document.body.appendChild(dialog);

  const close = () => {
    if (dialog.open) dialog.close();
    dialog.remove();
  };

  dialog.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', close);
  });

  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });

  dialog.showModal();
  onMount?.(dialog, close);
  return { dialog, close };
}

export function openConfirmDialog({
  title = 'Please Confirm',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
}) {
  return openModal({
    title,
    bodyHtml: `<p class="text-base m-0">${escapeHtml(message)}</p>`,
    footerHtml: `
      <button type="button" class="c-admin-btn c-admin-btn--outline" data-modal-close>${escapeHtml(cancelLabel)}</button>
      <button type="button" class="c-admin-btn ${danger ? 'c-admin-btn--danger' : 'c-admin-btn--primary'}" data-confirm-ok>${escapeHtml(confirmLabel)}</button>
    `,
    onMount: (dialog, close) => {
      const okBtn = dialog.querySelector('[data-confirm-ok]');
      okBtn?.addEventListener('click', async () => {
        okBtn.disabled = true;
        okBtn.textContent = 'Working...';
        try {
          await onConfirm?.();
          close();
        } finally {
          okBtn.disabled = false;
        }
      });
    },
  });
}
