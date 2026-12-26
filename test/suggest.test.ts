import { expect, test } from 'vitest';
import { makeCode } from '../src/site/access.ts';
import { suggest } from '../src/site/suggest.ts';

const secret = 'a-test-secret-that-is-long-enough', ask = { business: 'Marrow Lane', part: 'Hype', line: 'Friday night.' };
test('AI suggestions are for people who paid, and never run for anyone else', async () => {
  let calls = 0; const write = async () => { calls++; return '1. "Table for two?"\n- Dinner is ready\nCome hungry\nextra'; };
  expect((await suggest(ask, secret, write)).status).toBe(402);
  expect((await suggest({ ...ask, code: 'FD-20990101-AAAAAAAA-0000000000000000' }, secret, write)).status).toBe(402);
  expect(calls).toBe(0);
  const got = await suggest({ ...ask, code: makeCode(30, secret) }, secret, write);
  expect(got.body).toEqual({ lines: ['Table for two?', 'Dinner is ready', 'Come hungry'] });
});
