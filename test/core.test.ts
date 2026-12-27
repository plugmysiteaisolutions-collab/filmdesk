import { LOOP_STYLES } from '../src/core/loop.ts';
import { Make, makeFilm, SECTORS, STORIES, THEMES } from '../src/core/shop.ts';
import { styled } from '../src/core/styles.ts';
import { PLUGMYSITE, PLUGMYSITE_STORIES } from '../src/core/plugmysite.ts';
import { format } from '../src/core/formats.ts';
import { describe, expect, it } from 'vitest';
import { analyse, parseResultsCsv, type Row } from '../src/core/analysis.ts';
import { checkFilm } from '../src/core/checks.ts';
import { draftFilm, draftPlan } from '../src/core/draft.ts';
import { FORMATS } from '../src/core/formats.ts';
import { INDUSTRIES } from '../src/core/industries.ts';
import { Brand, Brief, Film, Post, Result } from '../src/core/schema.ts';
import { fetchPublic, isPublic, readSite } from '../src/core/sitecheck.ts';
import { STRUCTURES } from '../src/core/structures.ts';
import { contrast, palette, sceneHtml } from '../src/render/stage.ts';

const brand = Brand.parse({ name: 'Bright Air', what: 'AC repair, furnace installs, duct cleaning, heat pumps', industry: 'hvac', location: 'Austin', action: 'Book a visit', offer: '$89 tune-up', proof: ['12 years in business'] });
describe('drafts', () => {
  it('writes a valid film for every story and trade, with nothing left unfilled', () => {
    for (const s of STRUCTURES) for (const i of INDUSTRIES) {
      const f = Film.parse(draftFilm({ ...brand, industry: i.id }, Brief.parse({ structure: s.id, seconds: s.seconds })));
      expect(JSON.stringify(f)).not.toMatch(/\{\w+\}|undefined/);
      expect(f.scenes.every((x) => (x.headline.match(/\*/g)?.length ?? 0) % 2 === 0), `${s.id} ${i.id}`).toBe(true);
      expect(Math.abs(f.scenes.reduce((n, x) => n + x.seconds, 0) - s.seconds)).toBeLessThanOrEqual(2);
    }
  });
  it('never drafts an unproven number', () => { for (const s of STRUCTURES) expect(checkFilm(draftFilm(brand, Brief.parse({ structure: s.id, seconds: s.seconds })), brand).filter((c) => /not in your facts/.test(c.text)), s.id).toEqual([]); });
  it('plans the right number of posts and keeps offers to about one in four', () => { const p = draftPlan(brand, { start: '2026-06-01', weeks: 4, perWeek: 4, channels: ['instagram'] }); expect(p).toHaveLength(16); expect(p.filter((x) => x.structure === 'offer').length).toBeLessThanOrEqual(4); expect(p.at(-1)!.date <= '2026-06-28').toBe(true); });
});
describe('checks', () => {
  const film = (x: object) => Film.parse({ title: 't', brief: {}, scenes: [{ id: 'a', role: 'Hook', headline: 'Call us today', seconds: 4, visual: 'words', ...x }] });
  it('does not read a day count followed by a word like "starts" as a star rating', () => { expect(checkFilm(film({ headline: 'Day 1 it starts' }), brand).filter((c) => /not in your facts/.test(c.text))).toEqual([]); });
  it('flags claims that are not in the facts, and accepts the ones that are', () => { expect(checkFilm(film({ headline: 'Over 500 customers' }), brand).some((c) => c.text.includes('500 customers'))).toBe(true); expect(checkFilm(film({ headline: 'With 12 years behind us' }), brand).some((c) => /not in your facts/.test(c.text))).toBe(false); });
  it('flags text too long to read, missing footage and placeholder reviews', () => { const all = [{ headline: 'one two three four five six seven eight nine ten', seconds: 1 }, { visual: 'footage' }, { visual: 'review', items: ['Paste the exact review here'] }]; for (const x of all) expect(checkFilm(film(x), brand).some((c) => c.level === 'fix')).toBe(true); });
});
describe('analysis', () => {
  const row = (n: number, r: object): Row => ({ post: { ...Post.parse({ title: `P${n}`, channel: 'instagram', date: '2026-01-01' }), id: `p${n}`, version: 1, updatedAt: '' }, results: [Result.parse({ postId: `p${n}`, date: '2026-01-08', ...r })], linkClicks: 0 });
  it('says so when there is too little data, and does not judge posts', () => { const a = analyse([row(1, { views: 500, held3s: 10 })]); expect(a.findings[0]!.kind).toBe('data'); expect(a.findings.some((f) => f.kind === 'fix')).toBe(false); });
  it('finds a weak opening against the business’s own median', () => { const a = analyse([1, 2, 3].map((n) => row(n, { views: 1000, held3s: 500 })).concat(row(4, { views: 1000, held3s: 100 }))); expect(a.findings.filter((f) => f.kind === 'fix').map((f) => f.postId)).toEqual(['p4']); });
  it('counts only the newest running total', () => { const r = row(1, { views: 100 }); r.results.push(Result.parse({ postId: 'p1', date: '2026-01-15', views: 300, leads: 2, spend: 10 })); const t = analyse([r]).totals; expect([t.views, t.costPerLead]).toEqual([300, 5]); });
  it('reads spreadsheet exports with quotes and commas', () => { const r = parseResultsCsv('\uFEFFPost,Views,Reach\r\n"Spring, tune-ups","1,200",9\r\n'); expect(r.rows).toEqual([{ postId: 'Spring, tune-ups', views: 1200 }]); expect(r.ignored).toEqual(['Reach']); });
});
describe('website check', () => {
  it('refuses private addresses', async () => {
    for (const ip of ['127.0.0.1', '10.1.1.1', '169.254.169.254', '192.168.0.1', '::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::a00:1']) expect(isPublic(ip), ip).toBe(false); expect(isPublic('8.8.8.8')).toBe(true);
    for (const u of ['http://127.0.0.1/', 'http://localhost/', 'http://[::1]/', 'http://2130706433/', 'file:///etc/passwd', 'http://user:pw@example.com/', 'http://example.com:22/']) await expect(fetchPublic(u), u).rejects.toThrow();
  });
  it('reads titles, buttons and brand colors', () => { const r = readSite('<title>Bright Air | AC repair in Austin</title><style>a{color:#0b543b}</style><h1>AC repair</h1><a href="tel:1">Call</a>', 'https://x.com/'); expect(r.name).toBe('Bright Air'); expect(r.colors).toEqual(['#0b543b']); expect(r.items.find((i) => i.label === 'Tap to call')!.ok).toBe(true); });
});
describe('stage', () => {
  it('keeps headlines readable on any brand color', () => { for (const primary of ['#0b543b', '#ffe600', '#ff0055', '#101010', '#ffffff']) for (const accent of ['#a3e635', '#222222', '#ff7700']) for (const tone of ['dark', 'light', 'bold'] as const) { const p = palette({ ...brand, colors: { ...brand.colors, primary, accent } }, tone); expect(contrast(p.bg, p.text), `${primary} ${accent} ${tone}`).toBeGreaterThanOrEqual(4.5); expect(contrast(p.bg, p.mark)).toBeGreaterThanOrEqual(3); } });
  it('escapes everything the owner types', () => { const s = Film.parse({ title: 't', brief: {}, scenes: [{ id: 'a', role: 'r', headline: '<img src=x onerror=alert(1)>', sub: '"><script>', seconds: 3, visual: 'tiles', items: Array(4).fill('<svg onload=x>') }] }).scenes[0]!; for (const f of FORMATS) expect(sceneHtml(s, brand, f, String)).not.toMatch(/<img src=x|<script|<svg onload/); });
});

