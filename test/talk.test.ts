import { describe, expect, it } from 'vitest';
import { captioned, cutFilm, type Word } from '../src/core/cuts.ts';
import { check, direct, DirectAsk, score, unsaid } from '../src/core/direct.ts';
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
  it('tries once more with the reasons, and keeps the better answer', async () => {
    const seen: string[] = [], ask = DirectAsk.parse({ template: 'stat-cards', lines: sentencesOf(pieces) }), answers = [JSON.stringify([...good.slice(0, 1), { first: 2, last: 2, show: 'stat', words: ['40%', 'faster'] }]), JSON.stringify(good)];
    const r = await direct(ask, templateOf('stat-cards')!, async (_, p) => { seen.push(p); return answers[seen.length - 1]!; }); expect(r).toMatchObject({ tries: 2, cards: good }); expect(seen[1]).toContain('faster'); expect(r.score.true).toBe(1);
  });
  it('scores a plan', () => { const a = score(check(good, pieces), pieces), b = score(check([{ first: 3, last: 3, show: 'word', words: ['made up'] }], pieces), pieces); expect(a.opens).toBe(1); expect(b.true).toBe(0); });
});
