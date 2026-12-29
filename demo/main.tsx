import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Action, AnyOf, Field, Icon, iconNames, OneOf, Switch, When } from '../src';
import '../src/style.css';
import '../src/when/when.css';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const countries = ['Australia', 'Brazil', 'Canada', 'France', 'Germany', 'India', 'Indonesia', 'Japan', 'Spain', 'United Kingdom'];
const densities = ['Compact', 'Comfortable', 'Spacious'];

function Actions() {
  const [result, setResult] = useState('Ready');
  const command = (label: string, done: string) => ({
    label, done,
    onAction: async () => {
      await new Promise(resolve => setTimeout(resolve, 800));
      setResult(done);
    },
    onUndo: () => setResult('Undone'),
  });
  return (
    <section>
      <h2>Action</h2>
      <p>Hover or slide for more actions. Hold to confirm deletion.</p>
      <div className="actions">
        <Action {...command('Send', 'Sent')} busy="Sending…" edges={{
          top: command('Schedule', 'Scheduled'), left: command('Draft', 'Draft saved'), right: command('Archive', 'Archived'),
        }} />
        <Action hold {...command('Delete project', 'Deleted')} />
      </div>
      <p role="status">{result}</p>
    </section>
  );
}

function Icons() {
  const [on, setOn] = useState(false);
  const [off, setOff] = useState<string[]>([]);
  return (
    <section>
      <h2>Icon</h2>
      <p>Click an icon to strike it through. The four in the button redraw or turn with its state.</p>
      <div className="icons">
        {iconNames.map(name => (
          <button key={name} type="button" aria-pressed={off.includes(name)}
            onClick={() => setOff(off.includes(name) ? off.filter(n => n !== name) : [...off, name])}>
            <Icon name={name} off={off.includes(name)} />{name}
          </button>
        ))}
      </div>
      <button type="button" className="ootb-chip states" aria-pressed={on} onClick={() => setOn(!on)}>
        <Icon plain name={on ? 'close' : 'menu'} /><Icon plain name={on ? 'pause' : 'play'} />
        <Icon plain name={on ? 'moon' : 'sun'} /><Icon plain name="chevron" turn={on ? 1 : 0} />
        Change state
      </button>
    </section>
  );
}

function Demo() {
  const [density, setDensity] = useState('Comfortable');
  const [country, setCountry] = useState('Germany');
  const [repeat, setRepeat] = useState<string[]>([]);
  const [quiet, setQuiet] = useState(false);
  const [email, setEmail] = useState('');
  const [card, setCard] = useState('');
  const [value, setValue] = useState(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1, 9);
  });
  return (
    <>
      <h1>ootb</h1>
      <p>React controls you can try below. <a href="https://github.com/swapnil-sonar/ootb">Source and docs</a></p>
      <Actions />
      <section>
        <h2>OneOf</h2>
        <OneOf label="Density" options={densities} value={density} onChange={setDensity}
          preview={(item, pending) => (
            <div className="preview" style={{ paddingBlock: 4 + densities.indexOf(item) * 10 }}>
              {pending ? 'Preview' : 'Current'}: {item} spacing
            </div>
          )} />
        <OneOf roller label="Country" options={countries} value={country} onChange={setCountry} />
      </section>
      <section>
        <h2>AnyOf</h2>
        <p>Drag across days to change when this repeats.</p>
        <AnyOf label="Repeat on" options={days} value={repeat} onChange={setRepeat}
          renderOption={day => day.slice(0, 3)}
          summary={s => !s.length ? 'Never' : s.length === 7 ? 'Every day'
            : s.join() === days.slice(0, 5).join() ? 'Every weekday' : s.map(d => d.slice(0, 3)).join(', ')} />
      </section>
      <section>
        <h2>Switch</h2>
        <Switch label="Do not disturb" off="Notifications reach you" on="Notifications are held back"
          value={quiet} onChange={setQuiet} durations={[
            { label: 'for 30 seconds', ms: 30000 },
            { label: 'for 1 hour', ms: 3600000 },
            { label: 'until 8 AM tomorrow', ms: () => {
              const t = new Date();
              return +new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1, 8) - +t;
            } },
          ]} />
      </section>
      <section>
        <h2>Field</h2>
        <p>Try priya@gmial.com and the test number 4242 4242 4242 4242. Do not enter real card details.</p>
        <Field kind="email" label="Email" value={email} onChange={setEmail} />
        <Field kind="card" label="Card number" value={card} onChange={setCard} />
      </section>
      <section>
        <h2>When</h2>
        <When label="Meeting starts" value={value} onChange={setValue} />
        <p>onChange: {value.toString()}</p>
      </section>
      <Icons />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Demo /></StrictMode>);
