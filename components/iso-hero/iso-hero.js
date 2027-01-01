/**
 * Isometric Hero controller (presentation only — no business logic).
 * - Entrance: adds .is-ready on the next frame (CSS runs the staggered intro).
 * - Pointer tilt: eases --tilt-x / --tilt-y; the rAF loop stops once settled.
 * - Scroll parallax: writes --scroll (0..1) while the hero is on screen.
 * - Slides: tablist dots, autoplay (paused on hover/focus/hidden tab), keyboard arrows.
 * - Pause/Play stops the slides and the page's other loops, remembered for the visit.
 *   Picking a slide stops the autoplay.
 * Respects prefers-reduced-motion (no tilt, no parallax, no autoplay).
 */

const MAX_TILT = 7; // degrees
const AUTOPLAY_MS = 6500;
const PAUSED_KEY = 'laptop-shop-motion-paused';

export function initIsoHero(root) {
  if (!root || root.dataset.isoHeroReady) return;
  root.dataset.isoHeroReady = 'true';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const slides = [...root.querySelectorAll('[data-iso-slide]')];
  const dots = [...root.querySelectorAll('[data-iso-dot]')];
  const panels = [...root.querySelectorAll('[data-iso-panel]')];
  const navLinks = [...root.querySelectorAll('[data-iso-nav]')];

  // ---------- Motion state ----------
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let scroll = 0;
  let rafId = 0;
  let visible = true;

  function render() {
    rafId = 0;
    current.x += (target.x - current.x) * 0.08;
    current.y += (target.y - current.y) * 0.08;
    root.style.setProperty('--tilt-x', `${current.x.toFixed(3)}deg`);
    root.style.setProperty('--tilt-y', `${current.y.toFixed(3)}deg`);
    root.style.setProperty('--scroll', scroll.toFixed(4));

    const settled = Math.abs(target.x - current.x) < 0.01 && Math.abs(target.y - current.y) < 0.01;
    if (!settled) schedule();
  }

  function schedule() {
    if (!rafId && visible) rafId = requestAnimationFrame(render);
  }

  function onPointerMove(e) {
    if (reduceMotion.matches || !finePointer.matches) return;
    const r = root.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    target.y = nx * MAX_TILT * 2;
    target.x = -ny * MAX_TILT;
    schedule();
  }

  function onPointerLeave() {
    target.x = 0;
    target.y = 0;
    schedule();
  }

  function onScroll() {
    if (reduceMotion.matches) return;
    const r = root.getBoundingClientRect();
    scroll = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    schedule();
  }

  root.addEventListener('pointermove', onPointerMove, { passive: true });
  root.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  // Pause everything while off-screen
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    root.classList.toggle('is-offscreen', !visible);
    if (visible) {
      onScroll();
      startAutoplay();
    } else {
      stopAutoplay();
    }
  });
  io.observe(root);

  // ---------- Slides ----------
  let index = Math.max(0, slides.findIndex((s) => s.classList.contains('is-active')));
  let timer = 0;
  let hovering = false;
  let picked = false;
  let paused = false;
  try {
    paused = sessionStorage.getItem(PAUSED_KEY) === '1';
  } catch {
    // storage blocked: the choice lasts for this page only
  }
  const pauseBtn = root.querySelector('[data-iso-pause]');

  function showPaused() {
    document.documentElement.classList.toggle('is-motion-paused', paused);
    if (pauseBtn) {
      pauseBtn.textContent = paused ? 'Play' : 'Pause';
      pauseBtn.setAttribute('aria-label', paused ? 'Play animations' : 'Pause animations');
    }
  }

  function goTo(i, { focus = false } = {}) {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, n) => {
      const on = n === index;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', String(!on));
      s.inert = !on;
    });
    dots.forEach((d, n) => {
      const on = n === index;
      d.setAttribute('aria-selected', String(on));
      d.tabIndex = on ? 0 : -1;
      if (on && focus) d.focus();
    });
    const focusKey = slides[index]?.dataset.focus;
    if (focusKey) root.dataset.hue = focusKey; // colour wash follows the category
    panels.forEach((p) => p.classList.toggle('is-focus', p.dataset.isoPanel === focusKey));
    navLinks.forEach((a) => a.classList.toggle('is-current', a.dataset.isoNav === focusKey));
  }

  function startAutoplay() {
    stopAutoplay();
    if (paused || picked || reduceMotion.matches || hovering || document.hidden || !visible || slides.length < 2) return;
    timer = window.setInterval(() => goTo(index + 1), AUTOPLAY_MS);
  }

  function stopAutoplay() {
    window.clearInterval(timer);
    timer = 0;
  }

  dots.forEach((dot, n) => {
    dot.addEventListener('click', () => {
      picked = true;
      stopAutoplay();
      goTo(n);
    });
    dot.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        picked = true;
        goTo(index + (e.key === 'ArrowRight' ? 1 : -1), { focus: true });
      }
    });
  });

  if (pauseBtn) {
    pauseBtn.hidden = false;
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      picked = false;
      try {
        sessionStorage.setItem(PAUSED_KEY, paused ? '1' : '0');
      } catch {
        // storage blocked
      }
      showPaused();
      startAutoplay();
    });
    showPaused();
  }

  root.addEventListener('mouseenter', () => { hovering = true; stopAutoplay(); });
  root.addEventListener('mouseleave', () => { hovering = false; startAutoplay(); });
  root.addEventListener('focusin', stopAutoplay);
  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget)) startAutoplay();
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? stopAutoplay() : startAutoplay()));
  reduceMotion.addEventListener?.('change', () => {
    target.x = target.y = 0;
    scroll = 0;
    schedule();
    startAutoplay();
  });

  goTo(index);
  requestAnimationFrame(() => root.classList.add('is-ready'));
}

document.querySelectorAll('[data-component="iso-hero"]').forEach(initIsoHero);
