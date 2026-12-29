import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FORMATS } from '../src/core/formats.ts';
import { endLine, linesFor, realAd } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';
import { crowd, innerOf, LIST_MOST, nthOf, relist, rowsOf, cardsOf, NEW, saidOf, turnsOf, trickItem, TRICKS, trickOf, trickOn, WALL_MOST, withTrick, writes, yearOf } from '../src/core/tricks.ts';
import { WAYS } from '../src/core/ways.ts';
import { sceneHtml } from '../src/render/stage.ts';
import { styled } from '../src/core/styles.ts';
import { roomOf } from '../src/render/tricks.ts';

const brand = Brand.parse({ name: 'Oakline', action: 'Book online' }), src = (id: string) => `at/${id}`;
const made = (id: string, more = {}) => { const a = WAYS.find((w) => w.id === `way-${id}`)!, s = a.scripts[0]!; return realAd({ ad: a.id, script: s.id, lines: linesFor(s, brand), end: endLine(s, brand), style: a.way!.style, accent: a.way!.accent, clips: Object.fromEntries(a.shots.map((x) => [x.id, x.id])), ...more }, brand); };

describe('effects on a shot', () => {
  it('has one finished example for each effect, built from clips we have', () => {
    expect(WAYS.map((w) => w.id.slice(4)).sort()).toEqual(TRICKS.map((t) => t.id).sort());
    for (const w of WAYS) { expect(w.shots.some((s) => s.id === w.turn), w.id).toBe(true); for (const s of w.shots) expect(existsSync(join(import.meta.dirname, '../web/public/real', s.file)), s.file).toBe(true); for (const x of ['mp4', 'jpg']) { const p = join(import.meta.dirname, '../web/public/films/way', `${w.id.slice(4)}.${x}`); expect(existsSync(p), p).toBe(true); expect(statSync(p).size).toBeLessThan(2_500_000); } }
  });
  it('is kept on the scene, one at a time, and takes the place of a layout', () => {
    const items = withTrick(['sound: typing', 'lay: top|paper', trickItem('flash')], 'glitch'); expect(items).toEqual(['sound: typing', 'trick: glitch']); expect(trickOf(items)).toBe('glitch'); expect(withTrick(items, null)).toEqual(['sound: typing']);
    expect(trickOf(['trick: nonsense'])).toBeNull(); expect(trickOn({ visual: 'words', items })).toBeNull(); expect(trickOn({ visual: 'footage', items })).toBe('glitch');
  });
  it('keeps the effect when a design is worn over it', () => { for (const s of made('fisheye', { design: 'big-numbers' }).scenes.filter((x) => x.visual === 'footage')) expect(trickOn(s)).toBe('fisheye'); });
  it('names the shots of a list in order, and starts a new list after a break or when it is full', () => {
    const shot = (headline: string, on = true) => ({ headline, sub: headline === 'a' ? 'Three things' : '', items: on ? [trickItem('list')] : [] }), out = relist([shot('a'), shot('*b*'), shot('x', false), shot('c')]);
    expect(rowsOf(out[1]!)).toEqual({ title: 'Three things', total: 2, names: ['a', 'b'] }); expect(rowsOf(out[3]!)).toEqual({ title: '', total: 1, names: ['c'] }); expect(relist(out)).toEqual(out);
    const long = relist(Array.from({ length: LIST_MOST + 2 }, (_, i) => shot(`n${i}`))); expect(rowsOf(long[LIST_MOST - 1]!).names).toHaveLength(LIST_MOST); expect(rowsOf(long[LIST_MOST]!)).toMatchObject({ total: 2, names: [`n${LIST_MOST}`] }); for (const s of long) expect(s.items.length).toBeLessThanOrEqual(18);
  });
  it('puts the pictures before it inside each photo, and waits while two captions share one', () => {
    const shot = (id: string) => ({ headline: '', assets: [id], items: [trickItem('pull')] }), out = relist(['a', 'b', 'b', 'c'].map(shot)).map((s) => innerOf(s.items));
    expect(out.map((x) => x.before.map((b) => b.id))).toEqual([[], ['a'], ['a'], ['b', 'a']]); expect(out.map((x) => x.still)).toEqual([false, false, true, false]); expect(out.map((x) => x.n)).toEqual([0, 1, 1, 2]);
  });
  it('counts cards that follow each other, and starts again after a break', () => {
    const shot = (on: boolean) => ({ headline: '', items: on ? [trickItem('count')] : [] }), out = relist([true, true, false, true].map(shot)); expect(out.map((s) => nthOf(s.items))).toEqual([{ n: 1, of: 2 }, { n: 2, of: 2 }, { n: 1, of: 1 }, { n: 1, of: 1 }]); expect(relist(out)).toEqual(out);
  });
  it('hangs the other pictures of the film on a video wall, each one once', () => {
    const shot = (id: string, on = false) => ({ headline: '', assets: [id], items: on ? [trickItem('wall')] : [] }), out = relist([shot('a'), shot('b'), shot('a'), shot('c', true)]); expect(innerOf(out[3]!.items).before.map((x) => x.id)).toEqual(['a', 'b']); expect(relist(out)).toEqual(out);
    const many = relist([...Array.from({ length: 14 }, (_, i) => shot(`p${i}`)), shot('end', true)]).at(-1)!; expect(innerOf(many.items).before).toHaveLength(WALL_MOST); expect(many.items.length).toBeLessThanOrEqual(18);
  });
  it('shows other pictures from the whole film in panels, and only earlier ones on a wall', () => {
    const shot = (id: string, t?: 'nine' | 'wall') => ({ headline: '', assets: [id], items: t ? [trickItem(t)] : [] }), out = relist([shot('a'), shot('b', 'nine'), shot('c'), shot('d', 'wall'), shot('e')]); expect(innerOf(out[1]!.items).before.map((x) => x.id)).toEqual(['a', 'c', 'd', 'e']); expect(innerOf(out[3]!.items).before.map((x) => x.id)).toEqual(['c', 'b', 'a']);
  });
  it('flies into the shots that follow, and waits while two captions share one', () => {
    const shot = (id: string, on = true) => ({ headline: '', assets: [id], items: on ? [trickItem('dive')] : [] }), out = relist([shot('a'), shot('a'), shot('b'), shot('c', false)]).map((s) => innerOf(s.items)); expect(out.slice(0, 3).map((x) => x.before.map((b) => b.id))).toEqual([[], ['b', 'c'], ['c']]); expect(out.map((x) => x.still)).toEqual([true, false, false, false]);
  });
  it('rolls a number up by one, and leaves other words to the caption', () => {
    expect(yearOf({ headline: '*2027*', sub: 'is yours' })).toEqual({ from: '2026', to: '2027', under: 'is yours' }); expect(yearOf({ headline: '100 days' })).toEqual({ from: ' 99', to: '100', under: 'days' }); expect(yearOf({ headline: 'Happy new year' })).toBeNull(); expect(yearOf({ headline: '0' })).toBeNull();
  });
  it('shares words out over plain cards', () => {
    const w = (x: string) => x.split(' ').map((text) => ({ text, big: false })); expect(cardsOf(w('We had a plan, it was good, then we saw it'))).toEqual(['We had a plan', 'it was good', 'then we saw it']); expect(cardsOf(w('one two three four five'))).toEqual(['one two', 'three four', 'five']);
  });
  it('takes turns by sentence, or by comma when there is one sentence', () => {
    const w = (x: string) => x.split(' ').map((text) => ({ text, big: false })); expect(turnsOf(w('Is it done yet? It is done. Already?'))).toEqual(['Is it done yet?', 'It is done', 'Already?']); expect(turnsOf(w('Day one, Day 1,000'))).toEqual(['Day one', 'Day 1,000']); expect(turnsOf(w('Oh.'))).toEqual(['Oh']); expect(turnsOf([])).toEqual([]);
  });
  it('gives the new page and scrapbook both their words and the other pictures', () => {
    for (const id of ['album', 'scrap', 'versus', 'then'] as const) { const film = made(id), s = relist(film.scenes).find((x) => trickOn(x) === id)!, html = sceneHtml(s, styled(brand, film), FORMATS[0]!, src); expect(html).toContain('data-said'); expect(html).toContain('class="print"'); } expect(new Set(NEW).size).toBe(8);
  });
  it('hands an effect its words, with the ones between stars marked', () => {
    expect(saidOf({ headline: 'The best *idea* wins', sub: 'Good *news*' }, '#fff')).toEqual({ words: [{ text: 'The', big: false }, { text: 'best', big: false }, { text: 'idea', big: true }, { text: 'wins', big: false }], small: 'Good news', accent: '#fff' }); expect(saidOf({ headline: ' ' }, '#fff')).toBeNull();
  });
  it('gives the new effects their words, and the ones that need them the other pictures', () => {
    for (const id of ['calendar', 'finger', 'cube', 'floating', 'letters', 'typed'] as const) expect(writes(id), id).toBe(true); for (const id of ['burst', 'kaleido'] as const) expect(writes(id), id).toBe(false);
    for (const id of ['cube', 'burst', 'letters'] as const) { expect(crowd(id), id).toBe(true); const s = relist(made(id).scenes).find((x) => trickOn(x) === id)!; expect(innerOf(s.items).before.length, id).toBeGreaterThan(0); }
  });
  it.each(FORMATS.map((f) => [f.id, f] as const))('keeps the smaller picture on the page in %s', (_, f) => { for (const id of ['circle', 'wide', 'list'] as const) { const b = roomOf(id, f); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(f.w); expect(b.y + b.h).toBeLessThanOrEqual(f.h); } });
  it('writes safe pages in every shape', () => {
    for (const w of WAYS) { const film = made(w.id.slice(4)), b = styled(brand, film); for (const f of FORMATS) for (const s of relist(film.scenes)) { const html = sceneHtml({ ...s, headline: '<script>x</script>', items: s.items.map((x) => (x.startsWith('row: ') ? 'row: <script>x</script>' : x)) }, b, f, src); expect(html).not.toContain('<script'); if (trickOn(s)) expect(html).toMatch(/canvas class="trick"|class="ins"/); } }
  });
});
