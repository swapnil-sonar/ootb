import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { atMinutes, fmtTime, minutesOf, stepMinutes } from './dates';

const LABELS = ['12 AM', '3 AM', '6 AM', '9 AM', 'Noon', '3 PM', '6 PM', '9 PM'];
const KEY_STEPS: Record<string, number> = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 60, PageDown: -60 };

/** The whole day as one bar; dragging or clicking snaps to 15 minutes. */
export function TimeBar({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const bar = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; before: Date } | null>(null);
  const [dragging, setDragging] = useState(false);
  const mins = minutesOf(value);
  const set = (d: Date | null) => { if (d && +d !== +value) onChange(d); };

  const pointAt = (e: PointerEvent) => {
    const b = bar.current!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
    return atMinutes(value, Math.min(1425, Math.round(f * 96) * 15));
  };
  const end = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (e.type === 'pointercancel') onChange(d.before);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const n = KEY_STEPS[e.key];
    const to = n ? stepMinutes(value, n) : e.key === 'Home' ? atMinutes(value, 0) : e.key === 'End' ? atMinutes(value, 1425) : undefined;
    if (to === undefined) return;
    e.preventDefault();
    set(to);
  };

  return (
    <div
      className="ootb-time"
      role="slider"
      tabIndex={0}
      aria-label="Time of day"
      aria-valuemin={0}
      aria-valuemax={1439}
      aria-valuenow={mins}
      aria-valuetext={fmtTime(value)}
      data-dragging={dragging || undefined}
      style={{ '--p': `${mins / 14.4}%` } as CSSProperties}
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, before: value };
        set(pointAt(e));
      }}
      onPointerMove={e => {
        if (drag.current?.id !== e.pointerId) return;
        setDragging(true);
        set(pointAt(e));
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
    >
      <span className="ootb-time-bubble" aria-hidden="true">{fmtTime(value)}</span>
      <div ref={bar} className="ootb-time-bar" />
      <span className="ootb-time-handle" />
      <div className="ootb-time-labels" aria-hidden="true">
        {LABELS.map((t, i) => <span key={t} style={{ left: `${i * 12.5}%` }}>{t}</span>)}
      </div>
    </div>
  );
}
