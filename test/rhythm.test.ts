import { describe, expect, it } from 'vitest';
import { captioned, cutFilm, type Word } from '../src/core/cuts.ts';
import { TALKS } from '../src/core/dna-talks.ts';
import { format } from '../src/core/formats.ts';
import { insertOf, nearItem, nearOf, placeItem, placeOf } from '../src/core/inserts.ts';
import { alike, described, excess, Kept, learn, LIMIT, NOTES, refine, Rhythm, STARTS } from '../src/core/rhythm.ts';
import { Brand } from '../src/core/schema.ts';
import { templateOf, tokens } from '../src/core/talk.ts';
import { captionsIn, cutsIn, type Frames, rhythmOf } from '../src/core/watch.ts';
import { sceneHtml } from '../src/render/stage.ts';
import { styled } from '../src/core/styles.ts';

const W = 144, H = 256, FPS = 8;
/** A made-up video: soft blobs that drift, cuts to other blobs or a closer view, and blocks of strokes for captions. */
function film(o: { seconds: number; cuts?: number[]; zooms?: number[]; caption?: number; place?: number; drift?: number }): Frames {
  const list: Uint8Array[] = []; for (let t = 0; t < o.seconds * FPS; t++) {
    const s = t / FPS, scene = (o.cuts ?? []).filter((c) => c <= s).length, close = (o.zooms ?? []).filter((c) => c <= s).length % 2 ? 1.16 : 1, f = new Uint8Array(W * H), move = s * (o.drift ?? 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x - W / 2) / close + W / 2 + move, v = (y - H * 0.36) / close + H * 0.36; f[y * W + x] = 110 + 45 * Math.sin(u / (9 + scene * 4) + scene * 2) * Math.cos(v / (12 + scene * 3) + scene) + 25 * Math.sin((u + v) / (17 - scene)); }
    if (o.caption) { const n = Math.floor(s / o.caption), top = Math.round(H * (o.place ?? 0.7)) - 8; for (let y = top; y < top + 16; y++) for (let x = 20; x < 124; x++) if ((((x * 7919 + n * 104729) >> 3) ^ (x * (n + 3))) % 5 < 2) f[y * W + x] = 250; else f[y * W + x] = 15; }
    list.push(f);
  } return { w: W, h: H, fps: FPS, list };
}
const say = (text: string): Word[] => { let t = 0; return text.split(' ').map((w) => { const from = t; t += 0.18 + w.length * 0.035; const to = t; if (/[.!?]$/.test(w)) t += 0.35; return { text: w, from, to }; }); };
const talkOf = (id: string) => { const words = say(TALKS.find((t) => t.id === id)!.text); return { words, total: words.at(-1)!.to + 0.5 }; }, plain = (r: Rhythm) => ({ rhythm: r, designs: {} });

describe('reading the rhythm of a video', () => {
  it('finds the cuts and tells a closer picture from another one', () => { const c = cutsIn(film({ seconds: 12, cuts: [3, 8], zooms: [5] })); expect(c.map((x) => Math.round(x.at))).toEqual([3, 5, 8]); expect(c.map((x) => x.closer > 0)).toEqual([false, true, false]); expect(c[1]!.closer).toBeGreaterThan(0.08); expect(c[1]!.closer).toBeLessThan(0.24); });
  it('finds no cut and no caption in one long moving shot', () => { const v = film({ seconds: 8, drift: 14 }); expect(cutsIn(v)).toEqual([]); expect(captionsIn(v)).toBeNull(); });
  it('finds where captions sit and how long each stays, also across cuts', () => { for (const [hold, place] of [[1, 0.7], [2, 0.5]] as const) { const r = rhythmOf(film({ seconds: 14, cuts: [4.5, 9.5], caption: hold, place })); expect(r.caption).toBeCloseTo(hold, 0); expect(Math.abs(r.place! - place)).toBeLessThan(0.05); expect(r.shot).toBeCloseTo(14 / 3, 0); } });
  it('knows when nobody is on screen', () => { const v = film({ seconds: 6 }), big = Array.from({ length: 8 }, (_, i) => ({ at: i / 2, top: 0.2, bottom: 0.45 })); expect(rhythmOf(v, big, 12)).toMatchObject({ full: 0.667, away: 0.333 }); expect(rhythmOf(v, [...big, { at: 5, top: 0.6, bottom: 0.7 }], 12).full).toBeCloseTo(0.667, 2); expect(rhythmOf(v, [], 12).full).toBeNull(); });
  it('returns numbers and nothing else', () => { const r = rhythmOf(film({ seconds: 6, caption: 1 })); expect(Rhythm.parse(r)).toEqual(r); expect(Object.values(r).every((x) => x === null || typeof x === 'number')).toBe(true); });
});

