/**
 * Coming Back to (or reloading) a product list returns the customer to the card they were at.
 * The lists are built by JavaScript after the page loads, so the browser's own
 * scroll memory finds an empty page and leaves them at the top.
 */
const key = () => `list-position:${window.location.pathname}${window.location.search}`;
const cards = () => [...document.querySelectorAll('[data-product-slug]')];

export function rememberPosition() {
  window.addEventListener('pagehide', () => {
    const card = window.scrollY > 0 && cards().find((el) => el.getBoundingClientRect().bottom > 0);
    try {
      if (card) sessionStorage.setItem(key(), JSON.stringify({ slug: card.dataset.productSlug, top: card.getBoundingClientRect().top }));
      else sessionStorage.removeItem(key());
    } catch {
      // Storage blocked or full: Back then starts at the top, as before.
    }
  });
}

/** True once the customer has moved the page themselves; it must not jump then. */
let moved = false;
for (const type of ['wheel', 'touchstart', 'keydown', 'mousedown']) {
  globalThis.addEventListener?.(type, () => { moved = true; }, { once: true, passive: true });
}

/** Call when the products are on the page. */
export function restorePosition() {
  if (moved || !['back_forward', 'reload'].includes(performance.getEntriesByType('navigation')[0]?.type)) return;
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(key()));
  } catch {
    return;
  }
  const card = saved && cards().find((el) => el.dataset.productSlug === saved.slug);
  if (!card) return;
  const settle = () => window.scrollBy({ top: card.getBoundingClientRect().top - saved.top, behavior: 'instant' });
  settle();
  // Cards near the new position get their real height only now.
  requestAnimationFrame(() => requestAnimationFrame(settle));
}
