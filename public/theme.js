/**
 * Light / dark theme for the storefront. A classic script in <head> (not a
 * module), so it has run before the first paint and the page never flashes the
 * wrong theme; a file, not inline, because the Content-Security-Policy blocks
 * inline scripts. Colours: components/theme/theme.css.
 *
 * Switch: any <input type="radio" data-theme-choice value="system|light|dark">.
 */
(function () {
  var KEY = 'laptop-shop-theme';
  var BAR = { light: '#FFFFFF', dark: '#131C31' }; // the header's surface
  var root = document.documentElement;
  var phone = window.matchMedia('(prefers-color-scheme: dark)');
  var choice = 'system';
  var unsaved = false; // storage refused the last choice: keep it for this page

  function read() {
    if (unsaved) return;
    try {
      var saved = localStorage.getItem(KEY);
      choice = saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch (e) { /* storage blocked: keep what was chosen on this page */ }
  }

  function setMeta(name, content) {
    var meta = document.querySelector('meta[name="' + name + '"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = name;
      document.head.appendChild(meta);
    }
    meta.content = content;
  }

  /** Tick the right option in every switch on the page. */
  function sync() {
    var inputs = document.querySelectorAll('input[data-theme-choice]');
    for (var i = 0; i < inputs.length; i += 1) inputs[i].checked = inputs[i].value === choice;
  }

  function apply() {
    var theme = choice === 'system' ? (phone.matches ? 'dark' : 'light') : choice;
    root.setAttribute('data-theme', theme);
    setMeta('color-scheme', theme);
    setMeta('theme-color', BAR[theme]);
    sync();
  }

  function reload() {
    read();
    apply();
  }

  function choose(value) {
    choice = value === 'light' || value === 'dark' ? value : 'system';
    try {
      if (choice === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, choice);
      unsaved = false;
    } catch (e) {
      unsaved = true;
    }
    apply();
  }

  reload();

  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('input[data-theme-choice]')) choose(e.target.value);
  });
  document.addEventListener('DOMContentLoaded', sync);
  // The phone switches to dark at sunset, say, with the page open.
  if (phone.addEventListener) phone.addEventListener('change', apply);
  else phone.addListener(apply); // older iOS
  // Changed in another tab, or while this page waited in the back/forward cache.
  window.addEventListener('storage', function (e) {
    if (e.key === KEY || e.key === null) {
      unsaved = false;
      reload();
    }
  });
  window.addEventListener('pageshow', reload);

  // services/components.js calls this once the header and footer exist.
  window.shopTheme = { sync: sync };
})();
