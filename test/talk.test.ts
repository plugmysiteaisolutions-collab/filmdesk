import { describe, expect, it } from 'vitest';
import { thoughts } from '../web/src/agent.ts';
import { worded } from '../src/core/worded.ts';
import { captioned, cutFilm, type Word } from '../src/core/cuts.ts';
import { check, direct, DirectAsk, score, step, unsaid, weak } from '../src/core/direct.ts';
import { faceOf, insertOf, layOf } from '../src/core/inserts.ts';
import { format } from '../src/core/formats.ts';
import { Brand } from '../src/core/schema.ts';
import { styled } from '../src/core/styles.ts';
import { cuesFrom, dress, sentencesOf, templateOf, TEMPLATES, tokens } from '../src/core/talk.ts';
import { cropOf, stageOf } from '../src/render/inserts.ts';
import { sceneHtml } from '../src/render/stage.ts';

const TALK = 'Most people wait far too long to show their product. They polish the page, they rewrite the pitch, and they tell nobody. We went from two days to nine minutes per reply. The subject line was the problem, not the product. What happens when nobody answers? Write like a person.';
const words: Word[] = TALK.split(' ').map((text, i) => ({ text, from: i * 0.35, to: i * 0.35 + 0.3 })), pieces = captioned(words, words.length * 0.35 + 1), brand = Brand.parse({ name: 'Northline' });
const kinds = (list: { gfx: { kind: string } }[]) => list.map((c) => c.gfx.kind);

describe('talking video templates', () => {
  it('has unique templates, with 18 for tech', () => { expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length); expect(TEMPLATES.filter((t) => t.group === 'Tech and SaaS')).toHaveLength(18); });
  it('turns what is said into cards without AI', () => { const cues = cuesFrom(pieces); expect(kinds(cues)).toEqual(expect.arrayContaining(['hook', 'list', 'versus', 'ask'])); for (const c of cues) expect(unsaid(c.gfx.parts.map((p) => p.replace(/^[\d.]+~/, '')).slice(0, c.gfx.kind === 'stat' ? 2 : 9).join(' '), sentencesOf(pieces)[c.first]!.text), c.gfx.kind).toEqual([]); });
  it('draws every template in every size', () => { for (const t of TEMPLATES) { const film = cutFilm({ clip: 'c', pieces, style: t.look, accent: t.accent, title: 'x', voice: '', items: dress(pieces, t, cuesFrom(pieces)), end: { text: t.end, small: '' } }, brand); for (const f of ['reel', 'wide'] as const) for (const s of film.scenes) expect(sceneHtml(s, styled(brand, film), format(f), (x) => x), t.id).toContain('class="st'); } });
  it('keeps cards off the face', () => {
    const over = templateOf('desk-note')!, reel = format('reel'), look = (top: number, bottom: number) => dress(pieces, over, [{ first: 2, last: 2, gfx: { kind: 'stat', parts: ['9', 'minutes', '0'] } }], [{ at: 0, top, bottom }]).find((i) => insertOf(i))!;
    expect(layOf(look(0.2, 0.45))!.lay).toBe('split'); expect(layOf(look(0.42, 0.7))!.lay).toBe('over');
    const scene = { visual: 'footage' as const, items: [...look(0.42, 0.7), 'said: 0'] } as never, s = stageOf(scene, reel)!; expect((s.card.y + s.card.h) / reel.h).toBeLessThan(0.42);
  });
  it('looks for the face again in every piece', () => { const items = dress(pieces, templateOf('stat-cards')!, [], [{ at: 0, top: 0.1, bottom: 0.3 }, { at: pieces.at(-1)!.to, top: 0.5, bottom: 0.7 }]); expect(faceOf(items[0]!)).toBe(0.2); expect(faceOf(items.at(-1)!)).toBe(0.6); });
  it('crops around the face', () => { const box = { x: 0, y: 0, w: 1080, h: 1056 }; expect(faceOf(['face: 0.30'])).toBe(0.3); expect(cropOf(['face: 0.30'], box)).toBeLessThan(0.3); expect(cropOf([], box)).toBe(0.5); expect(cropOf(['face: 0.95'], box)).toBe(1); });
});

