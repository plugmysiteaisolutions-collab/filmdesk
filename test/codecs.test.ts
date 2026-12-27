import { expect, it } from 'vitest';
import { firstThatWorks, PICTURE, SOUND } from '../web/src/local/codecs.ts';

it('uses the best settings that really work, and goes on when a phone fails or hangs', async () => {
  const tried: number[] = [], r = await firstThatWorks([1, 2, 3, 4], async (n) => { tried.push(n); if (n === 1) throw new Error('Encoding task did not complete'); if (n === 2) await new Promise(() => {}); }, 20);
  expect(r).toEqual({ setup: 3, problems: ['Encoding task did not complete', 'Took too long'] }); expect(tried).toEqual([1, 2, 3]);
  expect((await firstThatWorks([1], async () => { throw new Error('no'); })).setup).toBeNull();
});
it('starts with the format every phone and network plays', () => { expect(PICTURE[0]!.codec).toBe('avc'); expect(SOUND[0]!.codec).toBe('aac'); });
