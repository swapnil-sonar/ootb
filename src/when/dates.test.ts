import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fmtDay, homeView, monthView, nudge, parseWhen, stepMinutes } from './dates';

// Monday 28 December 2026, 10:00
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 28, 10));
});
afterEach(() => vi.useRealTimers());

const current = new Date(2026, 11, 29, 9);

describe('parseWhen', () => {
  it.each([
    ['tomorrow 3pm', new Date(2026, 11, 29, 15)],
    ['next fri', new Date(2027, 0, 8, 9)],
    ['fri', new Date(2027, 0, 1, 9)],
    ['in 2 weeks', new Date(2027, 0, 11, 9)],
    ['in 90 minutes', new Date(2026, 11, 28, 11, 30)],
    ['25 dec 9:30', new Date(2027, 11, 25, 9, 30)],
    ['tonight', new Date(2026, 11, 28, 20)],
    ['noon', new Date(2026, 11, 29, 12)],
  ])('%s', (text, expected) => {
    expect(parseWhen(text, current)?.date).toEqual(expected);
  });

  it('rejects impossible and unknown input', () => {
    expect(parseWhen('31 feb', current)).toEqual({ error: 'That date or time does not exist.', hard: true });
    expect(parseWhen('13pm', current)?.hard).toBe(true);
    expect(parseWhen('tomorrow banana', current)).toEqual({ error: 'No match yet for "banana".' });
    expect(parseWhen('  ', current)).toBeNull();
  });
});

describe('helpers', () => {
  it('nudges the time by quarter hours, wrapping within the same day', () => {
    expect(nudge(new Date(2026, 11, 29, 9, 7), 'time', 1)).toEqual(new Date(2026, 11, 29, 9, 15));
    expect(nudge(new Date(2026, 11, 29, 23, 45), 'time', 1)).toEqual(new Date(2026, 11, 29, 0, 0));
  });

  it('steps onto the next multiple and stops at the ends of the day', () => {
    expect(stepMinutes(new Date(2026, 11, 29, 9, 7), 5)).toEqual(new Date(2026, 11, 29, 9, 10));
    expect(stepMinutes(new Date(2026, 11, 29, 9, 7), -5)).toEqual(new Date(2026, 11, 29, 9, 5));
    expect(stepMinutes(new Date(2026, 11, 29, 23, 55), 5)).toBeNull();
  });

  it('opens near dates on this week and others on their month', () => {
    expect(homeView(new Date(2027, 0, 30))).toEqual(new Date(2026, 11, 28));
    expect(homeView(new Date(2029, 7, 15))).toEqual(monthView(2029, 7));
  });

  it('adds the year only outside the current one', () => {
    expect(fmtDay(new Date(2026, 11, 29))).toBe('Tue 29 Dec');
    expect(fmtDay(new Date(2027, 0, 8))).toBe('Fri 8 Jan 2027');
  });
});
