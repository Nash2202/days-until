// Whole-day date sums, kept apart from the page so they can be tested on their own.
// Every date is turned into a day number, so the clocks changing can never shift a count.

const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const WEEKDAYS = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ');
const DAY = 864e5;

const dayNumber = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const today = (now = new Date()) => dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
const toIso = n => new Date(n * DAY).toISOString().slice(0, 10);

// Monday is 0. Day number 0 was a Thursday.
const weekday = n => (((n + 3) % 7) + 7) % 7;

// Accepts 2026-12-25, but not 2026-02-30 or a half-typed year such as 0026-12-25
function isDate(text) {
  if (!/^\d{4}-\d\d-\d\d$/.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  return y >= 1900 && toIso(dayNumber(y, m, d)) === text;
}

// The day being counted to. A yearly event moves on to its next date once this year's has passed.
// 29 February falls on 1 March in years that don't have one.
function targetDay(event, now = today()) {
  const [y, m, d] = event.date.split('-').map(Number), day = dayNumber(y, m, d);
  if (!event.yearly || day >= now) return day;
  const year = new Date(now * DAY).getUTCFullYear(), thisYear = dayNumber(year, m, d);
  return thisYear >= now ? thisYear : dayNumber(year + 1, m, d);
}

const daysLeft = (event, now = today()) => targetDay(event, now) - now;

function longDate(n) {
  const at = new Date(n * DAY);
  return `${WEEKDAYS[weekday(n)]} ${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${at.getUTCFullYear()}`;
}

const plural = (n, word) => `${n.toLocaleString('en-GB')} ${word}${n === 1 ? '' : 's'}`;

// 87 becomes "12 weeks and 3 days"
function inWeeks(n) {
  const days = n % 7;
  return plural(Math.floor(n / 7), 'week') + (days ? ` and ${plural(days, 'day')}` : '');
}

if (typeof module !== 'undefined') {
  module.exports = { MONTHS, WEEKDAYS, dayNumber, today, toIso, weekday, isDate, targetDay, daysLeft, longDate, plural, inWeeks };
}
