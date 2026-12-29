import { expect, it } from 'vitest';
import { RenderAsk } from '../src/server/service.ts';

it('a video can have 24, 30 or 60 frames a second and nothing else', () => {
  const ask = { filmId: 'a', format: 'reel' };
  expect(RenderAsk.parse(ask).fps).toBeUndefined(); expect(RenderAsk.parse({ ...ask, fps: 60 }).fps).toBe(60); expect(RenderAsk.safeParse({ ...ask, fps: 25 }).success).toBe(false);
});