describe('the refining agent', () => {
  it('comes closer to every format, and never further away', () => { for (const t of TALKS) for (const s of STARTS) { const r = refine(talkOf(t.id), plain(s.rhythm), 'pop-windows')!; expect(r.like).toBeGreaterThanOrEqual(r.start - 0.03); for (const x of [...r.steps, ...r.short]) expect(x).not.toMatch(/undefined|NaN/); } });
  it('makes a fast format faster than a calm one', () => { const t = talkOf('gym'), fast = refine(t, plain(STARTS[0]!.rhythm))!, calm = refine(t, plain(STARTS[2]!.rhythm))!; expect(fast.rhythm.shot).toBeLessThan(calm.rhythm.shot / 1.5); expect(fast.rhythm.caption!).toBeLessThan(calm.rhythm.caption!); expect(calm.rhythm.closer).toBeLessThan(0.1); });
  it('never adds or drops a word that was said', () => { for (const s of STARTS) { const t = talkOf('gym'), r = refine(t, plain(s.rhythm))!; expect(tokens(r.pieces.map((p) => p.text).join(' '))).toEqual(tokens(t.words.map((w) => w.text).join(' '))); expect(r.pieces.length).toBeLessThanOrEqual(LIMIT); expect(r.pieces.every((p) => p.to - p.from >= 0.99)).toBe(true); expect(insertOf(r.items[0]!)?.kind).toBeTruthy(); } });
  it('never hides the speaker for long, or puts card after card, to win on numbers', () => { const greedy = { ...STARTS[0]!.rhythm, full: 0, away: 1, shot: 1 }; for (const t of TALKS) for (const like of [greedy, STARTS[0]!.rhythm]) { const r = refine(talkOf(t.id), plain(like))!; expect(excess(r)).toBeLessThan(0.05); } });
  it('gives the same answer twice, and none without words', () => { const t = talkOf('gym'), k = plain(STARTS[1]!.rhythm); expect(refine(t, k)).toEqual(refine(t, k)); expect(refine({ words: [], total: 5 }, k)).toBeNull(); });
  it('keeps the cards the AI chose, and only leaves some out', () => { const t = talkOf('gym'), cue = { first: 0, last: 0, gfx: { kind: 'hook' as const, parts: ['An hour'] } }, r = refine({ ...t, cues: () => [cue] }, plain(STARTS[0]!.rhythm), 'pop-windows')!; expect(r.cues.map((c) => c.gfx)).toEqual([cue.gfx]); });
  it('says what it could not match', () => { const r = refine(talkOf('gym'), plain({ ...STARTS[0]!.rhythm, shot: 0.5, caption: 0.4 }), 'pop-windows')!; expect(r.short.join(' ')).toMatch(/at least one second/); });
  it('makes a film that can be saved and drawn', () => { const r = refine(talkOf('gym'), plain(STARTS[0]!.rhythm))!, t = templateOf(r.plan.template)!, brand = Brand.parse({ name: 'Northline' }), f = cutFilm({ clip: 'c', pieces: r.pieces, items: r.items, style: t.look, title: '', voice: '', end: { text: 'Hi', small: '' } }, brand); for (const s of f.scenes) for (const id of ['reel', 'square', 'x']) expect(sceneHtml(s, styled(brand, f), format(id), () => '')).not.toMatch(/NaN|undefined/); });
});

describe('what a person says about a clip', () => {
  const k = Kept.parse({ name: 'Mine', rhythm: STARTS[1]!.rhythm });
  it('moves the numbers the way they asked', () => { expect(learn(k, { note: 'faster', design: '' }).rhythm.shot).toBeLessThan(k.rhythm.shot); expect(learn(k, { note: 'slower', design: '' }).rhythm.caption!).toBeGreaterThan(k.rhythm.caption!); expect(learn(k, { note: 'fewer-cards', design: '' }).rhythm.full!).toBeGreaterThan(k.rhythm.full!); expect(learn(k, { note: 'calmer', design: '' }).rhythm.closer).toBeLessThan(k.rhythm.closer); });
  it('shows in the next clip', () => { const t = talkOf('gym'); let x = k; for (let i = 0; i < 3; i++) x = learn(x, { note: 'faster', design: '' }); expect(refine(t, x, 'pop-windows')!.rhythm.shot).toBeLessThan(refine(t, k, 'pop-windows')!.rhythm.shot); const first = refine(t, k)!.plan.template; let y = k; for (let i = 0; i < 6; i++) y = learn(y, { note: 'other-design', design: first }); expect(refine(t, y)!.plan.template).not.toBe(first); });
  it('keeps the design when they only ask for another pace, and one word stays one word', () => { const t = talkOf('gym'), design = refine(t, k)!.plan.template; expect(refine(t, learn(k, { note: 'faster', design }))!.plan.template).toBe(design); const w = Kept.parse({ ...k, rhythm: { ...k.rhythm, caption: 0.45 } }); expect(learn(w, { note: 'faster', design: '' }).rhythm.caption!).toBeLessThan(0.5); expect(alike(w.rhythm, { ...w.rhythm, caption: 0.3 }).all).toBe(1); });
  it('stays in range however often it is told', () => { for (const n of NOTES) { let x = k; for (let i = 0; i < 60; i++) x = learn(x, { note: n.id, design: 'salon', made: k.rhythm }); expect(Kept.safeParse(x).success).toBe(true); expect(alike(x.rhythm, x.rhythm).all).toBe(1); expect(described(x.rhythm).join()).not.toMatch(/NaN|null/); } });
});

describe('settings on a scene', () => {
  it('reads them back, and holds them in range', () => { expect(nearOf([nearItem(0.35)])).toBe(0.35); expect(nearOf([])).toBe(1); expect(nearOf(['near: 99'])).toBe(2); expect(placeOf([placeItem(0.6)])).toBe(0.6); expect(placeOf([])).toBeNull(); expect(placeOf(['place: x'])).toBeNull(); });
  it('leaves a talk without a format as it was', () => { const t = talkOf('gym'); expect(captioned(t.words, t.total)).toEqual(captioned(t.words, t.total, { words: 6, hold: 2.4, most: 23 })); });
});
