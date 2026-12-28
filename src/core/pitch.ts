import { z } from 'zod';
import { type Card, draftCard, template } from './cards.ts';
import { LIBRARY, type Row } from './length.ts';
import { presetFor } from './presets.ts';
import { ADS, adOf, type Line, lineSaid, lastSaid, realAd } from './realads.ts';
import type { Brand, Film } from './schema.ts';
import type { StyleId } from './styles.ts';
import type { TrickId } from './tricks.ts';

/**
 * One offer turned into a small set of ads. Each ad opens another way and all of them ask for the same one thing, so the numbers
 * show which opening brings customers. Every claim comes from what the business typed.
 */
const line = (n: number) => z.string().trim().max(n);
export const GOALS = {
  calls: { name: 'Phone calls', end: 'Call *now*', button: 'Call now', meta: 'Leads', counts: 'calls', link: 'Phone number', sample: '(555) 010-0199' },
  bookings: { name: 'Bookings', end: 'Book *your time*', button: 'Book now', meta: 'Leads', counts: 'bookings', link: 'Booking page', sample: 'yourbusiness.com/book' },
  sales: { name: 'Online sales', end: 'Get *yours*', button: 'Shop now', meta: 'Sales', counts: 'sales', link: 'Product page', sample: 'yourbusiness.com/shop' },
  signups: { name: 'Sign-ups', end: 'Try it *today*', button: 'Sign up', meta: 'Leads', counts: 'sign-ups', link: 'Sign-up page', sample: 'yourbusiness.com/start' },
} as const;
export type GoalId = keyof typeof GOALS;
export const PitchAsk = z.object({
  goal: z.enum(Object.keys(GOALS) as [GoalId, ...GoalId[]]).default('signups'),
  sell: line(48).min(1, 'Say what you sell'), who: line(36).min(1, 'Say who buys it'), pain: line(40).min(1, 'Say what they are tired of'), gain: line(40).min(1, 'Say what they get'),
  /** Optional, because nobody should have to invent an offer or a fact. */
  deal: line(44).default(''), proof: line(80).default(''), link: line(200).default(''),
});
export type PitchAsk = z.infer<typeof PitchAsk>;
export const SAMPLE: PitchAsk = { goal: 'signups', sell: 'scheduling software', who: 'clinic managers', pain: 'chasing no-shows', gain: 'a full calendar', deal: 'First month free', proof: '', link: '' };

export const ANGLES = {
  problem: { name: 'Their problem', why: 'Opens with what bothers them, so the right people stop.', style: 'captions-bold', accent: '#ffe14d', open: ['strain', 'doubt'], trick: '' },
  result: { name: 'The result', why: 'Opens with what they get.', style: 'captions-serif', accent: '#ffd98a', open: ['cheer'], trick: '' },
  deal: { name: 'The offer', why: 'Opens with your offer, for people ready to buy.', style: 'captions-bold', accent: '#b6ff5c', open: ['signal'], trick: 'block' },
  proof: { name: 'The proof', why: 'Opens with your one true fact.', style: 'captions-glow', accent: '#c4a5ff', open: ['team'], trick: '' },
  back: { name: 'Looked and left', why: 'For people who saw your page and did not buy. Show it only to them.', style: 'captions-serif', accent: '#ffb38a', open: ['wait', 'close'], trick: '' },
} as const satisfies Record<string, { name: string; why: string; style: StyleId; accent: string; open: readonly string[]; trick: TrickId | '' }>;
export type AngleId = keyof typeof ANGLES;

const count = z.number().min(0).max(100_000_000).default(0);
const PitchAd = z.object({
  id: z.enum(Object.keys(ANGLES) as [AngleId, ...AngleId[]]), lines: z.array(line(140)).min(1).max(8), end: z.object({ text: line(140), small: line(120) }), card: z.object({ template: line(40), lines: z.array(line(160)).max(8) }),
  /** What goes in the boxes of the ad account. */ text: line(500), headline: line(60),
  spend: count, clicks: count, leads: count,
});
export type PitchAd = z.infer<typeof PitchAd>;
export const Pitch = z.object({ ask: PitchAsk, name: line(120).min(1), ads: z.array(PitchAd).min(1).max(5), page: z.object({ headline: line(120), intro: line(300), points: z.array(line(160)).max(4), button: line(40) }) });
export type Pitch = z.infer<typeof Pitch>;

