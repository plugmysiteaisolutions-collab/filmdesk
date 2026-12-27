// @vitest-environment node
import { expect, test } from 'vitest';
import { passEnds, PEEK_MINUTES, peekEnds } from '../web/src/trial.ts';

test('a pass says for itself when it runs out, so a refused one is not mistaken for an ended trial', () => {
  const body = Buffer.from(JSON.stringify({ e: 'a@b.co', exp: 1234 })).toString('base64url');
  expect(passEnds(`FDP.${body}.x`)).toBe(1234);
  expect(passEnds('nonsense')).toBe(0);
});

test('a new visitor gets a short look before sign-up, counted from the first visit', () => {
  expect(peekEnds(undefined, 1000)).toBe(1000 + PEEK_MINUTES * 6e4);
  expect(peekEnds(1000, 1000 + PEEK_MINUTES * 6e4 - 1)).toBeGreaterThan(0);
  expect(peekEnds(1000, 1000 + PEEK_MINUTES * 6e4)).toBe(0);
});
