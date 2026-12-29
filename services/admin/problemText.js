/** Wording for Admin → Dashboard → Website Health. Pure, so Node tests can import it. */

const DAY = 24 * 60 * 60 * 1000;
const AREAS = [
  [/^POST \/api\/orders/, 'A customer could not place an order'],
  [/\/api\/orders/, 'The Orders page had a problem'],
  [/^GET \/api\/products/, 'Products could not be shown'],
  [/\/api\/products/, 'A product could not be saved'],
  [/^GET \/api\/settings/, 'Shop details could not be loaded'],
  [/\/api\/settings/, 'Shop details could not be saved'],
  [/^GET \/api\/uploads/, 'A product photo could not be shown'],
  [/\/api\/uploads/, 'A photo could not be uploaded'],
  [/\/api\/auth/, 'Signing in to the admin had a problem'],
  [/^Starting the API/, 'The website could not reach its database, so nobody could order or sign in'],
];

const time = (at) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(at));

export function describeProblem(problem, now = Date.now()) {
  const { kind, message, where, source, device, count, firstAt, lastAt, code } = problem;
  const page = where === '/' ? '/index.html' : where;
  const title =
    kind === 'browser' ? `The page ${page} had an error in a visitor's browser` : AREAS.find(([p]) => p.test(where))?.[1] || 'The website had a problem';
  const times = count === 1 ? `Once, ${time(lastAt)}` : `${count} times, last ${time(lastAt)}`;
  return {
    title,
    when: device ? `${times} · ${device}` : times,
    recent: now - lastAt < DAY,
    details: [`Code ${code}`, message, `At: ${where}${source ? ` (${source})` : ''}`, `First: ${time(firstAt)}`].join('\n'),
  };
}

/** Turns the /health?deep=1 answer (null when nothing answered) into a sentence. */
export function describeHealth(health) {
  if (health?.ok) return { tone: 'ok', label: 'Working', text: 'The website and its database are answering.' };
  if (health?.db === false) {
    return {
      tone: 'danger',
      label: 'Database not answering',
      text: 'Customers cannot order right now. Sign in to MongoDB Atlas and check that your cluster is running and not paused.',
    };
  }
  if (health?.settings === false) {
    return {
      tone: 'danger',
      label: 'Setting missing',
      text: 'ADMIN_PASSWORD or SESSION_SECRET is missing or too short where your site is hosted (Netlify → Environment variables).',
    };
  }
  return { tone: 'danger', label: 'Not answering', text: 'The website’s server did not answer. Check your internet connection, then try again.' };
}
