import { expect, test } from 'vitest';
import { upgrades } from '../web/src/trial.ts';

const pass = (e: string, k: string) => `FDP.${Buffer.from(JSON.stringify({ e, k, exp: 1, v: 1 })).toString('base64url')}.x`;

test('only a paid pass for the same email takes over an open trial', () => {
  expect(upgrades(pass('a@b.co', 'paid'), 'a@b.co')).toBe(true);
  expect(upgrades(pass('a@b.co', 'trial'), 'a@b.co')).toBe(false);
  expect(upgrades(pass('z@b.co', 'paid'), 'a@b.co')).toBe(false);
  expect(upgrades('nonsense', 'a@b.co')).toBe(false);
});
