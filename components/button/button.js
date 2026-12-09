/**
 * Button Component JavaScript
 * Handles loading states and click events
 */

export function initButton(root = document) {
  const buttons = root.querySelectorAll('[data-component="button"]');

  buttons.forEach(button => {
    button.addEventListener('click', function handleClick(e) {
      if (this.classList.contains('c-button--loading')) {
        e.preventDefault();
        return;
      }

      if (this.dataset.loading) {
        this.classList.add('c-button--loading');
        this.disabled = true;

        if (this.dataset.loadingTimeout) {
          setTimeout(() => {
            this.classList.remove('c-button--loading');
            this.disabled = false;
          }, parseInt(this.dataset.loadingTimeout, 10));
        }
      }
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initButton());
} else {
  initButton();
}

export default { initButton };
