import { describe, expect, it } from 'vitest';
import { cardHtml } from '../src/render/card.ts';
import { ADS, lastSaid } from '../src/core/realads.ts';
import { ANGLES, baseFor, draftPitch, GOALS, judge, linkFor, type Pitch, PitchAsk, pitchCard, pitchFilm, place, rowsOfPitch, SAMPLE } from '../src/core/pitch.ts';
import { Brand } from '../src/core/schema.ts';

const brand = Brand.parse({ name: 'Northside', website: 'https://www.northside.example' }), full = { ...SAMPLE, proof: 'Open since 2009', link: 'northside.example/start' };
const numbers = (p: Pitch, x: Partial<Record<string, [number, number, number]>>): Pitch => ({ ...p, ads: p.ads.map((a) => { const [spend, clicks, leads] = x[a.id] ?? [0, 0, 0]; return { ...a, spend, clicks, leads }; }) });
describe('one offer as a set of ads', () => {
  it('leaves out the offer and the fact when there is none, and makes nothing up', () => {
    expect(draftPitch(brand, { ...SAMPLE, deal: '' }).ads.map((a) => a.id)).toEqual(['problem', 'result', 'back']); expect(draftPitch(brand, full).ads.map((a) => a.id)).toEqual(['problem', 'result', 'deal', 'proof', 'back']);
    expect(JSON.stringify(draftPitch(brand, { ...SAMPLE, deal: '' }).ads)).not.toMatch(/\d{2,}|free|%/i);
  });
  it('keeps every word whole at the longest answers', () => {
    const w = (n: number) => 'abcdefg '.repeat(20).slice(0, n).trim(), p = draftPitch(Brand.parse({ name: w(80) }), PitchAsk.parse({ sell: w(48), who: w(36), pain: w(40), gain: w(40), deal: w(44), proof: w(80), link: 'x.example' }));
    for (const a of p.ads) { expect(a.headline.length).toBeLessThanOrEqual(40); for (const l of a.lines) expect(l.length).toBeLessThanOrEqual(140); expect(pitchFilm(a, Brand.parse({ name: 'N' }), {}).scenes).toHaveLength(a.lines.length + 1); }
  });
  it('asks for one thing at the end of every ad, with where to go', () => { for (const goal of Object.keys(GOALS) as (keyof typeof GOALS)[]) for (const a of draftPitch(brand, { ...full, goal }).ads) { const last = pitchFilm(a, brand, {}).scenes.at(-1)!; expect([last.headline, last.sub]).toEqual([GOALS[goal].end, 'Northside, northside.example/start']); expect(lastSaid(a.end)).toContain('Northside.'); expect(lastSaid(a.end)).not.toContain('/'); } });
  it('finds a clip for every line, for every kind of business', () => { for (const base of ADS.map((a) => a.id)) for (const a of draftPitch(brand, full).ads) { const rows = rowsOfPitch(a, base); expect(rows.every((r) => r.shot)).toBe(true); expect(new Set(rows.map((r) => r.shot.file)).size).toBe(rows.length); } expect(ADS.some((a) => a.id === baseFor({ name: 'x', what: 'plumbing repairs', industry: 'other' }))).toBe(true); });
  it('opens each ad on its own clip', () => { const first = draftPitch(brand, full).ads.map((a) => rowsOfPitch(a, 'for-software')[0]!.shot.file); expect(new Set(first).size).toBe(Object.keys(ANGLES).length); });
  it('fits its picture layout', () => { for (const a of draftPitch(brand, full).ads) expect(cardHtml(pitchCard(a, brand), brand, () => '')).toContain('</'); });
  it('gives each ad its own link and leaves phone numbers alone', () => {
    const p = draftPitch(brand, full); expect(new URL(linkFor(p, 'problem')).searchParams.get('utm_content')).toBe('problem'); expect(linkFor(p, 'deal')).not.toBe(linkFor(p, 'back'));
    expect(linkFor(draftPitch(brand, { ...full, link: '(555) 010-0199' }), 'deal')).toBe('(555) 010-0199'); expect(place('https://www.a.example/b/?x=1')).toBe('a.example/b');
  });
  it('names a winner only when there is enough to go on', () => {
    const p = draftPitch(brand, full); expect(judge(p).best).toBeNull();
    expect(judge(numbers(p, { problem: [100, 90, 4], result: [100, 80, 1] })).best).toBeNull();
    expect(judge(numbers(p, { problem: [100, 90, 12], result: [105, 80, 12] })).say).toContain('about the same');
    expect(judge(numbers(p, { problem: [100, 90, 20], result: [100, 80, 5] })).best).toBe('problem');
    expect(judge(numbers(p, { problem: [100, 90, 20], result: [5, 4, 0] })).best).toBeNull(); expect(judge(numbers(p, { problem: [100, 90, 20] })).best).toBeNull();
    expect(judge(numbers(p, { back: [10, 5, 20], problem: [100, 9, 12], result: [300, 9, 12] })).best).toBe('problem');
  });
});
