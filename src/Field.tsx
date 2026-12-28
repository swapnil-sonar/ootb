import { useId, useLayoutEffect, useRef, useState } from 'react';

export interface FieldProps {
  kind: 'email' | 'card';
  label: string;
  value: string;
  onChange: (value: string) => void;
}

interface Feedback {
  state: 'empty' | 'progress' | 'good' | 'warn' | 'bad';
  text: string;
  fix?: string;
}

const typos = new Map([
  ['gmial.com', 'gmail.com'], ['gmal.com', 'gmail.com'], ['gamil.com', 'gmail.com'],
  ['gmail.con', 'gmail.com'], ['gmail.cmo', 'gmail.com'], ['hotmial.com', 'hotmail.com'],
  ['hotmail.con', 'hotmail.com'], ['outlok.com', 'outlook.com'], ['outlook.con', 'outlook.com'],
  ['yaho.com', 'yahoo.com'], ['yahoo.con', 'yahoo.com'],
]);

function email(value: string): Feedback {
  if (!value) return { state: 'empty', text: 'Enter your email address.' };
  if (value.includes(',')) return { state: 'warn', text: 'Use a full stop instead of a comma.', fix: value.replaceAll(',', '.') };
  const [name, domain, extra] = value.split('@');
  if (extra !== undefined) return { state: 'bad', text: 'There should be only one @.' };
  if (!name) return { state: 'bad', text: 'Something is missing before the @.' };
  if (domain === undefined) return { state: 'progress', text: 'Keep going: next comes an @.' };
  if (!domain) return { state: 'progress', text: 'Now the domain, such as gmail.com.' };
  const fix = typos.get(domain.toLowerCase());
  if (fix) return { state: 'warn', text: `Did you mean ${fix}?`, fix: `${name}@${fix}` };
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(domain)) return { state: 'progress', text: 'Finish the ending, such as .com.' };
  return { state: 'good', text: 'Address looks good.' };
}

function card(digits: string): Feedback {
  if (!digits) return { state: 'empty', text: 'Enter the 16 digits on the card.' };
  if (digits.length < 16) return { state: 'progress', text: `${digits.length} of 16 digits.` };
  // Luhn for a 16-digit number: double alternate digits from the left.
  const sum = [...digits].reduce((total, digit, i) => {
    const n = Number(digit) * (i % 2 ? 1 : 2);
    return total + (n > 9 ? n - 9 : n);
  }, 0);
  return digits.length === 16 && sum % 10 === 0
    ? { state: 'good', text: 'Checksum passed.' }
    : { state: 'bad', text: 'Check the digits against your card.' };
}

const group = (s: string) => s.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
const compact = (s: string) => s.replace(/\s/g, '');

export function Field({ kind, label, value, onChange }: FieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const [note, setNote] = useState('');
  const numeric = kind === 'card';
  const format = numeric ? group : compact;
  const formatted = format(value);
  const digits = numeric ? compact(formatted) : '';
  const { state, text, fix } = numeric ? card(digits) : email(formatted);
  function applyFix() {
    if (!fix) return;
    setNote('');
    onChange(fix);
    input.current?.focus();
  }
  useLayoutEffect(() => {
    if (caret.current === null) return;
    input.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  return (
    <div className="ootb-field" data-state={state}>
      <label htmlFor={id}>{label}</label>
      <input ref={input} id={id} type="text" inputMode={numeric ? 'numeric' : 'email'}
        autoCapitalize="none" autoComplete="off" spellCheck={false} value={formatted}
        aria-invalid={state === 'bad'} aria-describedby={`${id}-message`}
        onChange={e => {
          const el = e.currentTarget, raw = el.value, next = format(raw);
          const pos = format(raw.slice(0, el.selectionStart ?? raw.length)).length;
          if (!numeric) setNote(raw !== next ? 'Spaces removed.' : '');
          else if (/[^\d\s]/.test(raw)) setNote('Only digits are kept.');
          else setNote(compact(raw).length > 16 ? 'Extra digits were left out.' : '');
          if (next === formatted) {
            el.value = next;
            el.setSelectionRange(pos, pos);
          } else {
            caret.current = pos;
            onChange(next);
          }
        }}
        onBlur={() => setNote('')}
        onKeyDown={e => { if (e.key === 'Enter' && fix) { e.preventDefault(); applyFix(); } }} />
      <div>
        <span id={`${id}-message`} aria-live="polite">{note && `${note} `}{text}</span>
        {fix && <button type="button" className="ootb-chip" onClick={applyFix}>Use {fix}</button>}
      </div>
      {numeric && <progress aria-label="Digits entered" max={16} value={digits.length} />}
    </div>
  );
}
