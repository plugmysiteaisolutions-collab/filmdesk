import { expect, test } from 'vitest';
import { daysLeft, TRIAL_DAYS } from '../src/core/trial.ts';
import { createHmac } from 'node:crypto';
import { plan, unlock } from '../src/site/api.ts';
import { codeEnds, makeCode, readPass } from '../src/site/access.ts';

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
test('a PlugMySite pass opens the studio until its time, and sign-in is off until it is set up', () => {
  const body = Buffer.from(JSON.stringify({ e: 'a@b.co', exp: 1000, k: 'trial' })).toString('base64url'), pass = `FDP.${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
  expect(readPass(pass, secret, 0)).toEqual({ until: 1000, email: 'a@b.co', kind: 'trial' });
  expect(readPass(pass, secret, 2000)).toBeNull();
  expect(readPass(pass.slice(0, -2) + 'zz', secret, 0)).toBeNull();
  expect(readPass(pass, 'another-secret-that-is-long-enough', 0)).toBeNull();
  expect(unlock({ pass }, secret).status).toBe(403);
  expect(plan({ STUDIO_SIGNIN_URL: 'https://plugmysite.com/filmdesk' }).body).toMatchObject({ signin: '' });
  expect(plan({ STUDIO_SIGNIN_URL: 'https://plugmysite.com/filmdesk', ACCESS_SECRET: secret }).body).toMatchObject({ signin: 'https://plugmysite.com/filmdesk' });
});
