/**
 * Tells the owner about new orders while the admin is open: a number next to
 * Orders in the menu, a mark in the tab title, and, if the owner switched it
 * on, a computer notification. Started by the admin shell on every admin page.
 * Nothing can arrive while the admin is closed: that would need an outside service.
 */

const SEEN_KEY = 'admin_orders_seen'; // time of the newest order the owner has looked at
const TOLD_KEY = 'admin_orders_told'; // id of the order a notification was shown for
const WANTED_KEY = 'admin_order_notifications';
export const CHECK_MS = 60 * 1000;

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked or full: the number in the menu still works.
  }
};

/** Is the newest open order later than the last one the owner looked at? */
export const hasNewOrder = ({ newest } = {}, seen = read(SEEN_KEY)) => Boolean(newest) && !(Date.parse(newest.createdAt) <= Date.parse(seen));

/** The Orders page shows them now. Never moves back, so an older list can't make a seen order new again. */
export function markOrdersSeen(newestCreatedAt) {
  const seen = Date.parse(read(SEEN_KEY)) || 0;
  if (Date.parse(newestCreatedAt) > seen) write(SEEN_KEY, newestCreatedAt);
}

/** "just now", "5 minutes ago", "3 hours ago", "2 days ago". */
export function timeAgo(iso, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  if (minutes < 1) return 'just now';
  const [n, unit] = minutes < 60 ? [minutes, 'minute'] : minutes < 1440 ? [Math.floor(minutes / 60), 'hour'] : [Math.floor(minutes / 1440), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

export const notificationsOn = () => read(WANTED_KEY) === 'on' && globalThis.Notification?.permission === 'granted';

function notify(title, body) {
  const note = new Notification(title, { body, tag: 'new-order' });
  note.onclick = () => {
    window.focus();
    window.location.href = '/admin/orders.html';
  };
}

/**
 * Called by the button on the Dashboard; browsers only ask after a click.
 * Returns a sentence for the owner. Phones refuse notifications from a page.
 */
export async function switchNotifications(on) {
  if (!on) {
    write(WANTED_KEY, 'off');
    return 'Computer notifications are off.';
  }
  if (!globalThis.Notification) throw new Error('This browser cannot show notifications. Keep the admin open and watch the number next to Orders.');
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Your browser does not allow notifications for this website. You can allow them in the browser\'s settings for this site.');
  }
  try {
    notify('Order notifications are on', 'You will see one like this when a new order arrives while the admin is open.');
  } catch {
    throw new Error('This phone or browser cannot show notifications from a web page. Keep the admin open and watch the number next to Orders.');
  }
  write(WANTED_KEY, 'on');
  return 'Notifications are on while the admin is open on this computer.';
}

/**
 * Ask every minute while the page is visible, and also behind other windows
 * when notifications are on. `getSummary` → { open, newest }; `onChange` gets
 * { open, newest, isNew }, `onError` the reason when asking failed. Stops when
 * the login has ended.
 */
export function watchOrders({ getSummary, onChange, onError = () => {}, doc = document }) {
  let stopped = false;
  let asking = false;
  let again = false; // asked for while an answer was on its way
  let last = 0;

  const check = async () => {
    if (stopped) return;
    if (asking) {
      again = true;
      return;
    }
    asking = true;
    last = Date.now();
    try {
      const summary = await getSummary();
      const isNew = hasNewOrder(summary);
      onChange({ ...summary, isNew });
      if (isNew && notificationsOn() && read(TOLD_KEY) !== summary.newest.id) {
        write(TOLD_KEY, summary.newest.id);
        try {
          notify('New order', `Order ${summary.newest.id} has arrived.`);
        } catch {
          // The browser changed its mind; the number in the menu is enough.
        }
      }
    } catch (err) {
      if (err.status === 401) stopped = true;
      onError(err);
    } finally {
      asking = false;
    }
    if (again) {
      again = false;
      await check();
    }
  };
  const due = () => Date.now() - last >= CHECK_MS - 1000;
  const timer = setInterval(() => (doc.visibilityState !== 'hidden' || notificationsOn()) && due() && check(), CHECK_MS);
  timer.unref?.();
  doc.addEventListener('visibilitychange', () => doc.visibilityState === 'visible' && due() && check());
  check();
  return { check };
}
