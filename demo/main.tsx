import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { When } from '../src';
import '../src/when/when.css';

function Demo() {
  const [value, setValue] = useState(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1, 9);
  });
  return (
    <>
      <When label="Meeting starts" value={value} onChange={setValue} />
      <p>onChange: {value.toString()}</p>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Demo /></StrictMode>);
