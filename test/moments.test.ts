import { captioned, cutFilm, SAID } from '../src/core/cuts.ts';
import { edge, follow, lookAt } from '../src/core/follow.ts';
import { guessPreset, lit, LOOKS, PRESETS } from '../src/core/presets.ts';
import { filmScore, turnOf } from '../src/render/music.ts';
import { contrast } from '../src/render/stage.ts';
import { describe, expect, it, test } from 'vitest';
import type { Word } from '../src/core/cuts.ts';
import { checkPicks, findMoments, LENGTHS, sentences, splits, wordsBetween } from '../src/core/moments.ts';
import { makeCode } from '../src/site/access.ts';
import { research } from '../src/site/research.ts';

/** Half a second a word, with a pause after each sentence. */
const talk = (lines: string[], gap = 0.3): Word[] => { let t = 0; return lines.flatMap((l) => { const w = l.split(' ').map((text) => { const x = { text, from: t, to: t + 0.38 }; t += 0.4; return x; }); t += gap; return w; }); };
const FILL = 'We went on with the day and looked at a few of the usual things around the shop.';
const GOOD = ['Why do most small shops lose customers on the phone?', 'The owner is under a sink and the phone rings out.', 'The caller tries the next name on the list, but nobody ever finds out.', 'We counted one week of missed calls and it was a third of them.', 'Now a text goes back within a minute, and that is how they get the job.'];
const short = LENGTHS[0];

test('the best part of a talk is found, whole sentences only', () => {
  const words = talk(['And that was about it.', FILL, FILL, ...GOOD, 'So anyway we had lunch.', FILL, FILL]), s = sentences(words), m = findMoments(s, short);
  expect(s).toHaveLength(11); expect(s[m[0]!.first]!.text).toBe(GOOD[0]); expect(s[m[0]!.last]!.text).toBe(GOOD.at(-1)); expect(m[0]!.why).toContain('Opens with a question');
  for (const x of m) { const long = s[x.last]!.to - s[x.first]!.from; expect(long).toBeGreaterThanOrEqual(short.least); expect(long).toBeLessThanOrEqual(short.most); }
  const used = m.flatMap((x) => Array.from({ length: x.last - x.first + 1 }, (_, i) => x.first + i)); expect(new Set(used).size).toBe(used.length);
  const part = wordsBetween(words, s[3]!.from, s[7]!.to); expect(part[0]).toMatchObject({ text: 'Why', from: 0 }); expect(part.at(-1)!.text).toBe('job.');
});
test('a short talk is one clip, silence is none, and speech without full stops still splits', () => {
  expect(findMoments(sentences(talk(['Hello there.', 'We fix taps.'])), short)).toMatchObject([{ first: 0, last: 1 }]); expect(findMoments([], short)).toEqual([]);
  expect(sentences(talk([Array(100).fill('word').join(' ')])).length).toBe(3);
  expect(sentences(talk(['Dr. Lee is in.']))).toHaveLength(1);
});
test('what a model answers is held to the real sentences', () => {
  const s = sentences(talk([FILL, ...GOOD, FILL])), p = (first: number, last: number) => ({ first, last, title: 'T', why: 'W' });
  expect(checkPicks([p(1, 5), p(4, 6), p(9, 12), p(5, 2), p(0, 0)], s, short)).toEqual([{ first: 1, last: 5, title: 'T', why: ['W'] }]);
  expect(checkPicks([p(0, 6)], s, short)[0]!.last).toBeLessThan(6);
});
test('a long recording is split where it is quiet', () => {
  const rate = 100, x = new Float32Array(rate * 400).fill(0.5); x.fill(0, rate * 115, rate * 116); x.fill(0, rate * 240, rate * 241);
  const at = splits(x, rate); expect(at[0]).toBe(0); expect(at.at(-1)).toBe(x.length); expect(at[1]! / rate).toBeGreaterThan(114.9); expect(at[1]! / rate).toBeLessThan(116.2); expect(at[2]! / rate).toBeGreaterThan(239.8); expect(at[2]! / rate).toBeLessThan(241.3);
  expect(splits(new Float32Array(rate * 60), rate)).toEqual([0, rate * 60]);
});
test('AI picks are for paid plans, and only numbers that fit come back', async () => {
  const env = { ACCESS_SECRET: 'x'.repeat(32) }, code = makeCode(30, env.ACCESS_SECRET), lines = GOOD.map((text, i) => ({ at: i * 4, text })), ask = { action: 'moments', talk: { length: 'short', lines } }; let sent = '';
  const write = async (_: string, p: string) => { sent = p; return 'Here: [{"first":0,"last":4,"title":"Missed calls","why":"A clear story."},{"first":2,"last":99},{"first":"x"}]'; };
  expect((await research(ask, env, fetch, write)).status).toBe(402);
  expect(await research({ ...ask, code }, env, fetch, write)).toEqual({ status: 200, body: { picks: [{ first: 0, last: 4, title: 'Missed calls', why: 'A clear story.' }] } }); expect(sent).toContain('4 [16s] Now a text');
  expect((await research({ action: 'moments', code, talk: { length: 'short', lines: [] } }, env, fetch, write)).status).toBe(400);
  expect((await research({ ...ask, code }, env, fetch, async () => { throw new Error('unset'); })).status).toBe(503);
});

