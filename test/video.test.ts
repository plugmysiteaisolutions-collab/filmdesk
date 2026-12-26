import { expect, test } from 'vitest';
import { allowed, video } from '../src/site/video.ts';

const env = { ACCESS_SECRET: 'x'.repeat(32), STUDIO_SIGNIN_URL: 'https://example.com/filmdesk' };
const reply = (status: number, body: object) => Promise.resolve(new Response(JSON.stringify(body), { status }));

test('requests carry our secret, and bad ones never leave', async () => {
  const sent: Array<[string, RequestInit]> = [];
  const send = ((u: URL, o: RequestInit) => { sent.push([String(u), o]); return reply(402, { error: 'Buy more video seconds to make this clip.' }); }) as unknown as typeof fetch;
  expect(await video({ do: 'make', pass: 'p', prompt: 'short', seconds: 8 }, env, send)).toMatchObject({ status: 400 });
  expect(await video({ do: 'make', pass: 'p', prompt: 'A baker pulls bread from the oven', seconds: 60 }, env, send)).toMatchObject({ status: 400 });
  expect(sent).toHaveLength(0);
  expect(await video({ do: 'make', pass: 'p', prompt: 'A baker pulls bread from the oven', seconds: 8 }, env, send)).toMatchObject({ status: 402 });
  expect(sent[0]![0]).toBe('https://example.com/api/filmdesk/video/make');
  expect((sent[0]![1].headers as Record<string, string>)['x-filmdesk-secret']).toBe(env.ACCESS_SECRET);
});
test('only the video service’s own hosts are fetched', () => {
  expect(allowed('https://v3.fal.media/a.mp4')).toBe(true);
  for (const bad of ['http://v3.fal.media/a.mp4', 'https://fal.media.example.com/a', 'https://127.0.0.1/a', 'nope']) expect(allowed(bad)).toBe(false);
});
