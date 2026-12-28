# ootb

React controls that rethink the standard ones. The first is **When**, a date and time picker.

## When

```tsx
import { useState } from 'react';
import { When } from 'ootb';
import 'ootb/style.css';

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

### Theming

The default theme is dark. To change colours, override these CSS variables: `--ootb-bg`, `--ootb-shade`, `--ootb-surface`, `--ootb-line`, `--ootb-text`, `--ootb-muted`, `--ootb-accent`, `--ootb-accent-soft`, `--ootb-ink`, `--ootb-ok`, `--ootb-danger`.

## Development

```sh
npm install
npm run dev     # demo at http://localhost:5173
npm test
npm run build   # dist/: ootb.js, ootb.css, type declarations
```

The HTML design mockups the controls come from are in [mockups/](mockups/).
