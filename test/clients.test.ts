import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { draftIdea, rowsOfIdea, subjectOf, TELLS } from '../src/core/idea.ts';
import { adSheet, inkOn, landingPage, target } from '../src/core/landing.ts';
import { costOf, INCLUDED, lengthFor, MODELS } from '../src/core/models.ts';
import { BUILDS, orderLink, PLANS, TRADES } from '../src/core/offers.ts';
import { pack, unpack } from '../src/core/pack.ts';
import { ADS } from '../src/core/realads.ts';
import { baseFor, budget, draftPitch, openers, pitchFilm, SAMPLE, timeline } from '../src/core/pitch.ts';
import { Answer, answerMail, Asked } from '../src/core/review.ts';
import { Brand } from '../src/core/schema.ts';
import { zip } from '../src/core/zip.ts';
import { Agency } from '../src/server/agency.ts';
import { Store } from '../src/server/db.ts';
import { Studio } from '../src/server/service.ts';

const brand = Brand.parse({ name: 'Northside', website: 'https://www.northside.example' }), pitch = (money = {}) => ({ ...draftPitch(brand, SAMPLE), money: { daily: 20, days: 14, worth: 100, close: 3, start: '', ...money } });

describe('an agency with several clients', () => {
  const make = () => { const store = new Store(mkdtempSync(join(tmpdir(), 'clients-'))), studio = new Studio(store, 'http://localhost'), rooms = new Map<string, string>(), room = (id: string) => { if (!rooms.has(id)) rooms.set(id, store.createWorkspace(id)); return rooms.get(id)!; }, agency = new Agency(studio, room, () => room('home')); return { studio, agency, room }; };
  it('gives each client a studio of their own', () => {
    const { studio, agency, room } = make(), a = agency.add({ name: 'Tidy Tails', website: 'tidytails.example' }), b = agency.add({ name: 'Harbor Dental' });
    studio.saveBrand(room(a.id), { ...studio.brand(room(a.id))!, colors: { ...brand.colors, accent: '#00aa55' } });
    expect(studio.brand(room(a.id))!.colors.accent).toBe('#00aa55'); expect(studio.brand(room(b.id))!.colors.accent).not.toBe('#00aa55'); expect(studio.brand(room('home'))).toBeNull();
    expect(agency.overview().clients.map((c) => c.name).sort()).toEqual(['Harbor Dental', 'Tidy Tails']);
  });
  it('writes down what the client said, for that client only', () => {
    const { agency } = make(), a = agency.add({ name: 'A' }), b = agency.add({ name: 'B' }), r = agency.ask(a.id, { title: 'Spring ad', what: 'film', item: 'f1' });
    expect(agency.overview().clients.find((c) => c.id === a.id)!.waiting).toBe(1); expect(() => agency.answer(b.id, r.id, { answer: 'yes', by: 'Sam' })).toThrow('could not find');
    expect(agency.answer(a.id, r.id, { answer: 'change', note: 'Our blue', by: 'Sam' })).toMatchObject({ answer: 'change', note: 'Our blue', by: 'Sam' }); expect(agency.overview().clients.find((c) => c.id === a.id)!.change).toBe(1);
    expect(() => agency.client('nobody')).toThrow('could not find');
  });
  it('sends work and brings the answer back whole', async () => {
    const asked = { client: 'c1', id: 'r1', title: 'Spring ad', from: { name: 'North Star', email: 'me@agency.example' }, items: [{ name: 'One', film: pitchFilm(pitch().ads[0]!, brand, {}) }], brand };
    expect(Asked.parse(await unpack(await pack(asked))).items[0]!.film.scenes.length).toBe(asked.items[0]!.film.scenes.length);
    expect(Answer.safeParse({ client: 'c', id: 'r', title: 't', answer: 'change', by: 'Sam' }).success).toBe(false);
    const m = answerMail(Answer.parse({ client: 'c', id: 'r', title: 'Spring & fall', answer: 'yes', by: 'Sam' }), 'me@agency.example', 'https://x.example/#a'); expect(m.href).toContain('subject=Approved%3A%20Spring%20%26%20fall'); expect(m.body).toContain('https://x.example/#a');
  });
});
describe('money, days and first lines of a campaign', () => {
  it('spends everything it was given and nothing more', () => { for (const daily of [3, 20, 200]) { const b = budget(pitch({ daily })), n = Object.values(b.split).reduce((x: number, y) => x + (y ?? 0), 0); expect(Math.abs(n - daily)).toBeLessThan(0.05); expect(b.total).toBe(daily * 14); } });
  it('tests fewer ads when there is little money', () => { const some = (d: number) => Object.values(budget(pitch({ daily: d })).split).filter(Boolean).length; expect(some(3)).toBeLessThan(some(200)); });
  it('puts the days in order', () => { const t = timeline(pitch(), '2026-12-28').map((x) => x.date); expect(t).toEqual([...t].sort()); });
  it('offers other first lines that fit on the ad', () => { for (const l of openers(SAMPLE, 'problem')) expect(l.length).toBeLessThanOrEqual(140); });
});
describe('the files of a campaign', () => {
  it('writes a page nobody can inject into', () => { const page = landingPage({ ...pitch(), page: { ...pitch().page, headline: '<script>alert(1)</script>' } }, { ...brand, name: '"><img src=x onerror=alert(1)>' }); expect(page).not.toContain('<script>alert'); expect(page).not.toContain('<img src=x'); });
  it('never links to code', () => { for (const bad of ['javascript:alert(1)', ' JaVaScript:alert(1)', 'data:text/html,x']) expect(target(bad)).not.toMatch(/^\s*(javascript|data):/i); });
  it('keeps a spreadsheet from running a cell', () => { const p = pitch(); p.ads[0]!.headline = '=HYPERLINK("x")'; expect(adSheet(p, {}, {}, {})).not.toMatch(/(^|,)"?=/m); });
  it('picks ink that can be read', () => { expect(inkOn('#000000')).not.toBe(inkOn('#ffffff')); });
  it('makes a zip with every file in it', () => { const z = zip([{ name: 'a.txt', body: 'hello' }, { name: 'b/c.txt', body: new Uint8Array([1, 2]) }]), t = new TextDecoder('latin1').decode(z); expect(t.startsWith('PK\x03\x04')).toBe(true); expect(t.split('PK\x01\x02')).toHaveLength(3); expect(t).toContain('hello'); });
});
describe('a prompt becomes an ad', () => {
  it('keeps the subject and makes up no numbers', () => { for (const [tell] of TELLS) for (const p of ['An ad about sourdough baked fresh every morning', 'Same-day phone repair', '']) { const i = draftIdea(p, brand, tell); expect(i.beats.length).toBeGreaterThan(2); expect(i.beats.map((b) => b.text).join(' ')).not.toMatch(/\d/); expect(rowsOfIdea(i)).toHaveLength(i.beats.length); } expect(subjectOf('An ad about sourdough baked fresh every morning').toLowerCase()).toContain('sourdough'); });
  it('counts credits by model and length', () => { const lite = MODELS[0]!, best = MODELS.at(-1)!; expect(costOf(lite, [3])).toBe(lengthFor(lite, 3) * lite.credits); expect(costOf(best, [3, 3])).toBeGreaterThan(costOf(lite, [3, 3])); for (const m of MODELS) expect(costOf(m, [3, 3, 3])).toBeLessThan(INCLUDED); });
});
describe('the clips for a trade', () => {
  it('never shows a dentist an office ad', () => { for (const [name, ad] of [['Harbor Dental', 'for-clinic'], ['Joe Plumbing', 'for-trades'], ['Clean Co Cleaning', 'for-trades'], ['Blue Bakery', 'for-food'], ['Acme', 'for-software']] as const) { expect(baseFor(Brand.parse({ name })), name).toBe(ad); expect(ADS.some((a) => a.id === ad)).toBe(true); } });
});
describe('what PlugMySite sells', () => {
  it('sends every order to its own page on plugmysite.com', () => { const all = [...PLANS, ...BUILDS].map((o) => orderLink(o.path, o.id)); expect(new Set(all).size).toBe(all.length); for (const u of all) expect(new URL(u).origin).toBe('https://plugmysite.com'); expect(orderLink('/start-trial?plan=all', 'crew')).toContain('plan=all'); expect(new Set(TRADES.map(([, p]) => p)).size).toBe(TRADES.length); });
});
