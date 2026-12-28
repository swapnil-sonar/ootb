import { useEffect, useId, useState } from 'react';
import { dayDiff, fmtDay, fmtTime } from './when/dates';

export interface SwitchProps {
  label: string;
  off: string;
  on: string;
  value: boolean;
  onChange: (value: boolean) => void;
  durations?: readonly { label: string; ms: number | (() => number) }[];
}

function Countdown({ end }: { end: number }) {
  const [now, setNow] = useState(Date.now);
  const left = Math.max(0, end - now);
  useEffect(() => {
    if (!left) return;
    const id = window.setTimeout(() => setNow(Date.now()), left > 120000 ? Math.min(left - 120000, 60000) : 1000);
    return () => clearTimeout(id);
  }, [left]);
  if (left <= 120000) {
    const seconds = Math.ceil(left / 1000);
    return <>Turns itself off in {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}.</>;
  }
  const date = new Date(end), days = dayDiff(date, new Date(now));
  return <>Turns itself off {days === 0 ? '' : days === 1 ? 'tomorrow ' : `on ${fmtDay(date)} `}at {fmtTime(date)}.</>;
}

export function Switch({ label, off, on, value, onChange, durations = [] }: SwitchProps) {
  const id = useId();
  const [timer, setTimer] = useState<{ label: string; end: number } | null>(null);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!value) { setTimer(null); return; }
    if (!timer) return;
    let handle: number;
    function schedule(end: number) {
      const left = end - Date.now();
      if (left > 0) handle = window.setTimeout(() => schedule(end), Math.min(left, 2147483647));
      else {
        setTimer(null);
        setExpired(true);
        onChange(false);
      }
    }
    schedule(timer.end);
    return () => clearTimeout(handle);
  }, [timer, value, onChange]);

  return (
    <div className="ootb-switch">
      <span id={id}>{label}</span>
      <button type="button" role="switch" aria-checked={value} aria-labelledby={id} aria-describedby={`${id}-detail`}
        onClick={e => {
          const side = e.detail && e.target instanceof Element ? e.target.closest('[data-on]') : null;
          const next = side ? side.getAttribute('data-on') === 'true' : !value;
          if (next === value) return;
          setExpired(false);
          onChange(next);
        }}>
        <span data-on="false"><b>Off</b>{off}</span>
        <span data-on="true"><b>On</b>{on}</span>
      </button>
      <span id={`${id}-detail`} hidden>Off: {off}. On: {on}.</span>
      {value && durations.length > 0 && (
        <div role="radiogroup" aria-label="How long it stays on">
          Stays on
          <label className="ootb-chip">
            <input name={id} type="radio" checked={!timer} onChange={() => setTimer(null)} />
            until I turn it off
          </label>
          {durations.map(d => (
            <label className="ootb-chip" key={d.label}>
              <input name={id} type="radio" checked={timer?.label === d.label} onChange={() => {
                const ms = typeof d.ms === 'function' ? d.ms() : d.ms;
                if (!Number.isFinite(ms) || ms <= 0) throw new RangeError('Duration must be positive milliseconds.');
                setTimer({ label: d.label, end: Date.now() + ms });
              }} />
              {d.label}
            </label>
          ))}
        </div>
      )}
      {value && timer ? <span role="timer"><Countdown key={timer.end} end={timer.end} /></span>
        : <span role="status">{value ? 'Stays on until you turn it off.' : expired ? 'Turned itself off, as planned.' : ''}</span>}
    </div>
  );
}
