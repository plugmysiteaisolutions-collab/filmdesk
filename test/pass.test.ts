// @vitest-environment node
import { expect, test } from 'vitest';
import { passEnds } from '../web/src/trial.ts';

test('a pass says for itself when it runs out, so a refused one is not mistaken for an ended trial', () => {
  const body = Buffer.from(JSON.stringify({ e: 'a@b.co', exp: 1234 })).toString('base64url');
  expect(passEnds(`FDP.${body}.x`)).toBe(1234);
  expect(passEnds('nonsense')).toBe(0);
});
