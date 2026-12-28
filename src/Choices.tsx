import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';

interface Choices {
  label: string;
  options: readonly string[];
}

export interface OneOfProps extends Choices {
  value: string;
  onChange: (value: string) => void;
  roller?: boolean;
  preview?: (option: string, pending: boolean) => ReactNode;
}

const arrows: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
const clamp = (i: number, length: number) => Math.max(0, Math.min(i, length - 1));

function optionAt(e: PointerEvent<HTMLDivElement>) {
  const target = document.elementFromPoint?.(e.clientX, e.clientY) ?? e.target;
  const el = target instanceof Element ? target.closest('button') : null;
  return el?.parentElement === e.currentTarget ? Number(el.dataset.index) : -1;
}

export function OneOf(props: OneOfProps) {
  const { label, options, value, onChange, preview } = props;
  const [hover, setHover] = useState(-1);
  const drag = useRef<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  if (props.roller) return <Roller {...props} />;
  const selected = options.indexOf(value);
  const shown = options[hover] ?? value;
  const cancel = () => { drag.current = null; setHover(-1); };
  function choose(i: number) {
    cancel();
    row.current?.querySelectorAll('button')[i]?.focus();
    if (i !== selected) onChange(options[i]);
  }

  return (
    <div className="ootb-choice">
      <div ref={row} role="radiogroup" aria-label={label} className="ootb-row"
        onPointerMove={e => {
          if (drag.current !== e.pointerId && e.pointerType !== 'mouse') return;
          const i = optionAt(e);
          if (i >= 0) setHover(i);
        }}
        onPointerLeave={() => { if (drag.current === null) setHover(-1); }}
        onPointerCancel={cancel}
        onPointerUp={e => {
          if (drag.current !== e.pointerId) return;
          const i = optionAt(e);
          choose(i >= 0 ? i : hover);
        }}>
        {options.map((item, i) => (
          <button key={item} type="button" role="radio" aria-checked={item === value}
            data-index={i} data-preview={item === shown && item !== value || undefined}
            tabIndex={i === Math.max(0, selected) ? 0 : -1}
            onPointerDown={e => {
              if (e.button !== 0) return;
              row.current?.setPointerCapture?.(e.pointerId);
              drag.current = e.pointerId;
              setHover(i);
            }}
            onClick={e => { if (!e.detail) choose(i); }}
            onKeyDown={e => {
              if (e.key === 'Escape') cancel();
              if (!arrows[e.key]) return;
              e.preventDefault();
              choose(clamp(i + arrows[e.key], options.length));
            }}>{item}</button>
        ))}
      </div>
      {preview?.(shown, shown !== value)}
    </div>
  );
}

function Roller({ label, options, value, onChange, preview }: OneOfProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const rows = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; y: number; start: number; moved: boolean } | null>(null);
  const needle = query.toLowerCase();
  const list = needle ? options.filter(s => s.toLowerCase().includes(needle))
    .sort((a, b) => Number(b.toLowerCase().startsWith(needle)) - Number(a.toLowerCase().startsWith(needle))) : options;
  const current = clamp(index, list.length);
  const shown = open ? list[current] ?? value : value;
  const first = Math.max(0, current - 2);
  const start = () => { setOpen(true); setIndex(Math.max(0, options.indexOf(value))); };
  const close = (item?: string) => {
    drag.current = null;
    setOpen(false);
    setQuery('');
    if (item !== undefined && item !== value) onChange(item);
  };

  useEffect(() => {
    const el = rows.current;
    if (!el) return;
    let delta = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      delta += e.deltaMode ? e.deltaY * 40 : e.deltaY;
      const steps = Math.trunc(delta / 40);
      delta -= steps * 40;
      if (steps) setIndex(i => clamp(i + steps, list.length));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [open, list.length]);

  return (
    <div className="ootb-choice">
      <div className="ootb-roller">
        <label>{label}
          <input role="combobox" aria-expanded={open} aria-controls={open ? id : undefined} autoComplete="off"
            aria-activedescendant={open && list.length ? `${id}-${current}` : undefined}
            value={open ? query : value} placeholder="Type to narrow"
            onFocus={start} onClick={() => { if (!open) start(); }}
            onChange={e => { setOpen(true); setQuery(e.target.value); setIndex(0); }}
            onBlur={() => { if (open) close(list[current]); }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
              if (!open && e.key.length === 1) e.currentTarget.select();
              const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -list.length, End: list.length };
              if (e.key === 'Escape') close();
              else if (e.key === 'Enter') open ? close(list[current]) : start();
              else if (step[e.key]) open ? setIndex(clamp(current + step[e.key], list.length)) : start();
              else return;
              e.preventDefault();
            }} />
        </label>
        {open && <div id={id} ref={rows} role="listbox" aria-label={label}
          onPointerDown={e => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            drag.current = { id: e.pointerId, y: e.clientY, start: current, moved: false };
          }}
          onPointerMove={e => {
            const d = drag.current;
            if (d?.id !== e.pointerId || Math.abs(d.y - e.clientY) < 6 && !d.moved) return;
            d.moved = true;
            setIndex(clamp(d.start + Math.round((d.y - e.clientY) / 36), list.length));
          }}
          onPointerCancel={() => { drag.current = null; }}
          onPointerUp={e => {
            const d = drag.current;
            if (d?.id !== e.pointerId) return;
            drag.current = null;
            const i = optionAt(e);
            if (!d.moved && i >= 0) close(list[i]);
          }}>
          {list.length ? list.slice(first, current + 3).map((item, offset) => {
            const i = first + offset;
            return <button type="button" key={item} id={`${id}-${i}`} role="option" aria-selected={i === current}
              data-index={i} tabIndex={-1} style={{ gridRow: i - current + 3 }}
              onClick={e => { if (!e.detail) close(item); }}>{item}</button>;
          }) : <span role="status">No match for “{query}”</span>}
        </div>}
      </div>
      {preview?.(shown, shown !== value)}
    </div>
  );
}