describe('the picture follows the person', () => {
  const see = (xs: number[]) => xs.map((x, i) => ({ at: i / 2, faces: [{ x, w: 0.1 }] }));
  it('holds still for small moves, glides when they walk and jumps on a camera cut', () => {
    expect(follow(see([0.5, 0.51, 0.49, 0.52, 0.5]))).toHaveLength(1);
    const walk = follow(see([0.3, 0.3, 0.3, 0.42, 0.44, 0.44, 0.44])); expect(walk).toHaveLength(2); expect(walk[1]!.over).toBeGreaterThan(0); expect(lookAt(walk, 0)).toBe(0.3); expect(lookAt(walk, 9)).toBeCloseTo(0.44);
    const cut = follow(see([0.2, 0.2, 0.8, 0.8, 0.8])); expect(cut[0]!.x).toBe(0.2); expect(cut[1]).toMatchObject({ at: 1, over: 0 }); expect(lookAt(cut, 0.99)).toBe(0.2); expect(lookAt(cut, 1)).toBeCloseTo(0.8);
  });
  it('ignores one wrong guess, stays in the picture and gives up without a face', () => {
    expect(follow(see([0.5, 0.5, 0.9, 0.5, 0.5]))).toHaveLength(1); expect(edge(0.02, 0.3)).toBe(0); expect(edge(0.99, 0.3)).toBeCloseTo(0.7);
    expect(follow([{ at: 0, faces: [] }, { at: 0.5, faces: [] }])).toEqual([]); expect(lookAt([], 3)).toBe(0.5);
  });
});
describe('a look for every niche', () => {
  it('gives each one its own mix, readable on video', () => {
    expect(new Set(PRESETS.map((p) => `${p.look} ${p.accent} ${p.music}`)).size).toBe(PRESETS.length); expect(new Set(PRESETS.map((p) => p.look))).toEqual(new Set(LOOKS.map((l) => l.id)));
    for (const p of PRESETS) { expect(contrast(p.accent, '#1a1a1a'), p.id).toBeGreaterThanOrEqual(6); expect(p.end, p.id).toMatch(/\*.+\*/); }
  });
  it('guesses from what they sell, and falls back', () => { expect(guessPreset('AI agents for clinics').id).toBe('ai'); expect(guessPreset('Emergency plumbing').id).toBe('hvac'); expect(guessPreset('').id).toBe('other'); });
  it('lights up a number first, then the most telling word', () => { expect(lit('We shipped it in 14 days,')).toBe('We shipped it in *14* days,'); expect(lit('and nobody noticed it')).toBe('and nobody *noticed* it'); expect(lit('so it is')).toBe('so it is'); expect(lit('a *b* c')).toBe('a *b* c'); });
  it('plays the music a film names, in any style', () => { const scenes = [{ seconds: 3, items: ['hold', 'music: pulse'], tone: 'light' as const }, { seconds: 3, items: [], tone: 'light' as const }]; expect(turnOf('captions-bold', scenes)).toBe(0); expect(turnOf('captions-bold', [scenes[1]!])).toBeUndefined(); const m = filmScore(scenes, 0); expect(m.left.every(Number.isFinite)).toBe(true); expect(m.left.reduce((a, b) => Math.max(a, b), 0)).toBeGreaterThan(0.1); });
});
describe('captions keep time with the voice', () => {
  const words = 'We changed one line, and the replies came in.'.split(' ').map((text, i) => ({ text, from: 1 + i * 0.4, to: 1.3 + i * 0.4 })), pieces = captioned(words, 6);
  it('writes the second of every word on its scene', () => { const film = cutFilm({ clip: 'c', pieces: pieces.map((p) => ({ ...p, text: lit(p.text) })), style: 'captions-bold', title: 't', voice: '', end: null }, { name: 'N' }), said = film.scenes.map((s) => s.items.find((x) => x.startsWith(SAID))!.slice(SAID.length).split(' ').map(Number)); expect(said.flat()).toHaveLength(words.length); expect(film.scenes[0]!.from + said[0]![1]!).toBeCloseTo(1.4, 1); });
  it('drops the timing when the words were changed', () => { const film = cutFilm({ clip: 'c', pieces: [{ ...pieces[0]!, text: 'Something else' }], style: 'captions', title: 't', voice: '', end: null }, { name: 'N' }); expect(film.scenes[0]!.items.some((x) => x.startsWith(SAID))).toBe(false); });
});
