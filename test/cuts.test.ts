import { expect, test } from 'vitest';
import { captioned, cutAt, cutFilm, even, HOLD, joined, lasts, MOST, settle, tidy, withoutPauses, type Word } from '../src/core/cuts.ts';
import { Brand } from '../src/core/schema.ts';
import { addClips, PEAK } from '../src/core/voice.ts';

const brand = Brand.parse({ name: 'Northwind' });
const say = (text: string, from: number, each = 0.3): Word[] => text.split(' ').map((t, i) => ({ text: t, from: from + i * each, to: from + (i + 1) * each - 0.02 }));
const onFrame = (t: number) => Math.abs(t * 24 - Math.round(t * 24)) < 1e-6;

test('pieces start on a frame, are long enough to see, and fit in a scene', () => {
  const p = tidy([{ from: 0, to: 45, text: 'Hi' }, { from: 45, to: 45.4, text: 'there' }, { from: 50, to: 50.3, text: 'you' }], 60);
  expect(p.map((x) => [x.from, x.to])).toEqual([[0, 20], [20, 40], [40, expect.closeTo(45.417, 2)], [expect.closeTo(50, 2), expect.closeTo(51, 2)]]); expect(p.map((x) => x.text)).toEqual(['Hi', '', 'there', 'you']);
  for (const x of even(33.3, 4)) { expect(onFrame(x.from)).toBe(true); expect(x.to - x.from).toBeGreaterThanOrEqual(1); }
  expect(lasts(even(10, 4))).toBeCloseTo(10, 1);
});
test('a piece is cut where you point, but never into a sliver', () => {
  const p = [{ from: 0, to: 6, text: 'Hello' }]; expect(cutAt(p, 2)!.map((x) => [x.from, x.to, x.text])).toEqual([[0, 2, 'Hello'], [2, 6, '']]); expect(cutAt(p, 0.5)).toBeNull(); expect(cutAt(p, 9)).toBeNull();
});
test('pauses are cut out', () => {
  const rate = 1000, samples = new Float32Array(12_000); for (const [a, b] of [[500, 3000], [6000, 9000]] as const) for (let i = a; i < b; i++) samples[i] = i % 2 ? 0.3 : -0.3;
  const p = withoutPauses({ samples, rate }, 12); expect(p).toHaveLength(2); expect(lasts(p)).toBeLessThan(6.5); expect(withoutPauses({ samples: new Float32Array(9000), rate }, 9)).toEqual([]);
});
test('captions are short, follow the words, and never repeat a moment', () => {
  const words = [...say('We built this in a garage. Nobody asked us to.', 0.5), ...say('Then a stranger signed up.', 7)], p = captioned(words, 12);
  expect(p.map((x) => x.text).join(' ')).toBe(words.map((w) => w.text).join(' ')); for (const x of p) expect(x.text.split(' ').length).toBeLessThanOrEqual(6);
  for (let i = 1; i < p.length; i++) expect(p[i]!.from).toBeGreaterThanOrEqual(p[i - 1]!.to - 1e-6);
  expect(p.some((x) => x.from < 5 && x.to > 5)).toBe(false);
  const long = captioned(say(Array.from({ length: 300 }, (_, i) => `w${i}`).join(' '), 0), 95); expect(long.length).toBeLessThanOrEqual(MOST); expect(long.map((x) => x.text).join(' ')).toContain('w299');
});
test('captions break where sentences do', () => {
  const p = captioned([...say('Hi, I am Sam.', 0), ...say('We built this because planning a week took all of Monday.', 1.3), ...say('Now it takes ten minutes.', 6)], 9).map((x) => x.text);
  expect(p[0]).toBe('Hi, I am Sam.'); expect(p).toContain('Now it takes ten minutes.'); expect(p.some((t) => /\. \w/.test(t))).toBe(false);
});
test('a word heard inside the silence before it moves to where the sound begins', () => {
  const rate = 1000, samples = new Float32Array(6000); for (const [a, b] of [[0, 1000], [2600, 4000]] as const) for (let i = a; i < b; i++) samples[i] = i % 2 ? 0.3 : -0.3;
  const w = settle([{ text: 'Hello', from: 0, to: 1 }, { text: 'Now', from: 2, to: 2.9 }, { text: 'then', from: 2.95, to: 3.5 }], { samples, rate });
  expect(w.map((x) => x.from)).toEqual([0, expect.closeTo(2.6, 1), 2.95]); expect(w[1]!.to).toBe(2.9);
});
test('the voice is exactly as long as its pictures, also under a cover', () => {
  const pieces = tidy([{ from: 1, to: 3.13, text: 'One' }, { from: 5, to: 7.5, text: 'Two', cover: 'shot' }], 10), voice = joined({ samples: new Float32Array(10_000).fill(0.5), rate: 1000 }, pieces), film = cutFilm({ clip: 'me', pieces, style: 'captions', title: '', voice: 'v1', end: { text: 'Try it', small: 'Northwind' } }, brand);
  expect(voice.samples.length / 1000).toBeCloseTo(lasts(pieces), 2); expect(film.narrator).toBe('own:v1'); expect(film.scenes.slice(0, 2).reduce((n, s) => n + Math.round(s.seconds * 24), 0) / 24).toBeCloseTo(lasts(pieces), 5);
  expect(film.scenes.map((s) => s.assets[0])).toEqual(['me', 'shot', undefined]); expect(cutFilm({ clip: 'me', pieces: [{ from: 0, to: 3, text: '', cover: 'screen', wide: true }], style: 'captions', title: '', voice: '', end: null }, brand).scenes[0]!.visual).toBe('demo'); expect(film.scenes[0]!.items).toEqual([HOLD]); expect(film.scenes[0]!.from).toBe(1);
});

test('a clip keeps its own sound, and the music makes room for it', () => {
  const rate = 1000, music = () => new Float32Array(6000).fill(0.4);
  const tone = (level: number) => ({ rate: 500, samples: Float32Array.from({ length: 1000 }, (_, i) => level * Math.sin(i / 3)) });
  const l = music(), r = music(); addClips(l, r, rate, [{ at: 2, spoken: tone(0.05) }]);
  expect(Math.abs(l[500]! - 0.4) < 1e-6 && Math.abs(l[5500]! - 0.4) < 1e-6, 'the music is untouched away from the clip').toBe(true);
  const mid = [...l.slice(2500, 3500)], mean = mid.reduce((n, x) => n + x, 0) / mid.length; expect(mean > 0.04 && mean < 0.08, 'the music is low under the clip').toBe(true);
  expect(Math.max(...mid) - mean > 0.12, 'the quiet clip is made easier to hear').toBe(true); expect(l).toEqual(r);
  const quiet = music(); addClips(quiet, music(), rate, [{ at: 2, spoken: tone(0.001) }]); expect(quiet.every((x) => Math.abs(x - 0.4) < 1e-6), 'a silent clip leaves the music alone').toBe(true);
  const loud = new Float32Array(6000).fill(0.9); addClips(loud, new Float32Array(6000), rate, [{ at: 2, spoken: tone(1) }]); expect(loud.every((x) => Math.abs(x) <= PEAK + 1e-6)).toBe(true);
});
