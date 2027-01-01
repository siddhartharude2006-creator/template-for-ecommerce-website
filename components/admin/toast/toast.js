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

/**
 * `action`: { label, onClick } adds a button such as Undo. The message then
 * stays at least 12 seconds, and as long as the pointer or keyboard is on it.
 * Always offer the same step elsewhere on the page too.
 */
export function showToast(message, type = 'info', durationMs = 3500, action = null) {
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

  toast.append(text);
  if (action) {
    // Only the newest step can be undone: an older Undo could act on an order that has changed again.
    container.querySelectorAll('.c-admin-toast__action').forEach((btn) => btn.closest('.c-admin-toast').remove());
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'c-admin-toast__action';
    actionBtn.textContent = action.label;
    actionBtn.addEventListener('click', () => {
      toast.remove();
      action.onClick();
    });
    toast.append(actionBtn);
  }
  toast.append(closeBtn);
  container.appendChild(toast);

  if (durationMs > 0) {
    const leave = () => {
      if (action && toast.matches(':hover, :focus-within')) setTimeout(leave, 1000);
      else toast.remove();
    };
    setTimeout(leave, action ? Math.max(durationMs, 12000) : durationMs);
  }
  return toast;
}
