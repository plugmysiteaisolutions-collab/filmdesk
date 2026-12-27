import { describe, expect, it } from 'vitest';
import { draftIdeas, figure } from '../src/core/adideas.ts';
import { checkFilm } from '../src/core/checks.ts';
import { depthItem, depthOf, DEPTHS, landings, turns } from '../src/core/depth.ts';
import { FORMATS, format } from '../src/core/formats.ts';
import { Brand, Film } from '../src/core/schema.ts';
import { siteFilm, star } from '../src/core/sitead.ts';
import { keyColor } from '../src/render/depth.ts';
import { filmScore, turnOf } from '../src/render/music.ts';
import { sceneHtml } from '../src/render/stage.ts';

const b = Brand.parse({ name: 'Braid & Co' }), pic = (picture: string, text = '') => ({ part: 'picture' as const, picture, text });
const ask = { name: 'Braid & Co', website: 'https://www.braid.example/', look: 'depth' as const, confirmed: true as const, offer: 'Free *delivery*', end: 'Order now', shots: [pic('p1', 'Made from *scratch*'), pic('p2', 'Lemon'), pic('p3'), { part: 'list' as const, text: 'What you *get*', points: ['Babka', 'Challah', 'Rolls'] }, { part: 'number' as const, big: '500+', text: 'loaves a day' }, { part: 'quote' as const, text: 'The best I had', who: 'Ana' }] };
describe('a website ad with depth', () => {
  const f = siteFilm(ask), kinds = f.scenes.map((s) => depthOf(s.items)?.kind);
  it('gives each scene its own move, and types the address once', () => expect(kinds).toEqual(['pile', 'search', 'card', 'ring', 'say', 'say', 'say', 'mark']));
  it('says only what was approved', () => {
    expect(f.scenes.map((s) => s.headline)).toEqual(['Made from *scratch*', 'Lemon', '', 'What you *get*', 'loaves a day', 'The best I had', 'Free *delivery*', 'Order now']);
    expect(depthOf(f.scenes[1]!.items)!.parts).toEqual(['braid.example']); expect(depthOf(f.scenes[5]!.items)!.parts).toEqual(['quote', '', 'Ana']);
  });
  it('cuts on the beat, and nothing needs fixing', () => { for (const s of f.scenes) expect(s.seconds % 0.5).toBe(0); expect(Film.parse(f)).toEqual(f); expect(checkFilm(f, b).filter((c) => c.level === 'fix')).toEqual([]); });
  it('does not ask twice when the offer is the button', () => expect(siteFilm({ ...ask, offer: 'Order *now*' }).scenes.map((s) => s.id)).not.toContain('site-offer'));
  it('works with one picture, and with none', () => { expect(depthOf(siteFilm({ ...ask, shots: [pic('p1', 'One')] }).scenes[0]!.items)?.kind).toBe('card'); const none = siteFilm({ ...ask, shots: [{ part: 'question', text: 'Hungry?' }] }); for (const s of none.scenes) expect(sceneHtml(s, b, format('reel'), (x) => x)).not.toContain('<img'); });
  it('draws every scene in every size with the words made safe', () => { for (const { id } of FORMATS) for (const s of f.scenes) { const h = sceneHtml(s, b, format(id), (x) => x); expect(h).toContain('data-depth'); expect(h).not.toMatch(/NaN|undefined|Braid & Co/); } });
  it('leaves the simple look alone', () => { const plain = siteFilm({ ...ask, look: 'flat' }); expect(plain).toEqual(siteFilm({ ...ask, look: undefined })); expect(plain.scenes.some((s) => depthOf(s.items))).toBe(false); });
  it('has sound for the whole length, without clipping', () => { expect(turnOf(f.style, f.scenes)).toBe(0); const m = filmScore(f.scenes, 0), n = f.scenes.reduce((x, s) => x + s.seconds, 0); expect(m.left.length).toBe(Math.round(n * m.rate)); let top = 0; for (const v of m.left) top = Math.max(top, Math.abs(v)); expect(top).toBeGreaterThan(0.5); expect(top).toBeLessThan(0.9); });
});
describe('the pieces', () => {
  it('reads back what it wrote, and leaves out words that do not fit', () => { for (const k of DEPTHS) expect(depthOf([depthItem(k, 'a|b', 'c')])).toEqual({ kind: k, parts: ['a/b', 'c'] }); expect(depthItem('ring', ...Array.from({ length: 9 }, () => 'x'.repeat(40))).length).toBeLessThanOrEqual(160); expect(depthOf(['depth: spin'])).toBeNull(); });
  it('lands and turns inside the scene', () => { for (const n of [1, 3, 6]) for (const T of [2.5, 4, 7]) { expect(Math.max(...landings(n, T))).toBeLessThan(T - 0.5); } expect(turns(4, 3.75).at(-1)).toBeLessThan(3); });
  it('picks the lively color, and black for a black and white brand', () => { const c = b.colors; expect(keyColor({ ...c, primary: '#111111', accent: '#dc2626' })).toBe('#dc2626'); expect(keyColor({ ...c, primary: '#111111', accent: '#eeeeee' })).toBe('#111111'); });
});
describe('a first draft', () => {
  it('leaves out section numbers and sentences too long to show whole', () => { expect(figure('03 Business websites')).toBeNull(); expect(figure('Monthly plans renew until cancelled. New customers get 14 days free; card processing fees are separate.')).toBeNull(); expect(figure('Three plans, 14 days free')).toEqual({ big: '14', line: 'days free' }); });
  it('does not list the furniture of a page as something you get', () => { const d = { name: 'x', openings: ['Good bread'], lines: ['Join the newsletter', 'Featured Favorites', 'Babkas', 'Challah', 'Rolls'], offers: [], proof: [], quotes: [], ends: [], pictures: [{ near: '' }, { near: '' }] }; expect(draftIdeas(d, star)[0]!.scenes.find((s) => s.part === 'list')!.points).toEqual(['Babkas', 'Challah', 'Rolls']); });
});
