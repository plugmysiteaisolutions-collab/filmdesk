import { describe, expect, it } from 'vitest';
import { alike, answerAt, due, Finder, placeOf, replyNotes, searches, Spot, starters, tagged } from '../src/core/reach.ts';

const f = Finder.parse({ sell: 'AC repair', who: 'landlords', town: 'Austin', link: 'https://example.com/book?x=1' });
const x = 'https://x.com/someone/status/1234567890123';
const notes = (reply: string, more: Partial<Spot> = {}, others: string[] = [], today = 0) => replyNotes({ url: x, said: '', reply, ...more }, others.map((r) => ({ reply: r })), today);
describe('get seen', () => {
  it('knows the site from the link, and is not fooled by look-alikes', () => { expect(placeOf('https://twitter.com/a')).toBe('x'); expect(placeOf('https://old.reddit.com/r/a')).toBe('reddit'); expect(placeOf('https://notx.com/a')).toBe('other'); expect(placeOf('nonsense')).toBe('other'); });
  it('builds working searches only once it knows what they sell', () => { expect(searches(Finder.parse({}))).toEqual([]); for (const s of searches(f)) { const u = new URL(s.url); expect(u.protocol).toBe('https:'); expect([...u.searchParams.values()].join(' ')).toMatch(/AC repair|landlords|Austin/); } expect(searches(Finder.parse({ sell: 'x' })).some((s) => s.place === 'facebook')).toBe(false); });
  it('marks the link with the place and keeps the rest of it', () => { const u = new URL(tagged(f.link, 'reddit')); expect(u.searchParams.get('utm_source')).toBe('reddit'); expect(u.searchParams.get('x')).toBe('1'); expect(tagged('', 'x')).toBe(''); });
  it('opens the reply box on X with the words, and only the post elsewhere', () => { const a = answerAt(x, 'Hi & welcome'); expect(a.filled).toBe(true); expect(new URL(a.url).searchParams.get('in_reply_to')).toBe('1234567890123'); expect(new URL(a.url).searchParams.get('text')).toBe('Hi & welcome'); expect(answerAt('https://reddit.com/r/a/1', 'Hi')).toEqual({ url: 'https://reddit.com/r/a/1', filled: false }); });
  it('stops a copied reply, a blank and one that is too long', () => { const one = 'Check the filter first, then the drain line, because both stop the cold air'; expect(notes(`${one} today`, {}, [one])[0]!.stop).toBe(true); expect(notes('Try ___ first')[0]!.stop).toBe(true); expect(notes('a'.repeat(281))[0]!.stop).toBe(true); expect(notes(one)).toEqual([]); expect(alike(one, 'A completely different thought about roofs and gutters in winter')).toBeLessThan(0.3); });
  it('counts a link as 23 characters on X', () => { expect(notes(`We run a shop ${'a'.repeat(240)} https://example.com/${'b'.repeat(80)}`, { said: 'Anyone know a good one?' })).toEqual([]); });
  it('questions a link nobody asked for, and one that hides whose it is', () => { expect(notes('Try https://example.com').map((n) => n.text).join(' ')).toMatch(/did not ask.*your business/); expect(notes('I run this shop, so I am biased: https://example.com', { said: 'Can anyone recommend a shop?' })).toEqual([]); });
  it('slows down after a full day', () => { expect(notes('Start with the drain line, it is usually that', {}, [], 15)).toHaveLength(1); });
  it('never offers a starter that could go out unfinished', () => { for (const s of starters(f, 'x')) expect(notes(s.text, { said: 'Anyone know?' }).some((n) => n.stop)).toBe(true); });
  it('brings back only open talks that are due', () => { const s = (state: Spot['state'], again: string) => Spot.parse({ url: x, state, again }); expect(due([s('sent', '2027-01-03'), s('talking', '2027-01-01'), s('won', '2027-01-01'), s('sent', '2027-02-01')], '2027-01-03').map((q) => q.again)).toEqual(['2027-01-01', '2027-01-03']); });
  it('refuses a link that is not a web page', () => { expect(Spot.safeParse({ url: 'javascript:alert(1)' }).success).toBe(false); });
});
