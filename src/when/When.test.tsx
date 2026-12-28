import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { When } from './When';

// Monday 28 December 2026; the control starts on Tuesday 29 December, 9:00 AM
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 28, 10));
});
afterEach(() => vi.useRealTimers());

function setup() {
  function Harness() {
    const [value, setValue] = useState(new Date(2026, 11, 29, 9));
    return <When label="Meeting starts" value={value} onChange={setValue} />;
  }
  render(<Harness />);
  const day = screen.getByRole('spinbutton', { name: 'Day' });
  const time = screen.getByRole('spinbutton', { name: 'Time' });
  return { user: userEvent.setup(), day, time };
}

it('nudges the day and the time from the keyboard', async () => {
  const { user, day, time } = setup();
  day.focus();
  await user.keyboard('{ArrowUp}');
  expect(day.getAttribute('aria-valuetext')).toBe('Wednesday 30 December 2026');
  expect(screen.getByText('in 2 days')).toBeTruthy();
  time.focus();
  await user.keyboard('{PageUp}{ArrowDown}');
  expect(time.getAttribute('aria-valuetext')).toBe('9:45 AM');
});

it('opens the calendar on this week and keeps the time when a day is picked', async () => {
  const { user, day, time } = setup();
  day.focus();
  await user.keyboard('{Enter}');
  expect(day.hasAttribute('data-active')).toBe(true);
  expect(screen.getByRole('button', { name: 'Monday 28 December 2026' }).getAttribute('aria-current')).toBe('date');
  expect(screen.getByRole('button', { name: 'Tuesday 29 December 2026' }).getAttribute('aria-pressed')).toBe('true');
  await user.click(screen.getByRole('button', { name: 'Friday 1 January 2027' }));
  expect(day.getAttribute('aria-valuetext')).toBe('Friday 1 January 2027');
  expect(time.getAttribute('aria-valuetext')).toBe('9:00 AM');
});

it('jumps to a month and year, and Esc closes the jump panel before the picker', async () => {
  const { user, day } = setup();
  day.focus();
  await user.keyboard('{Enter}');
  const title = screen.getByRole('button', { name: 'January 2027' });
  await user.click(title);
  expect(title.getAttribute('aria-expanded')).toBe('true');
  await user.click(screen.getByRole('button', { name: '2029' }));
  await user.click(screen.getByRole('button', { name: 'August' }));
  expect(title.textContent).toBe('August 2029');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Wednesday 1 August 2029' }));

  await user.click(title);
  await user.keyboard('{Escape}');
  expect(title.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(title);
  await user.keyboard('{Escape}');
  expect(day.hasAttribute('data-active')).toBe(false);
  expect(document.activeElement).toBe(day);
});

it('moves through the calendar with the keyboard, shifting the view as needed', async () => {
  const { user, day } = setup();
  day.focus();
  await user.keyboard('{Enter}');
  screen.getByRole('button', { name: 'Tuesday 29 December 2026' }).focus();
  await user.keyboard('{ArrowLeft}{ArrowLeft}');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sunday 27 December 2026' }));
  expect(screen.getByRole('button', { name: 'December 2026' })).toBeTruthy();
  await user.keyboard('{PageDown}{PageDown}');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Saturday 27 February 2027' }));
  expect(screen.getByRole('button', { name: 'February 2027' })).toBeTruthy();
});

it('sets the time on the bar and with the 5 minute buttons', async () => {
  const { user, time } = setup();
  time.focus();
  await user.keyboard('{Enter}');
  screen.getByRole('slider', { name: 'Time of day' }).focus();
  await user.keyboard('{ArrowRight}{End}');
  expect(time.getAttribute('aria-valuetext')).toBe('11:45 PM');
  await user.click(screen.getByRole('button', { name: '5 minutes later' }));
  await user.click(screen.getByRole('button', { name: '5 minutes later' }));
  await user.click(screen.getByRole('button', { name: '5 minutes later' }));
  expect(time.getAttribute('aria-valuetext')).toBe('11:55 PM');
});

it('previews typed text and saves it on Enter', async () => {
  const { user, day, time } = setup();
  const input = screen.getByRole('textbox', { name: 'Type a date or time' });
  await user.type(input, '31 feb');
  expect(screen.getByText('That date or time does not exist.').getAttribute('data-state')).toBe('bad');
  await user.clear(input);
  await user.type(input, 'next fri 2pm');
  expect(screen.getByText('Friday 8 January 2027, 2:00 PM (in 11 days). Press Enter to save.')).toBeTruthy();
  await user.keyboard('{Enter}');
  expect(day.getAttribute('aria-valuetext')).toBe('Friday 8 January 2027');
  expect(time.getAttribute('aria-valuetext')).toBe('2:00 PM');
  expect((input as HTMLInputElement).value).toBe('');
});
