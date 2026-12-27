/**
 * How a customer review is put on the page. Used by the homepage
 * (services/catalog.js) and Admin → Reviews, so both show the same.
 */
import { escapeHtml } from './utils.js';

/** Stars that screen readers read as "4 out of 5 stars". */
export function starsHtml(rating) {
  const full = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
  return `<span role="img" aria-label="${full} out of 5 stars">${'★'.repeat(full)}${'☆'.repeat(5 - full)}</span>`;
}

/** "2026-12-28" → "28 Dec 2026". */
export function reviewDate(day) {
  const time = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(time)) return '';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(time);
}

/** Link to where the review was first posted; nothing unless it is a web address. */
export function sourceLinkHtml(source, className = '') {
  if (!/^https?:\/\//i.test(source || '')) return '';
  return `<a href="${escapeHtml(source)}" class="${className}" target="_blank" rel="noopener noreferrer nofollow">See original<span class="visually-hidden"> (opens in a new tab)</span></a>`;
}

const HUES = ['hue-people', 'hue-laptop', 'hue-service', 'hue-accessory'];

export function reviewCardHtml(review, index = 0) {
  return `
    <figure class="card c-review p-4 ${HUES[index % HUES.length]}" data-tilt>
      <div class="c-review__stars">${starsHtml(review.rating)}</div>
      <blockquote class="c-review__text">${escapeHtml(review.text)}</blockquote>
      <figcaption class="c-review__by">
        <strong>${escapeHtml(review.name)}</strong>
        <span>${escapeHtml(reviewDate(review.date))}</span>
        ${sourceLinkHtml(review.source, 'c-review__source')}
      </figcaption>
    </figure>`;
}
