import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import { Calendar } from './Calendar';
import { TimeBar } from './TimeBar';
import { atMinutes, fmtDate, fmtDay, fmtFull, fmtRel, fmtTime, minutesOf, nudge, parseWhen, stepMinutes, type Part } from './dates';

export interface WhenProps {
  /** Shown above the control and used as its accessible name. */
  label: string;
  value: Date;
  /** Called on every change, including each step of a drag. */
  onChange: (value: Date) => void;
}

/** A date and time picker: drag, pick or type. */
export function When({ label, value, onChange }: WhenProps) {
  const id = useId();
  // the panel keeps showing the last part while it folds away; n remounts the calendar on each open
  const [pick, setPick] = useState<{ part: Part; open: boolean; n: number } | null>(null);
  const [text, setText] = useState('');
  const segs = useRef<Partial<Record<Part, HTMLDivElement | null>>>({});
  const parsed = parseWhen(text, value);
  const set = (d: Date | null) => { if (d && +d !== +value) onChange(d); };

  const toggle = (part: Part) =>
    setPick(p => (p?.open && p.part === part ? { ...p, open: false } : { part, open: true, n: (p?.n ?? 0) + 1 }));
  const close = () => {
    if (!pick?.open) return;
    setPick({ ...pick, open: false });
    segs.current[pick.part]?.focus();
  };
  const goNow = () => {
    const t = new Date();
    if (pick?.part === 'time') return set(atMinutes(value, t.getHours() * 60 + Math.floor(t.getMinutes() / 5) * 5));
    set(atMinutes(t, minutesOf(value)));
    setPick({ ...pick!, n: pick!.n + 1 });
  };

  return (
    <div className="ootb-when" role="group" aria-labelledby={id} onKeyDown={e => { if (e.key === 'Escape') close(); }}>
      <div className="ootb-when-top">
        <span id={id}>{label}</span>
        <span className="ootb-when-rel">{fmtRel(value)}</span>
      </div>
      <div className="ootb-when-segs">
        {(['day', 'time'] as const).map(part => (
          <Segment
            key={part}
            ref={el => { segs.current[part] = el; }}
            part={part}
            value={value}
            active={!!pick?.open && pick.part === part}
            onChange={onChange}
            onToggle={() => toggle(part)}
          />
        ))}
      </div>
      <div className="ootb-when-panel" data-open={pick?.open || undefined} inert={!pick?.open}>
        <div>
          {pick && (
            <div className="ootb-when-pick">
              {pick.part === 'day' ? <Calendar key={pick.n} value={value} onChange={onChange} /> : <TimeBar value={value} onChange={onChange} />}
              <div className="ootb-when-foot">
                {pick.part === 'time' && (
                  <>
                    <button type="button" className="ootb-chip" aria-label="5 minutes earlier" onClick={() => set(stepMinutes(value, -5))}>−5 min</button>
                    <button type="button" className="ootb-chip" aria-label="5 minutes later" onClick={() => set(stepMinutes(value, 5))}>+5 min</button>
                  </>
                )}
                <button type="button" className="ootb-chip ootb-when-now" onClick={goNow}>{pick.part === 'day' ? 'Today' : 'Now'}</button>
                <button type="button" className="ootb-chip" onClick={close}>Close</button>
              </div>
            </div>
          )}
        </div>
      </div>
      <input
        className="ootb-when-input"
        type="text"
        aria-label="Type a date or time"
        placeholder="or type it: tomorrow 3pm, next fri, in 2 weeks"
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (parsed?.date) { onChange(parsed.date); setText(''); }
          } else if (e.key === 'Escape') {
            e.stopPropagation();
            setText('');
          }
        }}
      />
      <p className="ootb-when-preview" aria-live="polite" data-state={parsed?.date ? 'ok' : parsed?.hard ? 'bad' : undefined}>
        {parsed?.date ? `${fmtFull(parsed.date)} (${fmtRel(parsed.date)}). Press Enter to save.` : parsed?.error}
      </p>
    </div>
  );
}

interface SegmentProps {
  ref: Ref<HTMLDivElement>;
  part: Part;
  value: Date;
  active: boolean;
  onChange: (d: Date) => void;
  onToggle: () => void;
}

/** The day or the time: drag sideways or use the arrow keys to nudge, click or Enter to open its picker. */
function Segment({ ref, part, value, active, onChange, onToggle }: SegmentProps) {
  const drag = useRef<{ id: number; x: number; base: Date; steps: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  const end = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (e.type === 'pointercancel') onChange(d.base);
    else if (!d.moved) onToggle();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) onToggle();
      return;
    }
    const big = part === 'day' ? 7 : 4;
    const n = ({ ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: big, PageDown: -big } as Record<string, number>)[e.key];
    if (!n) return;
    e.preventDefault();
    onChange(nudge(value, part, n));
  };

  return (
    <div
      ref={ref}
      className="ootb-when-seg"
      role="spinbutton"
      tabIndex={0}
      aria-label={part === 'day' ? 'Day' : 'Time'}
      aria-valuetext={part === 'day' ? fmtDate(value) : fmtTime(value)}
      data-active={active || undefined}
      data-dragging={dragging || undefined}
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, x: e.clientX, base: value, steps: 0, moved: false };
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (d?.id !== e.pointerId) return;
        if (Math.abs(e.clientX - d.x) > 4) d.moved = true;
        const steps = Math.round((e.clientX - d.x) / 26);
        if (steps === d.steps) return;
        d.steps = steps;
        setDragging(true);
        onChange(nudge(d.base, part, steps));
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
    >
      <span>{part === 'day' ? fmtDay(value) : fmtTime(value)}</span>
    </div>
  );
}
