export type Part = 'day' | 'time';
export type Parsed = { date?: Date; error?: string; hard?: boolean } | null;

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Days in the calendar view: six weeks. */
export const SHOWN = 42;

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const day0 = (d: Date) => addDays(d, 0);
export const dayDiff = (a: Date, b: Date) => Math.round((+day0(a) - +day0(b)) / 864e5);
export const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
export const atMinutes = (d: Date, m: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60);
export const weekOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
export const monthView = (year: number, month: number) => weekOf(new Date(year, month, 1));

/** Near dates open on this week so the coming weeks are in sight; anything else opens on its own month. */
export function homeView(d: Date) {
  const thisWeek = weekOf(new Date()), n = dayDiff(d, thisWeek);
  return n >= 0 && n < SHOWN ? thisWeek : monthView(d.getFullYear(), d.getMonth());
}

/** The same day in another month, clamped to that month's length. */
export function withMonth(d: Date, year: number, month: number) {
  const last = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(d.getDate(), last), d.getHours(), d.getMinutes());
}

/** Moves the day by n days, or the time by n quarter hours, wrapping within the same day. */
export function nudge(d: Date, part: Part, n: number) {
  if (part === 'day') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
  const m = Math.round(minutesOf(d) / 15) * 15 + n * 15;
  return atMinutes(d, ((m % 1440) + 1440) % 1440);
}

/** Moves onto the next multiple of |n| minutes; null past either end of the day. */
export function stepMinutes(d: Date, n: number) {
  const cur = minutesOf(d), s = Math.abs(n);
  const next = n > 0 ? (Math.floor(cur / s) + 1) * s : (Math.ceil(cur / s) - 1) * s;
  return next >= 0 && next < 1440 ? atMinutes(d, next) : null;
}

export function fmtTime(d: Date) {
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export function fmtDay(d: Date) {
  const year = d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : '';
  return `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${year}`;
}
export const fmtDate = (d: Date) => `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const fmtFull = (d: Date) => `${fmtDate(d)}, ${fmtTime(d)}`;
export function fmtRel(d: Date) {
  const n = dayDiff(d, new Date());
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`;
}

const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';

/**
 * Reads typed dates and times such as "tomorrow 3pm", "next fri", "in 2 weeks" or "25 dec 9:30".
 * Whatever is not mentioned is kept from `current`. Returns null for empty text.
 */
export function parseWhen(text: string, current: Date): Parsed {
  const raw = text.trim();
  if (!raw) return null;
  let s = ` ${raw.toLowerCase().replace(/,/g, ' ')} `;
  const now = new Date(), today = day0(now);
  let date: Date | null = null, mins: number | null = null, bad = false;
  const take = (re: RegExp, fn: (m: RegExpExecArray) => void) => {
    const m = re.exec(s);
    if (!m) return false;
    s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`;
    fn(m);
    return true;
  };
  const plus = (n: number) => addDays(today, n);
  const monthDay = (dayNum: number, name: string, year?: string) => {
    const mo = MONTHS.findIndex(x => x.toLowerCase().startsWith(name));
    let d = new Date(year ? +year : today.getFullYear(), mo, dayNum);
    if (d.getMonth() !== mo) { bad = true; return; }
    if (!year && d < today) d = new Date(today.getFullYear() + 1, mo, dayNum);
    date = d;
  };

  take(/\bin\s+(\d+|an?)\s*(minutes?|mins?|hours?|hrs?|days?|weeks?|months?)\b/, m => {
    const n = /^an?$/.test(m[1]) ? 1 : +m[1], u = m[2];
    if (u.startsWith('mi') || u.startsWith('h')) {
      const t = new Date(+now + n * (u.startsWith('mi') ? 6e4 : 36e5));
      date = day0(t);
      mins = minutesOf(t);
    } else if (u.startsWith('d')) date = plus(n);
    else if (u.startsWith('w')) date = plus(n * 7);
    else date = new Date(today.getFullYear(), today.getMonth() + n, today.getDate());
  });

  take(/\b(noon|midday)\b/, () => { mins = 720; }) ||
  take(/\bmidnight\b/, () => { mins = 0; }) ||
  take(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/, m => {
    const h = +m[1], mm = +(m[2] || 0);
    if (h < 1 || h > 12 || mm > 59) bad = true;
    else mins = (h % 12 + (m[3] === 'pm' ? 12 : 0)) * 60 + mm;
  }) ||
  take(/\b(\d{1,2}):(\d{2})\b/, m => {
    const h = +m[1], mm = +m[2];
    if (h > 23 || mm > 59) bad = true; else mins = h * 60 + mm;
  }) ||
  take(/\bat\s+(\d{1,2})\b/, m => {
    let h = +m[1];
    if (h > 23) { bad = true; return; }
    if (h >= 1 && h <= 7) h += 12;
    mins = h * 60;
  });

  take(/\btonight\b/, () => { date = today; mins ??= 20 * 60; }) ||
  take(/\btoday\b/, () => { date = today; }) ||
  take(/\b(tomorrow|tmrw|tmr)\b/, () => { date = plus(1); }) ||
  take(/\bnext\s+week\b/, () => { date = plus(7); }) ||
  take(/\bnext\s+month\b/, () => { date = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()); }) ||
  take(/\b(next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|wed|thurs|thur|thu|fri|sat)\b/, m => {
    const wd = WEEKDAYS.findIndex(x => x.toLowerCase().startsWith(m[2].slice(0, 3)));
    date = m[1] ? addDays(weekOf(today), 7 + ((wd + 6) % 7)) : plus((wd - today.getDay() + 7) % 7 || 7);
  }) ||
  take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON}(?:\\s+(\\d{4}))?\\b`), m => monthDay(+m[1], m[2], m[3])) ||
  take(new RegExp(`\\b${MON}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+(\\d{4}))?\\b`), m => monthDay(+m[2], m[1], m[3]));

  const rest = s.replace(/\b(at|on|the|this|by|for|of)\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (bad) return { error: 'That date or time does not exist.', hard: true };
  if (rest) return { error: `No match yet for "${rest}".` };
  if (date === null && mins === null) return { error: 'Keep typing…' };
  return { date: atMinutes(date ?? day0(current), mins ?? minutesOf(current)) };
}
