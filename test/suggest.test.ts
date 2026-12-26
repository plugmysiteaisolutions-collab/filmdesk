import { createHmac } from 'node:crypto';
import { expect, test } from 'vitest';
import { suggest } from '../src/site/suggest.ts';

const secret = 'a-test-secret-that-is-long-enough', env = { ACCESS_SECRET: secret, STUDIO_SIGNIN_URL: 'https://example.com/' };
const body = Buffer.from(JSON.stringify({ e: 'a@example.com', exp: Date.now() + 864e5, k: 'trial', v: 1 })).toString('base64url');
const ask = { pass: `FDP.${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`, business: 'Marrow Lane', part: 'Hype', line: 'Friday night.' };
const answers = (status: number, data: object) => (async () => new Response(JSON.stringify(data), { status })) as unknown as typeof fetch;

test('only a signed-in person reaches PlugMySite, which writes and counts the lines', async () => {
  let sent = 0; const spy = (async () => { sent++; return new Response('{}'); }) as unknown as typeof fetch;
  expect((await suggest({ ...ask, pass: '' }, env, spy)).status).toBe(401);
  expect(sent).toBe(0);
  expect((await suggest(ask, env, answers(200, { lines: ['A', 'B', 'C', 'D'], left: 4 }))).body).toEqual({ lines: ['A', 'B', 'C'], left: 4 });
});
test('a used-up allowance comes back as an offer to upgrade, and other failures say nothing internal', async () => {
  expect(await suggest(ask, env, answers(402, { error: 'Used up.' }))).toEqual({ status: 402, body: { error: 'Used up.', upgrade: true } });
  expect((await suggest(ask, env, answers(500, { error: 'stack trace' }))).body).toEqual({ error: 'Suggestions did not work just now. Try again.' });
  expect((await suggest(ask, { ACCESS_SECRET: secret }, answers(200, {}))).status).toBe(503);
});
