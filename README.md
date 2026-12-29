# ootb

Six React 19 controls and an icon set. Import `ootb/style.css` once. **[Try them online](https://swapnil-sonar.github.io/ootb/)**, or read the [demo source](demo/main.tsx).

```tsx
import { Action, AnyOf, Field, Icon, OneOf, Switch, When } from 'ootb';
import 'ootb/style.css';
```

## Action

```tsx
<Action label="Send" onAction={send} onUndo={undoSend}
  edges={{ top: { label: 'Schedule', onAction: schedule } }} />
<Action hold label="Delete" onAction={remove} />
```

Hover or slide toward an edge (`top`, `right`, `bottom`, `left`), or use arrows and Enter. Each action accepts sync or async callbacks, `busy` and `done` labels, and optional four-second undo. Use `hold` instead of edges to require a 1.1-second press.

## OneOf and AnyOf

Use unique strings for `options`. `OneOf` takes a string; `AnyOf` takes an array.

```tsx
<OneOf label="Density" options={sizes} value={size} onChange={setSize}
  preview={(item, pending) => pending ? `Preview: ${item}` : item} />
<OneOf roller label="Country" options={countries} value={country} onChange={setCountry} />
<AnyOf label="Days" options={days} value={selected} onChange={setSelected} />
```

- **OneOf:** hover or slide to preview. For longer lists, `roller` supports typing, scrolling and dragging. Enter or blur commits; Escape cancels.
- **AnyOf:** drag to select or clear a range, or use Space and Shift+arrows. Use `vertical` for lists, `renderOption` for custom rows, and `summary` and `actions` for the selection bar.

## Switch and Field

```tsx
<Switch label="Quiet mode" off="Ring" on="Mute" value={quiet} onChange={setQuiet}
  durations={[{ label: 'For an hour', ms: 3600000 }]} />
<Field kind="email" label="Email" value={email} onChange={setEmail} />
```

- **Switch:** optional durations accept milliseconds or a function returning milliseconds. Expiry calls `onChange(false)` while mounted.
- **Field:** `email` suggests fixes; Enter applies one. `card` groups 16 digits and checks the Luhn checksum locally. `onChange` receives the formatted string. A checksum does not verify a payment.

## When

```tsx
import { useState } from 'react';

function Example() {
  const [value, setValue] = useState(new Date());
  return <When label="Meeting starts" value={value} onChange={setValue} />;
}
```

| Prop | Type | |
| --- | --- | --- |
| `label` | `string` | Shown above the control and used as its accessible name. |
| `value` | `Date` | The selected date and time. |
| `onChange` | `(value: Date) => void` | Called on every change, including each step of a drag. |

How it works:

- **Drag** the day or the time sideways to change it by a day or by 15 minutes.
- **Click** the day to see six weeks, starting with this week. Click the month name to jump to any month or year.
- **Click** the time to see the whole day as one bar. It snaps to 15 minutes; the lighter part is 9 AM to 6 PM. Use −5 min and +5 min for exact times.
- **Type**, for example `tomorrow 3pm`, `next fri`, `in 2 weeks`, `25 dec 9:30` or `tonight`. A preview shows what was understood, and <kbd>Enter</kbd> saves it.
- **Keyboard:**
  - <kbd>↑</kbd> <kbd>↓</kbd> change the focused part.
  - <kbd>PgUp</kbd> <kbd>PgDn</kbd> jump a week or an hour.
  - <kbd>Enter</kbd> opens the picker and <kbd>Esc</kbd> closes it.
  - Inside the calendar, the arrow keys move between days.

## Icon

```tsx
<Icon name="bell" off={muted} label={muted ? 'Muted' : 'Notifications on'} />
<Icon name={open ? 'close' : 'menu'} />
<Icon name="chevron" turn={open ? 1 : 0} />
```

36 two-tone icons, exported as `iconNames`: check, close, plus, minus, chevron, arrow, menu, more, play, pause, search, settings, home, user, bell, mail, calendar, clock, card, lock, eye, mic, heart, star, link, copy, edit, trash, archive, send, download, undo, info, alert, sun, moon.

- **State:** changing `name` redraws the icon, `off` strikes any icon through, and `turn` rotates it by quarter turns. Pass `off` as a boolean, not `undefined`, to animate it.
- **Look:** size follows `font-size` and colour follows `color`. The second tone is `--ootb-accent`; `plain` uses one colour, for icons on a coloured background.
- **Accessibility:** `label` names the icon. Without it the icon is hidden from assistive technology. Other props go to the `<svg>`.

## Theming

Override the [theme variables](src/style.css) on a parent, e.g. `--ootb-accent: #84caff`.

## Development

```sh
npm install
npm run dev     # demo at http://localhost:5173
npm test
npm run build   # dist/: ootb.js, ootb.css, type declarations
npm run build:demo  # site/: the online demo, deployed to GitHub Pages on push to main
```

The HTML design mockups the controls come from are in [mockups/](mockups/).