export interface AnyOfProps extends Choices {
  value: readonly string[];
  onChange: (value: string[]) => void;
  vertical?: boolean;
  renderOption?: (option: string) => ReactNode;
  summary?: (selection: readonly string[]) => ReactNode;
  actions?: ReactNode;
}

export function AnyOf({ label, options, value, onChange, vertical, renderOption, summary, actions }: AnyOfProps) {
  const [cursor, setCursor] = useState(0);
  const [range, setRange] = useState<{ id: number; start: number; end: number } | null>(null);
  const anchor = useRef(0);
  const selected = new Set(value);
  const paint = (a: number, b: number, add: boolean) => options.filter((item, i) =>
    i >= Math.min(a, b) && i <= Math.max(a, b) ? add : selected.has(item));
  const shown = range ? paint(range.start, range.end, !selected.has(options[range.start])) : value;

  return (
    <div className="ootb-choice">
      <div className="ootb-many" role="listbox" aria-label={label} aria-multiselectable="true"
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        onPointerMove={e => {
          if (range?.id !== e.pointerId) return;
          const end = optionAt(e);
          if (end >= 0 && end !== range.end) setRange({ ...range, end });
        }}
        onPointerCancel={() => setRange(null)}
        onPointerUp={e => {
          if (range?.id !== e.pointerId) return;
          const i = optionAt(e);
          onChange(paint(range.start, i >= 0 ? i : range.end, !selected.has(options[range.start])));
          setRange(null);
        }}>
        {options.map((item, i) => (
          <button type="button" key={item} role="option" aria-label={item} aria-selected={shown.includes(item)}
            data-index={i} tabIndex={i === clamp(cursor, options.length) ? 0 : -1}
            onPointerDown={e => {
              if (e.button !== 0) return;
              e.currentTarget.parentElement?.setPointerCapture?.(e.pointerId);
              anchor.current = i;
              setCursor(i);
              setRange({ id: e.pointerId, start: i, end: i });
            }}
            onClick={e => {
              if (e.detail) return;
              anchor.current = i;
              onChange(paint(i, i, !selected.has(item)));
            }}
            onKeyDown={e => {
              if (e.key === 'Escape') setRange(null);
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
                e.preventDefault();
                onChange([...options]);
              }
              if (!arrows[e.key]) return;
              e.preventDefault();
              const j = clamp(i + arrows[e.key], options.length);
              if (e.shiftKey) onChange(paint(anchor.current, j, selected.has(options[anchor.current])));
              else anchor.current = j;
              setCursor(j);
              e.currentTarget.parentElement?.querySelectorAll('button')[j]?.focus();
            }}>{renderOption ? renderOption(item) : item}</button>
        ))}
      </div>
      <div className="ootb-summary">
        <span aria-live="polite">{summary ? summary(shown) : `${shown.length} of ${options.length} selected`}</span>
        {shown.length < options.length && <button type="button" className="ootb-chip" onClick={() => onChange([...options])}>All</button>}
        {!!shown.length && <>{actions}<button type="button" className="ootb-chip" onClick={() => onChange([])}>Clear</button></>}
      </div>
    </div>
  );
}
