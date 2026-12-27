import { expect, test } from 'vitest';
import { timeLeft } from '../src/core/trial.ts';

test('the countdown moves within the first day', () => {
  const ends = 7 * 864e5;
  expect(timeLeft(ends, 0)).toBe('7 days 0 hours');
  expect(timeLeft(ends, 5 * 36e5)).toBe('6 days 19 hours');
  expect(timeLeft(ends, ends - 36e5 - 300_000)).toBe('1 hour 5 min');
  expect(timeLeft(ends, ends + 1)).toBe('0 min');
});

test('buying one ad keeps the studio open for two weeks after the trial, without the paid plan', async () => {
  const kept = new Map([['filmdesk.access', JSON.stringify({ started: 1, signin: 'https://x.example', kind: 'trial', until: 1, pass: 'old' })]]);
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) }, dispatchEvent: () => true });
  const { access, adBought, needAccess } = await import('../web/src/trial.ts');
  expect(access().open).toBe(false); expect(needAccess).toThrow();
  adBought(Date.now() + 14 * 864e5); expect(access()).toMatchObject({ open: true, paid: false, left: 14 }); expect(needAccess).not.toThrow();
});
