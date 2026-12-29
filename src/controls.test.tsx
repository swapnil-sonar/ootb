import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { Action, AnyOf, Field, Icon, OneOf, Switch } from './index';

afterEach(() => vi.useRealTimers());

it('runs only the chosen edge and undoes that command', async () => {
  vi.useFakeTimers();
  const onAction = vi.fn(), save = vi.fn(), undo = vi.fn();
  render(<Action label="Send" onAction={onAction} edges={{ left: { label: 'Save', onAction: save, onUndo: undo } }} />);
  const send = screen.getByRole('button', { name: 'Send' });
  fireEvent.keyDown(send, { key: 'ArrowLeft' });
  await act(async () => { fireEvent.keyDown(send, { key: 'Enter' }); });
  expect(save).toHaveBeenCalledOnce();
  expect(onAction).not.toHaveBeenCalled();
  fireEvent.click(send);
  expect(undo).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(400));
  await act(async () => { fireEvent.click(send); });
  expect(undo).toHaveBeenCalledOnce();
});

it('cancels an early release and surfaces a failed confirmed action', async () => {
  vi.useFakeTimers();
  const remove = vi.fn().mockRejectedValue(new Error('Not permitted'));
  render(<Action label="Delete" hold onAction={remove} />);
  const button = screen.getByRole('button');
  fireEvent.keyDown(button, { key: 'Enter' });
  fireEvent.keyUp(button, { key: 'Enter' });
  act(() => vi.advanceTimersByTime(1200));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.keyDown(button, { key: 'Enter' });
  await act(() => vi.advanceTimersByTimeAsync(1200));
  expect(remove).toHaveBeenCalledOnce();
  expect(screen.getByRole('alert').textContent).toBe('Not permitted');
});

it('previews a single choice without changing the selection until release', async () => {
  const user = userEvent.setup(), change = vi.fn();
  render(<OneOf label="Size" options={['Small', 'Large']} value="Small" onChange={change}
    preview={(item, pending) => pending && `Preview: ${item}`} />);
  const large = screen.getByRole('radio', { name: 'Large' });
  await user.hover(large);
  expect(screen.getByText('Preview: Large')).toBeTruthy();
  expect(change).not.toHaveBeenCalled();
  await user.click(large);
  expect(change).toHaveBeenCalledExactlyOnceWith('Large');
});

it('discards a search on Escape and starts a fresh query on the next key', async () => {
  const user = userEvent.setup(), change = vi.fn();
  render(<OneOf roller label="Country" options={['Finland', 'India', 'Indonesia']} value="Finland" onChange={change} />);
  await user.click(screen.getByRole('combobox'));
  await user.keyboard('in{Escape}');
  expect(change).not.toHaveBeenCalled();
  await user.keyboard('in{ArrowDown}{Enter}');
  expect(change).toHaveBeenCalledExactlyOnceWith('Indonesia');
});

it('shrinks a dragged range, clears from a selected item and extends with Shift', async () => {
  const user = userEvent.setup();
  function Days() {
    const [value, set] = useState<string[]>([]);
    return <AnyOf label="Days" options={['Mon', 'Tue', 'Wed']} value={value} onChange={set} />;
  }
  render(<Days />);
  const [mon, tue, wed] = screen.getAllByRole('option');
  await user.pointer([{ keys: '[MouseLeft>]', target: mon }, { target: wed }, { target: tue }, '[/MouseLeft]']);
  expect(screen.getAllByRole('option', { selected: true })).toEqual([mon, tue]);
  await user.pointer([{ keys: '[MouseLeft>]', target: tue }, { target: mon }, '[/MouseLeft]']);
  expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0);
  mon.focus();
  await user.keyboard(' {Shift>}{ArrowRight}{/Shift}');
  expect(screen.getAllByRole('option', { selected: true })).toEqual([mon, tue]);
});

it('replaces a switch deadline and cancels it on manual off', () => {
  vi.useFakeTimers();
  const change = vi.fn();
  const props = { label: 'Quiet', off: 'Ring', on: 'Mute', onChange: change,
    durations: [{ label: 'Short', ms: 500 }, { label: 'Long', ms: () => 2000 }] };
  const { rerender } = render(<Switch {...props} value />);
  fireEvent.click(screen.getByLabelText('Short'));
  fireEvent.click(screen.getByLabelText('Long'));
  act(() => vi.advanceTimersByTime(500));
  expect(change).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1500));
  expect(change).toHaveBeenCalledExactlyOnceWith(false);
  fireEvent.click(screen.getByLabelText('Short'));
  rerender(<Switch {...props} value={false} />);
  act(() => vi.advanceTimersByTime(500));
  expect(change).toHaveBeenCalledOnce();
});

it('offers an email correction and only applies it on confirmation', async () => {
  const user = userEvent.setup(), change = vi.fn();
  render(<Field label="Email" kind="email" value="priya@gmial.com" onChange={change} />);
  expect(screen.getByText('Use priya@gmail.com')).toBeTruthy();
  expect(change).not.toHaveBeenCalled();
  await user.click(screen.getByRole('textbox'));
  await user.keyboard('{Enter}');
  expect(change).toHaveBeenCalledExactlyOnceWith('priya@gmail.com');
});

it('formats pasted digits and updates the checksum after an edit', async () => {
  const user = userEvent.setup();
  function Card() {
    const [value, set] = useState('');
    return <Field kind="card" label="Card" value={value} onChange={set} />;
  }
  render(<Card />);
  const input = screen.getByRole('textbox');
  await user.click(input);
  await user.paste('4242424242424242');
  expect(screen.getByDisplayValue('4242 4242 4242 4242')).toBe(input);
  expect(screen.getByText('Checksum passed.')).toBeTruthy();
  await user.keyboard('{Backspace}1');
  expect(input.getAttribute('aria-invalid')).toBe('true');
});

it('redraws an icon only when its name changes', () => {
  const { container, rerender } = render(<Icon name="menu" label="Menu" />);
  const shape = () => container.querySelector('g')!;
  const first = shape();
  expect(screen.getByRole('img', { name: 'Menu' })).toBeTruthy();
  rerender(<Icon name="menu" label="Open menu" />);
  expect(shape()).toBe(first);
  expect(first.hasAttribute('data-draw')).toBe(false);
  rerender(<Icon name="close" />);
  expect(shape()).not.toBe(first);
  expect(shape().hasAttribute('data-draw')).toBe(true);
  expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
});

it('strikes icons through, each behind its own mask', () => {
  const { container } = render(<><Icon name="bell" /><Icon name="mic" off={false} /><Icon name="eye" off /></>);
  const [bell, mic, eye] = [...container.querySelectorAll('svg')];
  const masked = (svg: Element) => svg.querySelector('g')!.getAttribute('mask') === `url(#${svg.querySelector('mask')!.id})`;
  expect(bell.querySelector('mask, [data-slash]')).toBeNull();
  expect([mic.hasAttribute('data-off'), eye.hasAttribute('data-off')]).toEqual([false, true]);
  expect(masked(mic) && masked(eye)).toBe(true);
  expect(mic.querySelector('mask')!.id).not.toBe(eye.querySelector('mask')!.id);
});
