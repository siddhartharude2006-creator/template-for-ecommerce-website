/**
 * Customer reviews the owner adds in Admin → Reviews: what a valid one looks
 * like. Used by routes/reviews.js. The shop never writes reviews itself.
 */
export const MAX_REVIEWS = 200;
export const LIMITS = { name: 60, text: 600, source: 300 };

// Control characters and the marks that reverse or hide text.
// eslint-disable-next-line no-control-regex
const HIDDEN_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const text = (v) => (typeof v === 'string' ? v.replace(HIDDEN_CHARS, '').trim() : '');

/** Today in India, "2026-12-28": the shop's day, not the server's. */
export const todayInIndia = (now = Date.now()) => new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** A real calendar day, "2026-12-28" (new Date() alone would turn 31 February into 3 March). */
function isDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function webAddress(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * @returns { review, errors }: only the known fields, cleaned, and what is
 * wrong with each ({} when it can be saved).
 */
export function readReview(body, now = Date.now()) {
  const errors = {};
  const review = {
    name: text(body?.name).replace(/\s+/g, ' '),
    rating: body?.rating,
    text: text(body?.text),
    date: text(body?.date),
    source: text(body?.source),
    hidden: body?.hidden === true,
  };
  if (!review.name) errors.name = "Enter the customer's name.";
  else if (review.name.length > LIMITS.name) errors.name = `Keep the name under ${LIMITS.name} characters.`;
  if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) errors.rating = 'Choose a rating from 1 to 5 stars.';
  if (!review.text) errors.text = 'Enter what the customer wrote.';
  else if (review.text.length > LIMITS.text) errors.text = `Keep the review under ${LIMITS.text} characters.`;
  if (!isDay(review.date)) errors.date = 'Enter the date of the review.';
  else if (review.date > todayInIndia(now)) errors.date = 'The date cannot be in the future.';
  else if (review.date < '2000-01-01') errors.date = 'Check the year of the review.';
  if (review.source) {
    const url = review.source.length <= LIMITS.source ? webAddress(review.source) : null;
    if (url) review.source = url;
    else errors.source = 'Enter a full web address, starting with https://, or leave this empty.';
  }
  return { review, errors };
}
