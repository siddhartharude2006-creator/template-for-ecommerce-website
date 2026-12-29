/**
 * Motion / visual-effects service (presentation only).
 * Effects modelled on the reference storefront:
 *  - 3D pointer tilt on cards     → .c-product-card, [data-tilt]
 *  - Scroll reveal (fade-up)      → [data-reveal], [data-reveal-stagger] (children)
 *  - Count-up numbers             → [data-count="123"] (+ data-count-suffix)
 *  - Click ripple on buttons      → .btn, .c-btn, [data-ripple]
 *  - Add-to-cart celebration      → [data-add-to-cart] (plays inside the cart drawer)
 *  - Pause endless loops off-screen → [data-fx-loop]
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
  initLoopPausing();
  initCartCelebration();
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
    // threshold 0: on phones the card grids are many screens tall, so asking
    // for a share of their height could leave them hidden for too long.
    { rootMargin: '0px 0px -8% 0px', threshold: 0 }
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

/* ---------- Pause endless loops while off screen ---------- */
function initLoopPausing() {
  const loops = document.querySelectorAll('[data-fx-loop]');
  if (!loops.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-fx-paused', !e.isIntersecting));
  });
  loops.forEach((el) => io.observe(el));
}

/* ---------- Add-to-cart celebration ----------
 * cart.add() announces success by firing cart:updated and then cart:toggle,
 * which opens the drawer. We only listen: a click on an add button arms the
 * effect, and it plays once the drawer is open (its top layer hides the page). */
const BURST_HUES = ['hue-laptop', 'hue-accessory', 'hue-service', 'hue-people'];
const BURST_PIECES = 16;
const ARMED_MS = 4000;

function initCartCelebration() {
  let armed = null;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-add-to-cart]');
    if (btn && !btn.disabled) armed = { slug: btn.dataset.addToCart, at: Date.now(), updated: false };
  });
  window.addEventListener('cart:updated', () => {
    if (armed) armed.updated = true;
  });
  window.addEventListener('cart:toggle', () => {
    const add = armed;
    armed = null;
    if (!add?.updated || Date.now() - add.at > ARMED_MS || reduceMotion.matches) return;
    requestAnimationFrame(() => celebrate(add.slug));
  });
}

function celebrate(slug) {
  const drawer = document.querySelector('[data-component="cart-drawer"]');
  if (!drawer?.open) return;

  const row = [...drawer.querySelectorAll('.c-cart-drawer__item')].find((el) => el.dataset.slug === slug);
  row?.classList.add('fx-pop');

  const burst = document.createElement('span');
  burst.className = 'fx-burst';
  burst.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < BURST_PIECES; i++) {
    const piece = document.createElement('i');
    const angle = (i / BURST_PIECES) * Math.PI * 2;
    const reach = 90 + (i % 4) * 28;
    piece.className = BURST_HUES[i % BURST_HUES.length];
    piece.style.setProperty('--dx', `${Math.round(Math.cos(angle) * reach)}px`);
    piece.style.setProperty('--dy', `${Math.round(Math.sin(angle) * reach + 50)}px`);
    piece.style.setProperty('--turn', `${(i % 2 ? 1 : -1) * (120 + i * 20)}deg`);
    burst.appendChild(piece);
  }
  drawer.appendChild(burst);
  setTimeout(() => burst.remove(), 1100);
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
    dot.addEventListener(
      'animationend',
      () => {
        dot.remove();
        // The class clips the button; left on, it cut off the count badges.
        if (!btn.querySelector('.fx-ripple')) btn.classList.remove('fx-has-ripple');
      },
      { once: true }
    );
  });
}
