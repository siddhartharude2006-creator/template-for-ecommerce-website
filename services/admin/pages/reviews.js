/**
 * Admin → Reviews: add, change, hide or delete the customer reviews shown on
 * the homepage. Needs the live API; the server checks every field again
 * (server/src/reviews.js) and its messages are shown next to the fields.
 */
import { initAdminShell } from '../../../components/admin/admin-shell/admin-shell.js';
import { showToast } from '../../../components/admin/toast/toast.js';
import { openModal } from '../../../components/admin/modal/modal.js';
import { apiClient, isBackendConfigured } from '../../apiClient.js';
import { escapeHtml } from '../../utils.js';
import { reviewDate, sourceLinkHtml, starsHtml } from '../../reviewText.js';

const FIELDS = ['name', 'rating', 'text', 'date', 'source'];
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()); // 2026-12-28

function reviewRow(review) {
  const id = escapeHtml(review.id);
  const name = escapeHtml(review.name);
  return `
    <article class="c-admin-order ${review.hidden ? 'c-admin-order--done' : ''}">
      <div class="c-admin-order__head">
        <div>
          <h2 class="c-admin-order__id">${name}
            <span class="c-admin-badge c-admin-badge--${review.hidden ? 'warn' : 'ok'}">${review.hidden ? 'Hidden' : 'Shown'}</span>
          </h2>
          <p class="c-admin-order__meta">${starsHtml(review.rating)} · ${escapeHtml(reviewDate(review.date))} ${sourceLinkHtml(review.source)}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-edit="${id}" aria-label="Edit the review by ${name}">Edit</button>
          <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" data-toggle="${id}" aria-label="${review.hidden ? 'Show' : 'Hide'} the review by ${name}">${review.hidden ? 'Show' : 'Hide'}</button>
          <button type="button" class="c-admin-btn c-admin-btn--danger c-admin-btn--sm" data-delete="${id}" aria-label="Delete the review by ${name}">Delete</button>
        </div>
      </div>
      <p class="c-admin-review-text">${escapeHtml(review.text)}</p>
    </article>`;
}

function field(name, label, control, hint = '') {
  return `
    <div class="c-admin-field">
      <label class="c-admin-field__label" for="rv-${name}">${label}</label>
      ${control}
      ${hint ? `<p class="c-admin-field__hint">${hint}</p>` : ''}
      <p class="c-admin-field__error" id="rv-${name}-error" hidden></p>
    </div>`;
}

function openReviewForm(review, onSaved) {
  const value = (key) => escapeHtml(review?.[key] ?? '');
  const attrs = (name) => `id="rv-${name}" name="${name}" aria-describedby="rv-${name}-error"`;
  openModal({
    title: review ? 'Edit Review' : 'Add Review',
    bodyHtml: `
      <form id="review-form" class="space-y-3" novalidate>
        ${field('name', 'Customer Name', `<input ${attrs('name')} class="c-admin-field__input" maxlength="60" autocomplete="off" value="${value('name')}">`, 'As the customer agreed to be named, for example a first name.')}
        ${field(
          'rating',
          'Rating',
          `<select ${attrs('rating')} class="c-admin-field__select"><option value="">Choose…</option>${[5, 4, 3, 2, 1]
            .map((n) => `<option value="${n}" ${review?.rating === n ? 'selected' : ''}>${n} star${n === 1 ? '' : 's'}</option>`)
            .join('')}</select>`
        )}
        ${field('text', 'What the Customer Wrote', `<textarea ${attrs('text')} class="c-admin-field__textarea" maxlength="600" rows="5">${value('text')}</textarea>`, "Copy the customer's own words. Up to 600 characters.")}
        ${field('date', 'Date of the Review', `<input ${attrs('date')} type="date" class="c-admin-field__input" max="${today()}" value="${review ? value('date') : ''}">`)}
        ${field('source', 'Link to the Review (optional)', `<input ${attrs('source')} type="url" inputmode="url" class="c-admin-field__input" maxlength="300" placeholder="https://" value="${value('source')}">`, 'For example, the review on Google Maps.')}
        <label class="c-admin-check"><input type="checkbox" name="hidden" ${review?.hidden ? 'checked' : ''}> Keep hidden from customers</label>
        <p class="c-admin-field__error" id="rv-form-error" role="alert" hidden></p>
      </form>`,
    footerHtml: `
      <button type="button" class="c-admin-btn c-admin-btn--outline" data-modal-close>Cancel</button>
      <button type="submit" form="review-form" class="c-admin-btn c-admin-btn--primary">Save Review</button>`,
    onMount: (dialog, close) => {
      const form = dialog.querySelector('form');
      const saveBtn = dialog.querySelector('[type="submit"]');
      const formError = dialog.querySelector('#rv-form-error');
      form.elements.name.focus();

      const showErrors = (errors) => {
        for (const key of FIELDS) {
          const el = dialog.querySelector(`#rv-${key}-error`);
          el.textContent = errors[key] || '';
          el.hidden = !errors[key];
          form.elements[key].setAttribute('aria-invalid', String(Boolean(errors[key])));
        }
        const first = FIELDS.find((key) => errors[key]);
        if (first) form.elements[first].focus();
      };

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (saveBtn.disabled) return;
        const next = {
          name: form.elements.name.value,
          rating: Number(form.elements.rating.value),
          text: form.elements.text.value,
          date: form.elements.date.value,
          source: form.elements.source.value,
          hidden: form.elements.hidden.checked,
        };
        saveBtn.disabled = true;
        formError.hidden = true;
        showErrors({});
        try {
          const saved = review ? await apiClient.updateReview(review.id, next) : await apiClient.createReview(next);
          close();
          onSaved(saved);
        } catch (err) {
          showErrors(err.errors || {});
          formError.textContent = err.errors ? '' : err.message || 'Could not save the review.';
          formError.hidden = Boolean(err.errors);
          if (!err.errors) formError.scrollIntoView({ block: 'nearest' }); // the form scrolls on a phone
        } finally {
          saveBtn.disabled = false;
        }
      });
    },
  });
}

