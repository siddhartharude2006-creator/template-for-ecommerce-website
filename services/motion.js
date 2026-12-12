/**
 * Motion / visual-effects service (presentation only).
 * Effects modelled on the reference storefront:
 *  - 3D pointer tilt on cards     → .c-product-card, [data-tilt]
 *  - Scroll reveal (fade-up)      → [data-reveal], [data-reveal-stagger] (children)
 *  - Count-up numbers             → [data-count="123"] (+ data-count-suffix)
 *  - Click ripple on buttons      → .btn, .c-btn, [data-ripple]
 * Everything uses event delegation so cards rendered later by catalog.js
 * get the effects too. All of it is skipped under prefers-reduced-motion.
 */

const TILT_SELECTOR = '.c-product-card, [data-tilt]';
const RIPPLE_SELECTOR = '.btn, .c-btn, [data-ripple]';
const MAX_TILT = 6; // degrees, matches the reference (≈ ±6°)

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

let initialised = false;

export function initMotion() {
  if (initialised) return;
  initialised = true;

  document.documentElement.classList.add('fx-ready');
  initTilt();
  initReveal();
  initRipple();
}

/* ---------- 3D tilt ---------- */
function initTilt() {
  let active = null;
  let frame = 0;
  let pending = null;

  const apply = () => {
    frame = 0;
    if (!active || !pending) return;
    const r = active.getBoundingClientRect();
    const nx = (pending.x - r.left) / r.width - 0.5;
    const ny = (pending.y - r.top) / r.height - 0.5;
    active.style.setProperty('--fx-rx', `${(-ny * MAX_TILT * 2).toFixed(2)}deg`);
    active.style.setProperty('--fx-ry', `${(nx * MAX_TILT * 2).toFixed(2)}deg`);
    active.style.setProperty('--fx-gx', `${((nx + 0.5) * 100).toFixed(1)}%`);
    active.style.setProperty('--fx-gy', `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const reset = (el) => {
    el.classList.remove('is-tilting');
    el.style.removeProperty('--fx-rx');
    el.style.removeProperty('--fx-ry');
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      if (reduceMotion.matches || !finePointer.matches || e.pointerType !== 'mouse') return;
      const el = e.target.closest?.(TILT_SELECTOR);
      if (el !== active) {
        if (active) reset(active);
        active = el;
        if (active) active.classList.add('is-tilting');
      }
      if (!active) return;
      pending = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(apply);
    },
    { passive: true }
  );

  document.documentElement.addEventListener('pointerleave', () => {
    if (active) reset(active);
    active = null;
  });
}

/* ---------- Scroll reveal + count-up ---------- */
let revealObserver = null;

function initReveal() {
  const targets = document.querySelectorAll('[data-reveal], [data-reveal-stagger], [data-count]');
  if (!targets.length) return;

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    targets.forEach((el) => {
      el.classList.add('is-revealed');
      if (el.dataset.count) setCount(el, Number(el.dataset.count));
    });
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        revealObserver.unobserve(el);
        if (el.hasAttribute('data-reveal-stagger')) {
          [...el.children].forEach((child, i) => child.style.setProperty('--fx-i', String(Math.min(i, 8))));
        }
        el.classList.add('is-revealed');
        if (el.dataset.count) countUp(el);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );

  targets.forEach((el) => revealObserver.observe(el));
}

function setCount(el, value) {
  el.textContent = `${Math.round(value).toLocaleString('en-IN')}${el.dataset.countSuffix || ''}`;
}

function countUp(el) {
  const end = Number(el.dataset.count);
  if (!Number.isFinite(end)) return;
  const duration = 1400;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    setCount(el, end * (1 - Math.pow(1 - t, 3))); // ease-out cubic
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Set a counter's target after data loads; animates if it is already on screen. */
export function setCounter(el, value) {
  if (!el) return;
  el.dataset.count = String(value);
  if (reduceMotion.matches) setCount(el, value);
  else if (el.classList.contains('is-revealed')) countUp(el);
}

/* ---------- Click ripple ---------- */
function initRipple() {
  document.addEventListener('pointerdown', (e) => {
    if (reduceMotion.matches) return;
    const btn = e.target.closest?.(RIPPLE_SELECTOR);
    if (!btn || btn.disabled) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height);
    const dot = document.createElement('span');
    dot.className = 'fx-ripple';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${e.clientX - r.left - size / 2}px`;
    dot.style.top = `${e.clientY - r.top - size / 2}px`;
    btn.classList.add('fx-has-ripple');
    btn.appendChild(dot);
    dot.addEventListener('animationend', () => dot.remove(), { once: true });
  });
}
