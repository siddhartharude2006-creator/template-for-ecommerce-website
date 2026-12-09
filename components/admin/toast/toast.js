/**
 * Non-blocking toast notification component (.c-admin-toast)
 */

function getContainer() {
  let container = document.getElementById('admin-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'admin-toast-container';
    container.className = 'c-admin-toasts';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
  return container;
}

export function showToast(message, type = 'info', durationMs = 3500) {
  const container = getContainer();
  const toast = document.createElement('div');
  toast.className = `c-admin-toast c-admin-toast--${type}`;
  toast.setAttribute('role', 'status');

  const text = document.createElement('span');
  text.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '×';
  closeBtn.setAttribute('aria-label', 'Dismiss message');
  closeBtn.style.cssText = 'background:transparent;border:none;color:inherit;font-size:18px;cursor:pointer;line-height:1;';
  closeBtn.addEventListener('click', () => toast.remove());

  toast.append(text, closeBtn);
  container.appendChild(toast);

  if (durationMs > 0) {
    setTimeout(() => toast.remove(), durationMs);
  }
}