if (initAdminShell('reviews')) {
  const listEl = document.getElementById('reviews-list');
  const noteEl = document.getElementById('reviews-note');
  const addBtn = document.getElementById('review-add-btn');
  let reviews = [];
  const removed = []; // deleted reviews, newest last, until the page is left

  const render = () => {
    const shown = reviews.filter((r) => !r.hidden).length;
    const last = removed.at(-1);
    noteEl.innerHTML = last
      ? `Deleted the review by ${escapeHtml(last.name)}${removed.length > 1 ? ` and ${removed.length - 1} more` : ''}. <button type="button" class="c-admin-btn c-admin-btn--outline c-admin-btn--sm" id="review-undo-btn">Undo</button>`
      : reviews.length
        ? `${shown} shown to customers, ${reviews.length - shown} hidden.`
        : '';
    listEl.innerHTML = reviews.length
      ? reviews.map(reviewRow).join('')
      : '<div class="c-admin-panel"><p class="m-0">No reviews yet. When a customer gives you one, click "Add Review".</p></div>';
  };

  const load = async () => {
    try {
      reviews = (await apiClient.listAllReviews()) || [];
      render();
    } catch (err) {
      showToast(err.message || 'Could not load the reviews.', 'error');
      if (err.status === 401) setTimeout(() => (window.location.href = '/admin/index.html'), 1500);
      else noteEl.textContent = 'Could not load the reviews. Refresh the page to try again.';
    }
  };

  /** Show a change without asking the server again: a failed reload must not lose Undo. */
  const put = (review) => {
    reviews = [review, ...reviews.filter((r) => r.id !== review.id)].sort((a, b) => b.date.localeCompare(a.date));
    render();
    listEl.querySelector(`[data-toggle="${CSS.escape(review.id)}"]`)?.focus();
  };
  const saved = (review) => {
    put(review);
    showToast('Review saved.', 'success');
  };

  if (!isBackendConfigured()) {
    listEl.innerHTML = '<div class="c-admin-panel"><p class="m-0">Reviews need the live database. Until it is connected, the homepage shows none.</p></div>';
  } else {
    addBtn.hidden = false;
    addBtn.addEventListener('click', () => openReviewForm(null, saved));

    listEl.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-edit], [data-toggle], [data-delete]');
      if (!btn) return;
      const id = btn.dataset.edit || btn.dataset.toggle || btn.dataset.delete;
      const review = reviews.find((r) => r.id === id);
      if (!review) return;
      if (btn.dataset.edit) {
        openReviewForm(review, saved);
        return;
      }
      btn.disabled = true;
      try {
        if (btn.dataset.toggle) {
          put(await apiClient.updateReview(id, { ...review, hidden: !review.hidden }));
          showToast(review.hidden ? 'Customers can see this review now.' : 'Hidden from customers.', 'success');
        } else {
          await apiClient.deleteReview(id);
          removed.push(review);
          reviews = reviews.filter((r) => r.id !== id);
          render();
          document.getElementById('review-undo-btn')?.focus();
        }
      } catch (err) {
        showToast(err.message || 'Could not change the review.', 'error');
        await load();
      }
    });

    noteEl.addEventListener('click', async (e) => {
      const btn = e.target.closest('#review-undo-btn');
      if (!btn || !removed.length) return;
      btn.disabled = true;
      try {
        const review = await apiClient.createReview(removed.at(-1));
        removed.pop();
        put(review);
        showToast('The review is back.', 'success');
      } catch (err) {
        btn.disabled = false;
        showToast(err.message || 'Could not bring the review back.', 'error');
      }
    });

    load();
  }
}
