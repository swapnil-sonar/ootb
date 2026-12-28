import { useEffect, useId, useRef, useState } from 'react';

type Edge = 'top' | 'right' | 'bottom' | 'left';
const arrows: Record<string, Edge> = { ArrowUp: 'top', ArrowRight: 'right', ArrowDown: 'bottom', ArrowLeft: 'left' };
const HOLD = 1100, UNDO = 4000;

interface Command {
  label: string;
  onAction: () => void | Promise<void>;
  onUndo?: () => void | Promise<void>;
  busy?: string;
  done?: string;
}

export type ActionProps = Command & (
  | { hold: true; edges?: never }
  | { hold?: false; edges?: Partial<Record<Edge, Command>> }
);

export function Action(props: ActionProps) {
  const help = useId();
  const [phase, setPhase] = useState<'idle' | 'hint' | 'holding' | 'busy' | 'done' | 'undone'>('idle');
  const [command, setCommand] = useState<Command>(props);
  const [error, setError] = useState('');
  const [hot, setHot] = useState<Edge | null>(null);
  const [open, setOpen] = useState(false);
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const timer = useRef<number>(0);
  const undoAt = useRef(0);
  const edges = Object.entries(props.edges ?? {});
  const idle = phase === 'idle' || phase === 'hint';
  const undoable = phase === 'done' && !!command.onUndo;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase !== 'done' && phase !== 'undone' && phase !== 'hint') return;
    const id = window.setTimeout(() => setPhase('idle'), undoable ? UNDO : phase === 'hint' ? 1600 : 900);
    return () => clearTimeout(id);
  }, [phase, undoable]);

  function cancel() {
    clearTimeout(timer.current);
    press.current = null;
    setHot(null);
    setOpen(false);
    if (phase === 'holding') setPhase('hint');
  }

  async function run(action: Command, undo = false) {
    const invoke = undo ? action.onUndo : action.onAction;
    if (!invoke) return;
    cancel();
    setError('');
    setCommand(action);
    setPhase('busy');
    try {
      await invoke();
      undoAt.current = Date.now() + 350;
      setPhase(undo ? 'undone' : 'done');
    } catch (err) {
      setError((err instanceof Error ? err.message : String(err)) || 'Action failed.');
      setPhase('idle');
    }
  }

  function start() {
    if (!idle) return;
    if (props.hold) {
      setPhase('holding');
      timer.current = window.setTimeout(() => run(props), HOLD);
    } else setOpen(true);
  }

  function activate() {
    if (undoable && Date.now() >= undoAt.current) void run(command, true);
    else if (idle && !props.hold) {
      const action = hot ? props.edges?.[hot] : props;
      if (action) void run(action);
    }
  }

  const text = {
    idle: props.label, hint: 'Hold to confirm', holding: 'Keep holding…', busy: command.busy ?? 'Working…',
    done: command.done ?? 'Done', undone: 'Undone',
  }[phase];

  return (
    <span className="ootb-action" data-phase={phase} data-open={idle && open || undefined}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) cancel(); }}>
      <button type="button" className="ootb-main" aria-describedby={help} aria-live="polite"
        aria-disabled={!idle && !undoable} aria-busy={phase === 'busy'}
        data-hold={props.hold || undefined} data-undo={undoable || undefined}
        style={{ animationDuration: `${undoable ? UNDO : HOLD}ms` }}
        onPointerDown={e => {
          if (e.button !== 0 || press.current) return;
          if (undoable) return activate();
          if (!idle) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          press.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          setHot(null);
          start();
        }}
        onPointerMove={e => {
          const p = press.current;
          if (p?.id !== e.pointerId) return;
          const dx = e.clientX - p.x, dy = e.clientY - p.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 26) return setHot(null);
          const edge = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'bottom' : 'top';
          if (distance > 170 || !props.edges?.[edge]) cancel();
          else setHot(edge);
        }}
        onPointerUp={e => {
          if (press.current?.id !== e.pointerId) return;
          press.current = null;
          if (phase === 'holding') cancel();
          else activate();
        }}
        onPointerCancel={cancel}
        onContextMenu={e => { if (props.hold) e.preventDefault(); }}
        onKeyDown={e => {
          const edge = arrows[e.key];
          if (e.key === 'Escape') cancel();
          else if (idle && props.edges?.[edge]) { e.preventDefault(); setOpen(true); setHot(edge); }
          else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) {
              if (idle && props.hold) start();
              else activate();
            }
          }
        }}
        onKeyUp={e => { if (phase === 'holding' && (e.key === 'Enter' || e.key === ' ')) cancel(); }}
        onClick={e => { if (!e.detail) activate(); }}>
        <span>{text}{undoable && ' · Undo'}</span>
      </button>
      <span id={help} hidden>{props.hold ? 'Hold to confirm' : edges.map(([edge, a]) => `${edge}: ${a.label}`).join(', ')}</span>
      {idle && edges.map(([edge, a]) => (
        <span key={edge} className="ootb-edge" data-edge={edge}>
          <button type="button" className="ootb-chip" tabIndex={-1} data-hot={edge === hot || undefined}
            onClick={() => run(a)}>{a.label}</button>
        </span>
      ))}
      {error && <span role="alert">{error}</span>}
    </span>
  );
}
