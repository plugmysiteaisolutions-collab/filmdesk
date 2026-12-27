import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CARD, cardLine, GRAPHICS, readCard, withCard } from '../src/core/graphics.ts';
import { format } from '../src/core/formats.ts';
import { PRESETS } from '../src/core/presets.ts';
import { ADS, endLine, linesFor, realAd } from '../src/core/realads.ts';
import { Brand, Film } from '../src/core/schema.ts';
import { styled } from '../src/core/styles.ts';
import { sceneHtml } from '../src/render/stage.ts';

const brand = Brand.parse({ name: 'Oakline', action: 'Book online' }), niches = ADS.filter((a) => a.look), src = (id: string) => `at/${id}`;
const made = (a: (typeof ADS)[number], lines = linesFor(a.scripts[0]!, brand)) => realAd({ ad: a.id, script: 'ready', lines, end: endLine(a.scripts[0]!, brand), style: a.look!.style, accent: a.look!.accent, clips: Object.fromEntries(a.shots.map((s) => [s.id, `clip-${s.id}`])) }, brand);
const draw = (items: string[], size = 'reel') => sceneHtml(Film.parse({ title: 'x', brief: {}, scenes: [{ id: 'a', role: 'r', headline: '', seconds: 3, visual: 'footage', assets: ['v', 'p1', 'p2'], items }] }).scenes[0]!, styled(brand, { style: 'captions-clean', ownColors: true }), format(size), src);

describe('graphics on real footage', () => {
  it('keeps kind and words through saving, and never lets a word break the line', () => {
    for (const g of GRAPHICS) { const c = { kind: g.id, words: g.fields.map((f) => f) }; expect(readCard(['sound: typing', cardLine(c)])).toEqual(c); }
    expect(readCard([cardLine({ kind: 'pin', words: ['a|b', 'c'] })])!.words).toEqual(['a/b', 'c']); expect(cardLine({ kind: 'points', words: ['x'.repeat(400)] }).length).toBe(160); expect(readCard([`${CARD}nope | a`])).toBeNull(); expect(readCard([])).toBeNull();
  });
  it('changes only the graphic', () => { expect(withCard(['music: warm', `${CARD}pin | a`], { kind: 'tag', words: ['$5'] })).toEqual(['music: warm', `${CARD}tag | $5`]); expect(withCard(['music: warm', `${CARD}pin | a`], null)).toEqual(['music: warm']); });
  it('draws every kind in every shape, with the words made safe', () => {
    for (const g of GRAPHICS) for (const size of ['reel', 'square', 'x']) { const html = draw([cardLine({ kind: g.id, words: g.fields.map(() => '<b>&') })], size); expect(html, `${g.id} ${size}`).toContain('data-g='); expect(html).not.toContain('<b>&'); expect(html, `${g.id} ${size}`).not.toMatch(/NaN|undefined/); }
    expect(draw([cardLine({ kind: 'photos', words: ['hi'] })])).toContain('src="at/p1"'); expect(draw([])).not.toContain('data-g=');
  });
});

describe('an edit for each kind of business', () => {
  it('belongs to a real preset, and carries its look, music and graphics', () => {
    expect(niches.length).toBe(12); expect(new Set(niches.map((a) => a.look!.niche)).size).toBe(niches.length);
    for (const a of niches) { const p = PRESETS.find((x) => x.id === a.look!.niche)!, f = made(a); expect(p?.group, a.id).toBe(a.look!.group); expect(f).toMatchObject({ style: a.look!.style, accent: a.look!.accent, ownColors: true }); expect(f.scenes[0]!.items.some((x) => x.startsWith('music: ')), a.id).toBe(true); expect(f.scenes.filter((s) => readCard(s.items)).length, a.id).toBeGreaterThanOrEqual(2); }
  });
  it('loses no words to the length limit', () => { for (const a of niches) for (const l of a.scripts[0]!.lines) if (l.card) expect(readCard([cardLine(l.card)]), `${a.id} ${l.card.kind}`).toEqual(l.card); });
  it('puts someone’s own words and pictures in the graphic', () => {
    const a = niches.find((x) => x.id === 'for-food')!, lines = linesFor(a.scripts[0]!, brand).map((l) => (l.card?.kind === 'photos' ? { ...l, card: { ...l.card, words: ['our kitchen'] } } : l)), s = made(a, lines).scenes[3]!;
    expect(readCard(s.items)!.words).toEqual(['our kitchen']); expect(s.assets).toEqual(['clip-food-salad', 'clip-food-dinner', 'clip-food-wine', 'clip-food-salad']);
  });
  it('says a made-up price is a sample', () => { for (const a of niches) for (const l of a.scripts[0]!.lines) if (l.card?.kind === 'tag') expect(l.card.words.join(' '), a.id).toMatch(/sample price/); });
  it('has a finished video and a still, small enough for a phone', () => { for (const a of niches) for (const x of ['mp4', 'jpg']) { const p = join(import.meta.dirname, '../web/public/films/niche', `${a.id.slice(4)}.${x}`); expect(existsSync(p), p).toBe(true); expect(statSync(p).size).toBeLessThan(2_500_000); } });
});
