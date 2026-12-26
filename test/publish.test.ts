// @vitest-environment node
import { createHmac } from 'node:crypto';
import { expect, test } from 'vitest';
import { ownFile, profileOf, publish } from '../src/site/publish.ts';

const env = { UPLOAD_POST_API_KEY: 'k', BLOB_READ_WRITE_TOKEN: 't', ACCESS_SECRET: 'x'.repeat(32) };
const pass = (email: string, k: 'paid' | 'trial') => { const body = Buffer.from(JSON.stringify({ v: 1, e: email, k, exp: Date.now() + 1e6 })).toString('base64url'); return `FDP.${body}.${createHmac('sha256', env.ACCESS_SECRET).update(body).digest('base64url')}`; };
const me = profileOf('a@b.co'), mine = `https://s1.public.blob.vercel-storage.com/post/${me}/film.mp4`;
const post = { action: 'send', pass: pass('a@b.co', 'paid'), url: mine, title: 'Hello', caption: 'Come in', places: ['instagram', 'youtube'] };

test('posting needs a paid pass, and only your own file', async () => {
  const never = (() => { throw new Error('should not call'); }) as unknown as typeof fetch;
  expect((await publish({ ...post, pass: 'FDP.nope' }, env, never)).status).toBe(403);
  expect((await publish({ ...post, pass: pass('a@b.co', 'trial') }, env, never)).status).toBe(402);
  expect((await publish({ ...post, url: `https://s1.public.blob.vercel-storage.com/post/${profileOf('z@z.co')}/x.mp4` }, env, never)).status).toBe(400);
  expect(ownFile(`https://evil.example/post/${me}/x.mp4`, me)).toBe(false);
  expect((await publish({ action: 'state' }, {}, never)).body).toEqual({ on: false });
});

test('a post goes to the chosen places, for this customer only', async () => {
  let form: FormData | undefined;
  const send = (async (_: string, init: RequestInit) => { form = init.body as FormData; return new Response(JSON.stringify({ job_id: 'j1' }), { status: 202 }); }) as unknown as typeof fetch;
  expect((await publish({ ...post, when: '2030-01-01T10:00:00Z' }, env, send)).body).toEqual({ scheduled: 'j1' });
  expect(form!.get('user')).toBe(me);
  expect(form!.getAll('platform[]')).toEqual(['instagram', 'youtube']);
  expect(form!.get('instagram_title')).toBe('Come in');
  expect((await publish({ action: 'status', pass: post.pass, id: `${profileOf('z@z.co')}-1` }, env, send)).status).toBe(404);
});
