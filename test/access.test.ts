import { expect, test } from 'vitest';
import { daysLeft, TRIAL_DAYS } from '../src/core/trial.ts';
import { createHmac } from 'node:crypto';
import { plan, start, unlock } from '../src/site/api.ts';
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
  const body = Buffer.from(JSON.stringify({ e: 'a@b.co', exp: 1000, k: 'trial', v: 1 })).toString('base64url'), pass = `FDP.${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
  expect(readPass(pass, secret, 0)).toEqual({ until: 1000, email: 'a@b.co', kind: 'trial' });
  expect(readPass(pass, secret, 2000)).toBeNull();
  expect(readPass(pass.slice(0, -2) + 'zz', secret, 0)).toBeNull();
  expect(readPass(pass, 'another-secret-that-is-long-enough', 0)).toBeNull();
  expect(unlock({ pass }, secret).status).toBe(403);
  expect(plan({ STUDIO_SIGNIN_URL: 'https://plugmysite.com/filmdesk' }).body).toMatchObject({ signin: '' });
  expect(plan({ STUDIO_SIGNIN_URL: 'https://plugmysite.com/filmdesk', ACCESS_SECRET: secret }).body).toMatchObject({ signin: 'https://plugmysite.com/filmdesk' });
});
test('a trial sign-up is passed to PlugMySite with the secret, and only its own messages come back', async () => {
  const env = { STUDIO_SIGNIN_URL: 'https://plugmysite.com/filmdesk', ACCESS_SECRET: secret }, sent: [string, RequestInit][] = [];
  const answer = (status: number, body: object) => (async (u: URL, init: RequestInit) => { sent.push([String(u), init]); return new Response(JSON.stringify(body), { status }); }) as unknown as typeof fetch;
  const who = { email: 'a@example.com', phone: '415 555 0133', contact_ok: true };
  expect((await start({ ...who, contact_ok: false }, env, answer(200, { pass: 'x' }))).status).toBe(400);
  expect(await start(who, env, answer(200, { sent: true }))).toEqual({ status: 200, body: { sent: true } });
  // A pass comes only back from the code step, never from email and phone alone.
  expect((await start(who, env, answer(200, { pass: 'FDP.x.y' }))).status).toBe(502);
  expect(await start({ email: 'a@example.com', code: '123456' }, env, answer(200, { pass: 'FDP.x.y' }))).toEqual({ status: 200, body: { pass: 'FDP.x.y' } });
  expect((await start({ email: 'a@example.com', code: '12' }, env, answer(200, { pass: 'FDP.x.y' }))).status).toBe(400);
  expect(sent[0]![0]).toBe('https://plugmysite.com/api/filmdesk/start');
  expect((sent[0]![1].headers as Record<string, string>)['x-filmdesk-secret']).toBe(secret);
  expect(await start(who, env, answer(402, { error: 'Your free trial has ended.' }))).toEqual({ status: 402, body: { error: 'Your free trial has ended.' } });
  expect((await start(who, env, answer(401, { error: 'inside detail' }))).status).toBe(502);
  expect((await start({ email: 'no', phone: '1' }, env, answer(200, {}))).status).toBe(400);
  expect((await start(who, {}, answer(200, { pass: 'x' }))).status).toBe(502);
  // Someone who bought a video needs only the email they paid with.
  sent.length = 0; expect(await start({ email: 'a@example.com', paid: true }, env, answer(200, { sent: true }))).toEqual({ status: 200, body: { sent: true } });
  expect(JSON.parse(String(sent[0]![1].body))).toMatchObject({ email: 'a@example.com', paid: true }); expect((await start({ email: 'a@example.com', paid: 'yes' }, env, answer(200, { sent: true }))).status).toBe(400);
});