const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), tidy = (s: string) => s.replaceAll('*', '').trim().replace(/[.!?,;]+$/, '');
/** The last of these that fits, or the shortest one cut at a word. */
const fit = (max: number, ...tries: string[]) => tries.find((t) => t.length <= max) ?? tries.at(-1)!.slice(0, max).replace(/\s+\S*$/, '');

export function draftPitch(brand: Pick<Brand, 'name' | 'website'>, given: PitchAsk): Pitch {
  const ask = PitchAsk.parse(given), g = GOALS[ask.goal], name = brand.name.replaceAll('*', ''), sell = tidy(ask.sell), who = tidy(ask.who), pain = tidy(ask.pain), gain = tidy(ask.gain), deal = tidy(ask.deal), proof = tidy(ask.proof);
  const offer = deal ? `*${up(deal)}*` : 'See *how it works*', also = deal ? ` ${up(deal)}.` : '', where = place(ask.link || brand.website), end = { text: g.end, small: where ? `${name}, ${where}`.slice(0, 120) : name };
  const ad = (id: AngleId, lines: string[], text: string, headline: string, template: string, words: string[]): PitchAd => PitchAd.parse({ id, lines, end, text, headline, card: { template, lines: words } });
  const got = fit(40, `Get ${gain}`, up(gain)), button = fit(26, g.button);
  return Pitch.parse({
    ask, name: fit(120, `${up(sell)} for ${who}`),
    ads: [
      ad('problem', [`Tired of *${pain}?*`, `${up(who)}, *this is for you*`, `${up(sell)} from *${name}*`, `So you get *${gain}*`, offer], `Tired of ${pain}? ${up(sell)} for ${who}, from ${name}.${also}`, got, 'bus-stop', [fit(60, `Tired of ${pain}?`), fit(50, `${name}. ${up(sell)}.`, name)]),
      ad('result', [`*${up(gain)}*`, `Without *${pain}*`, `${up(sell)} *for ${who}*`, `From *${name}*`, offer], `${up(gain)}, without ${pain}. ${up(sell)} from ${name}.${also}`, got, 'halves', [fit(36, up(pain)), fit(36, up(gain)), button]),
      ...(deal ? [ad('deal', [up(deal), `${up(sell)} *for ${who}*`, `Get *${gain}*`, `Done with *${pain}?*`, `It is *your move*`], `${up(deal)}. ${up(sell)} for ${who}, from ${name}.`, fit(40, up(deal)), 'cardboard', [fit(60, `*${up(deal)}*`), fit(50, `${up(sell)}, ${name}`, name)])] : []),
      ...(proof ? [ad('proof', [`*${up(proof)}*`, `${up(sell)} *for ${who}*`, `Tired of *${pain}?*`, `Get *${gain}*`, offer], `${up(proof)}. ${up(sell)} for ${who}, from ${name}.${also}`, got, 'take', [`${up(proof)}.`, fit(40, name)])] : []),
      ad('back', ['Still *thinking about it?*', `${up(sell)} from *${name}*`, `You came for *${gain}*`, 'Questions? *Just ask*', deal ? offer : '*We are still here*'], `Still thinking about it? Ask us anything about ${sell}.${also}`, fit(40, `${up(sell)}, ${name}`, up(sell)), 'billboard', ['Still thinking about it?', fit(50, `${name}. Just ask.`, name)]),
    ],
    page: { headline: `Get ${gain}`, intro: `${up(sell)} for ${who}.${also}`, points: [`No more ${pain}`, ...(proof ? [up(proof)] : []), ...(deal ? [up(deal)] : [])], button: g.button },
  });
}
/** How a link reads on screen: the address without its first part, or the number as typed. */
export const place = (link: string) => link.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/[?#].*$/, '').replace(/\/$/, '');
const isPhone = (link: string) => /^[+\d][\d\s().-]{5,}$|^\(\d/.test(link.trim());
/** The link for one ad, marked so visitor counters can tell the ads apart. A phone number stays as it is. */
export function linkFor(p: Pick<Pitch, 'ask' | 'name'>, id: AngleId, fallback = ''): string {
  const raw = p.ask.link.trim() || fallback.trim(); if (!raw || isPhone(raw)) return raw;
  try { const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); for (const [k, v] of [['utm_source', 'ad'], ['utm_medium', 'paid'], ['utm_campaign', slug(p.name)], ['utm_content', id]] as const) u.searchParams.set(k, v); return u.href; } catch { return raw; }
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).replace(/-$/, '') || 'campaign';

/** The clips under one ad: an opening for its angle, then what fits the kind of business. */
export function rowsOfPitch(ad: Pick<PitchAd, 'id' | 'lines'>, base: string): Row[] {
  const own = adOf(base).shots.map((s) => s.file).filter(Boolean), files = [...new Set([...ANGLES[ad.id].open.map((f) => `${f}.mp4`), ...own, 'signal.mp4', 'team.mp4', 'home.mp4', 'cheer.mp4', 'tap.mp4'])], trick = ANGLES[ad.id].trick;
  return ad.lines.map((text, pos) => { const shot = LIBRARY.find((s) => s.file === files[pos])!, said: Line = { text, small: '', ...(trick && !pos ? { trick } : {}) }; return { key: `p${pos}-${shot.id}`, shot, seconds: Math.min(4, Math.max(2.5, Math.ceil((0.6 + text.split(/\s+/).length / 3.2) * 2) / 2)), line: said, say: lineSaid(said), pos }; });
}
export const baseFor = (b: Pick<Brand, 'name' | 'what' | 'industry'>) => { const id = presetFor(b).id; return ADS.find((a) => a.look?.niche === id)?.id ?? 'for-software'; };
/** The video of one ad, before its clips are stored. */
export function pitchFilm(ad: PitchAd, brand: Brand, clips: Record<string, string>): Film {
  const base = baseFor(brand), rows = rowsOfPitch(ad, base), a = ANGLES[ad.id];
  return realAd({ ad: base, script: 'ready', lines: rows.map((r) => r.line), end: ad.end, style: a.style, accent: a.accent, clips, cuts: rows, say: [...rows.map((r) => r.say), lastSaid(ad.end)] }, brand);
}
export function pitchCard(ad: PitchAd, brand: Brand): Card { const c = draftCard(ad.card.template, brand); return { ...c, lines: template(c.template).slots.map((_, i) => ad.card.lines[i] ?? c.lines[i] ?? ''), caption: ad.text }; }

/** Fewer than this for the best ad, and the order could still be luck. */
export const ENOUGH = 10;
export type Verdict = { cost: Partial<Record<AngleId, number>>; best: AngleId | null; say: string };
/** Which ad to keep. It only names one when there is enough to go on. */
export function judge(p: Pitch): Verdict {
  const what = GOALS[p.ask.goal].counts, ran = p.ads.filter((a) => a.spend > 0), cost = Object.fromEntries(ran.filter((a) => a.leads > 0).map((a) => [a.id, a.spend / a.leads])) as Verdict['cost'];
  const order = ran.filter((a) => a.leads > 0 && a.id !== 'back').sort((a, b) => cost[a.id]! - cost[b.id]!), [first, second] = order, rest = ran.filter((a) => a.id !== 'back' && !a.leads);
  if (!ran.length) return { cost, best: null, say: 'Type what each ad cost and brought. This page then says which one to keep.' };
  if (!first) return { cost, best: null, say: ran.some((a) => a.clicks > 0) ? `People click, and no ${what} yet. Check that the page they land on says the same thing as the ad.` : `No clicks or ${what} yet. Give it a few more days before you change anything.` };
  if (first.leads < ENOUGH || (!second && !rest.length)) return { cost, best: null, say: `Too early to pick one. Wait until the best ad has ${ENOUGH} ${what}${second || rest.length ? '' : ', and run at least two ads'}.` };
  if (second && cost[first.id]! > cost[second.id]! * 0.8) return { cost, best: null, say: `“${ANGLES[first.id].name}” and “${ANGLES[second.id].name}” cost about the same. Keep both running.` };
  if (rest.some((a) => a.spend < cost[first.id]! * 3)) return { cost, best: null, say: `“${ANGLES[first.id].name}” is ahead. Let the others spend a little more before you stop them.` };
  return { cost, best: first.id, say: `Keep “${ANGLES[first.id].name}”. Move the money from the others to it, then test a new opening against it.` };
}