describe('story loop', () => {
  it('shows only the film, with no step names or line on it', () => { for (const data of PLUGMYSITE_STORIES) for (const style of LOOP_STYLES) { const film = Film.parse({ ...data, style }), look = styled(Brand.parse(PLUGMYSITE), film); for (const s of film.scenes) { const html = sceneHtml(s, look, format('reel'), () => ''); expect(html, s.id).not.toMatch(/rail|Stakes|Re-hook|Twist|Head fake|Big question/); } } });
});

describe('story loop for every sector', () => {
  it('gives each one a loop film with a look and words that fit', () => {
    for (const sector of SECTORS) {
      const film = makeFilm(Make.parse({ story: sector.id, name: 'Sample Co', colors: THEMES[0]!.colors, font: 'inter', length: 'loop' }));
      expect(film.style.startsWith('loop'), sector.id).toBe(true);
      expect(film.scenes.map((s) => s.role).slice(0, 5), sector.id).toEqual(['Stakes', 'Big question', 'Head fake', 'Head fake', 'Re-hook']);
    }
  });
  it('uses every look', () => { expect(new Set(STORIES.map((s) => makeFilm(Make.parse({ story: s.id, name: 'Sample Co', colors: THEMES[0]!.colors, font: 'inter', length: 'loop' })).style))).toEqual(new Set(LOOP_STYLES)); });
});
