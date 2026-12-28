import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { MONTHS, SHOWN, addDays, atMinutes, day0, dayDiff, fmtDate, homeView, minutesOf, monthView, withMonth } from './dates';

const YEARS = 5;
const HEAD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const PAGE_KEYS: Record<string, number> = { PageUp: -1, PageDown: 1 };

/** Six rolling weeks, plus a month and year panel that overlays them. */
export function Calendar({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [view, setView] = useState(() => homeView(value));
  const [years, setYears] = useState(() => addDays(view, 6).getFullYear() - 1);
  const [jump, setJump] = useState(false);
  const [cursor, setCursor] = useState<Date | null>(null);
  const [seenDay, setSeenDay] = useState(() => +day0(value));
  const wantFocus = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLButtonElement>(null);

  // the first row always ends inside the month the view is named after
  const label = addDays(view, 6), y = label.getFullYear(), m = label.getMonth();
  const inView = (d: Date) => dayDiff(d, view) >= 0 && dayDiff(d, view) < SHOWN;
  const go = (start: Date) => {
    setView(start);
    const ny = addDays(start, 6).getFullYear();
    setYears(b => (ny < b || ny >= b + YEARS ? ny - 1 : b));
  };
  const focusDay = (d: Date) => {
    setCursor(d);
    wantFocus.current = true;
  };

  // follow the value when something else moves it to a day outside the view
  if (+day0(value) !== seenDay) {
    setSeenDay(+day0(value));
    if (!inView(value)) go(homeView(value));
  }

  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  });

  const sel = dayDiff(value, view);
  const tab = cursor && inView(cursor) ? dayDiff(cursor, view) : inView(value) ? sel : 0;
  const today = new Date();

  const onGridKey = (e: KeyboardEvent) => {
    const n = DAY_KEYS[e.key], page = PAGE_KEYS[e.key];
    if (!n && !page) return;
    e.preventDefault();
    const from = addDays(view, tab);
    const to = n ? addDays(from, n) : withMonth(from, from.getFullYear(), from.getMonth() + page);
    if (!inView(to)) go(n ? addDays(view, n < 0 ? -7 : 7) : monthView(to.getFullYear(), to.getMonth()));
    focusDay(to);
  };

  return (
    <div
      className="ootb-cal"
      onKeyDown={e => {
        if (e.key !== 'Escape' || !jump) return;
        e.stopPropagation();
        setJump(false);
        title.current?.focus();
      }}
    >
      <div className="ootb-cal-head">
        <button type="button" className="ootb-chip" aria-label="Previous month" onClick={() => go(+view > +monthView(y, m) ? monthView(y, m) : monthView(y, m - 1))}>‹</button>
        <button ref={title} type="button" className="ootb-chip ootb-cal-title" aria-expanded={jump} title="Change month or year" onClick={() => { setJump(!jump); setYears(y - 1); }}>
          {MONTHS[m]} {y}
        </button>
        <button type="button" className="ootb-chip" aria-label="Next month" onClick={() => go(monthView(y, m + 1))}>›</button>
      </div>
      <div className="ootb-cal-body">
        <div inert={jump}>
          <div className="ootb-cal-wd" aria-hidden="true">{HEAD.map(w => <span key={w}>{w}</span>)}</div>
          <div ref={grid} className="ootb-cal-grid" role="group" aria-label="Days" onKeyDown={onGridKey}>
            {Array.from({ length: SHOWN }, (_, i) => {
              const d = addDays(view, i);
              return (
                <button
                  key={i}
                  type="button"
                  className="ootb-cal-day"
                  data-alt={d.getMonth() % 2 === 1 || undefined}
                  aria-label={fmtDate(d)}
                  aria-current={dayDiff(d, today) === 0 ? 'date' : undefined}
                  aria-pressed={i === sel}
                  tabIndex={i === tab ? 0 : -1}
                  onClick={() => {
                    setCursor(d);
                    if (i !== sel) onChange(atMinutes(d, minutesOf(value)));
                  }}
                >
                  {(i === 0 || d.getDate() === 1) && <small>{MONTHS[d.getMonth()].slice(0, 3)}</small>}
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </div>
        <div className="ootb-cal-jump" inert={!jump}>
          <div className="ootb-cal-years">
            <button type="button" className="ootb-chip" aria-label="Earlier years" onClick={() => setYears(years - YEARS)}>‹</button>
            <div role="group" aria-label="Year">
              {Array.from({ length: YEARS }, (_, i) => years + i).map(yr => (
                <button key={yr} type="button" className="ootb-chip" aria-pressed={yr === y} data-now={yr === today.getFullYear() || undefined} onClick={() => go(monthView(yr, m))}>
                  {yr}
                </button>
              ))}
            </div>
            <button type="button" className="ootb-chip" aria-label="Later years" onClick={() => setYears(years + YEARS)}>›</button>
          </div>
          <div className="ootb-cal-months" role="group" aria-label="Month">
            {MONTHS.map((name, i) => (
              <button
                key={name}
                type="button"
                className="ootb-chip"
                aria-label={name}
                aria-pressed={i === m}
                data-now={(y === today.getFullYear() && i === today.getMonth()) || undefined}
                onClick={() => {
                  setJump(false);
                  go(monthView(y, i));
                  focusDay(new Date(y, i, 1));
                }}
              >
                {name.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
