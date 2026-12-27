import { expect, test } from 'vitest';
import { timeLeft } from '../src/core/trial.ts';

test('the countdown moves within the first day', () => {
  const ends = 7 * 864e5;
  expect(timeLeft(ends, 0)).toBe('7 days 0 hours');
  expect(timeLeft(ends, 5 * 36e5)).toBe('6 days 19 hours');
  expect(timeLeft(ends, ends - 36e5 - 300_000)).toBe('1 hour 5 min');
  expect(timeLeft(ends, ends + 1)).toBe('0 min');
});
