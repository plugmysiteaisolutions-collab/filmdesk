import { expect, test } from 'vitest';
import { daysLeft, TRIAL_DAYS } from '../src/core/trial.ts';
import { codeEnds, makeCode } from '../src/site/access.ts';

const secret = 'test-only-secret-that-is-long-enough';
test('the trial runs out after its days', () => {
  expect(daysLeft(0, 0)).toBe(TRIAL_DAYS); expect(daysLeft(0, TRIAL_DAYS * 864e5 - 1)).toBe(1); expect(daysLeft(0, TRIAL_DAYS * 864e5)).toBe(0);
});
test('a code works until its date and cannot be changed', () => {
  const code = makeCode(31, secret, 0);
  expect(codeEnds(code, secret, 0)).toBeGreaterThan(31 * 864e5);
  expect(codeEnds(code, secret, 40 * 864e5)).toBe(0);
  expect(codeEnds(code.replace('FD-1970', 'FD-2070'), secret, 0)).toBe(0);
  expect(codeEnds(code, 'another-secret-that-is-long-enough', 0)).toBe(0);
  expect(codeEnds(code, '', 0)).toBe(0);
});
