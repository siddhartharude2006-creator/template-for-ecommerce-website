/**
 * Shows what is wrong next to the field it is about.
 *
 *   const errors = watchFields(form, { phone: phoneProblem });
 *   if (!errors.check()) return;          // on submit
 *   errors.show({ phone: 'Taken.' });     // a problem only the server knows
 *
 * A message disappears as soon as the field is put right, and nothing is
 * shown while the customer is typing for the first time.
 */

export function watchFields(form, checks, { errorClass = 'form-error' } = {}) {
  const shown = new Set();
  const field = (name) => form.elements[name];
  const noteId = (input) => `${input.id || input.name}-error`;

  function noteFor(input) {
    const doc = input.ownerDocument;
    let note = form.querySelector(`#${noteId(input)}`);
    if (note) return note;
    note = doc.createElement('p');
    note.id = noteId(input);
    note.className = errorClass;
    // A field that shares a row with a button gets its message below the row.
    const row = input.parentElement;
    const anchor = row.querySelector('button') ? row : input;
    anchor.after(note);
    return note;
  }

  function describe(input, id, add) {
    const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter((v) => v && v !== id);
    if (add) ids.push(id);
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  }

  function set(name, message) {
    const input = field(name);
    if (!input) return;
    const note = noteFor(input);
    note.textContent = message || '';
    note.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    describe(input, note.id, Boolean(message));
    shown[message ? 'add' : 'delete'](name);
  }

  const problem = (name) => checks[name]?.(field(name).value) || null;

  // All shown ones: putting one field right can clear another's problem.
  const recheck = () => {
    [...shown].forEach((name) => set(name, checks[name] ? problem(name) : null));
  };
  form.addEventListener('input', recheck);
  form.addEventListener('change', recheck);

  function focusFirst() {
    const first = Array.from(form.elements).find((el) => shown.has(el.name));
    first?.focus();
  }

  function clear() {
    [...shown].forEach((name) => set(name, null));
  }

  return {
    /** Check the given fields (all by default); focus the first wrong one. */
    check(names = Object.keys(checks)) {
      clear();
      names.forEach((name) => {
        if (field(name) && problem(name)) set(name, problem(name));
      });
      focusFirst();
      return shown.size === 0;
    },
    show(messages) {
      clear();
      Object.entries(messages).forEach(([name, message]) => set(name, message));
      focusFirst();
      return shown.size > 0;
    },
    clear,
  };
}