describe('the director', () => {
  const good = [{ first: 0, last: 0, show: 'hook', words: ['Most people wait too long'] }, { first: 1, last: 1, show: 'list', words: ['Polish the page', 'Rewrite the pitch', 'Tell nobody'], layout: 'split' }, { first: 2, last: 2, show: 'stat', words: ['9', 'minutes per reply'] }];
  it('reads number words as figures', () => { expect(tokens('Nine minutes, 1,240 crews.')).toEqual(['9', 'minutes', '1240', 'crews']); });
  it('takes cards that were said, at the moment they are said', () => { const { cues, faults } = check(good, pieces); expect(faults).toEqual([]); expect(kinds(cues)).toEqual(['hook', 'list', 'stat']); const t = cues[1]!.gfx.parts.map((p) => Number(p.split('~')[0])); expect(t[1]).toBeGreaterThan(t[0]!); expect(t[2]).toBeGreaterThan(t[1]!); });
  it('throws out anything that was not said', () => { const { cues, faults } = check([{ first: 2, last: 2, show: 'stat', words: ['12', 'minutes per reply'] }, { first: 0, last: 0, show: 'word', words: ['Trusted by thousands'] }, { first: 50, last: 50, show: 'word', words: ['x'] }, { first: 3, last: 3, show: 'shot', picture: 4 }], pieces); expect(cues).toEqual([]); expect(faults).toHaveLength(4); expect(faults.join()).toContain('trusted, thousands'); });
  const ask = (x: object = {}) => DirectAsk.parse({ template: 'stat-cards', lines: sentencesOf(pieces), ...x }), bad = [{ first: 2, last: 2, show: 'stat', words: ['40%', 'faster'] }];
  /** Plays the model: the reader and the writer each answer from their own list, and the last answer repeats. */
  const plays = (writes: unknown[], reads: unknown[] = [[]]) => { const log: { reader: boolean; prompt: string }[] = []; return { log, write: async (sys: string, prompt: string) => { const reader = sys.startsWith('You check'), from = reader ? reads : writes, n = log.filter((x) => x.reader === reader).length; log.push({ reader, prompt }); const a = from[Math.min(n, from.length - 1)]; if (a instanceof Error) throw a; return JSON.stringify(a); } }; };
  it('names what is weak in words the model can use', () => { expect(weak(check(good, pieces), pieces)).toEqual([]); const w = weak(check(bad, pieces), pieces).join('\n'); expect(w).toContain('faster'); expect(w).toContain('opens without a hook'); });
  it('fixes a weak plan and stops when it passes', async () => { const m = plays([bad, good]), r = await direct(ask(), m.write); expect(r).toMatchObject({ cards: good, rounds: 3, done: true }); expect(m.log.filter((x) => !x.reader)[1]!.prompt).toContain('faster'); });
  it('works in what the second reader noticed', async () => { const other = [...good.slice(0, 2), { first: 4, last: 4, show: 'ask', words: ['What happens when nobody answers'] }], m = plays([good, other], [[{ sentence: 4, why: 'The question has no card.' }], []]), r = await direct(ask(), m.write); expect(r).toMatchObject({ cards: other, done: true }); expect(m.log[2]!.prompt).toContain('The question has no card'); });
  it('never swaps a plan for a worse one, and does not go on for ever', async () => {
    const worse = plays([good, bad], [[{ sentence: 1, why: 'Shorten this list.' }]]); expect(await direct(ask(), worse.write)).toMatchObject({ cards: good, rounds: 2, done: false });
    const a = good, b = [...good].slice(0, 2).concat({ first: 2, last: 2, show: 'stat', words: ['9', 'minutes'] }), fussy = plays([a, b, a, b, a, b], [[{ sentence: 2, why: 'Say it another way.' }]]); expect((await direct(ask(), fussy.write)).rounds).toBe(4);
  });
  it('does not call a plan good when nobody checked it', async () => { const m = plays([good], [new Error('busy')]); expect(await direct(ask(), m.write)).toMatchObject({ cards: good, done: false }); });
  it('chooses one of the designs, and only one that exists', async () => { const m = plays([[{ design: 'report' }, ...good]]), r = await step(ask({ template: 'auto' }), m.write); expect(r).toMatchObject({ template: 'report', cards: good }); expect(m.log[0]!.prompt).toContain('front-desk:'); expect((await step(ask({ template: 'auto' }), plays([[{ design: 'made-up' }, ...good]]).write)).template).toBe('auto'); });
  it('scores a plan', () => { const a = score(check(good, pieces), pieces), b = score(check([{ first: 3, last: 3, show: 'word', words: ['made up'] }], pieces), pieces); expect(a.opens).toBe(1); expect(b.true).toBe(0); });
});

describe('designs on your own pictures', () => {
  const LINES = ['Most teams reply in two days', 'We reply in 9 minutes', '', 'Inbox, calendar, and billing in one place'], { pieces } = worded(LINES.map((text, i) => ({ id: `p${i}`, still: true, text, wide: i === 1 }))), shown = [...new Set(pieces.map((p) => p.pic!.id))];
  it('ends each thought with its picture, and leaves the words alone', () => { const read = thoughts(pieces), last = (id: string) => read.findLast((p) => p.pic!.id === id)!.text; expect(shown).toEqual(['p0', 'p1', 'p2', 'p3']); expect(last('p0')).toMatch(/days\.$/); expect(last('p1')).toMatch(/minutes\.$/); expect(last('p2')).toBe(''); expect(read.map((p) => p.text).join(' ').match(/\./g)).toHaveLength(3); });
  it('keeps captions off a wide picture when a card has the words', () => { const read = thoughts(pieces), at = pieces.findIndex((p) => p.pic!.id === 'p1'), t = TEMPLATES.find((x) => x.id === 'big-numbers')!, film = cutFilm({ clip: 'p0', pieces, items: dress(read, t, cuesFrom(read)), style: t.look, title: '', voice: '', end: null }, brand); expect(insertOf(film.scenes[at]!.items)).toBeTruthy(); expect(film.scenes[at]!.items.some((x) => x.startsWith('said: '))).toBe(false); expect(sceneHtml(film.scenes[at]!, styled(brand, film), format('reel'), (x) => x)).toMatch(/class="tx"[^>]*display:none/); });
  it('wears every design in every size, with a wide picture shown whole', () => { const read = thoughts(pieces), at = pieces.findIndex((p) => p.pic!.id === 'p1'); for (const t of [undefined, ...TEMPLATES]) { const film = cutFilm({ clip: 'p0', pieces, ...(t ? { items: dress(read, t, cuesFrom(read)) } : {}), style: t?.look ?? 'captions-sing', title: '', voice: '', end: null }, brand); expect([...new Set(film.scenes.map((s) => s.assets[0]))]).toEqual(shown); expect(film.scenes.every((s) => s.visual === 'footage')).toBe(true); for (const f of ['reel', 'wide'] as const) { expect(sceneHtml(film.scenes[at]!, styled(brand, film), format(f), (x) => x), t?.id).toContain('object-fit:contain'); expect(sceneHtml(film.scenes[0]!, styled(brand, film), format(f), (x) => x), t?.id).not.toContain('object-fit:contain'); } } });
});
