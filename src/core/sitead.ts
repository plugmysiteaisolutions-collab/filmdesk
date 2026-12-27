import { z } from 'zod';
import { MARK } from './cuts.ts';
import { Brand, Brief, Film } from './schema.ts';
import { guessFrom, PRESETS, presetOf } from './presets.ts';
import type { SiteReport } from './sitecheck.ts';

/** An ad made from a business's own website: its pictures, its words, its offer. Nothing is added that the page does not say. */
export const MOST = 6;
export const WORKFLOW = 'website-ad';
/** The lettering made for words over a picture. */
export const WEAR = ['cinema', 'cinema-clean', 'cinema-poster', 'captions', 'captions-bold', 'captions-marker', 'captions-box', 'captions-clean', 'captions-serif', 'captions-code', 'captions-glow', 'captions-tag'] as const;
const words = (n: number) => z.string().trim().max(n);
export const SiteAdAsk = z.object({
  name: words(80).min(1, 'Add the business name.'),
  website: z.url({ protocol: /^https?$/ }),
  shots: z.array(z.object({ picture: words(80).min(1), text: words(80).default(''), /** Show the whole picture in a window. For screenshots. */ whole: z.boolean().default(false) })).min(1, 'Pick at least one picture.').max(MOST),
  offer: words(100).default(''),
  end: words(80).default(''),
  /** The kind of business, which sets the lettering, the color of the key words and the music. */
  niche: z.enum(['', ...PRESETS.map((p) => p.id)] as [string, ...string[]]).default(''),
  /** Lettering, when it should differ from the niche's. */
  style: z.enum(WEAR).optional(),
  /** The color of the key words, when it should differ from the brand's. */
  accent: Film.shape.accent,
  colors: Brand.shape.colors.optional(),
  logo: words(80).default(''),
  /** The last scene's background. Light suits a dark logo. */
  ending: z.enum(['dark', 'light']).default('dark'),
  /** The person has the right to use these pictures and says the words are true. */
  confirmed: z.literal(true, 'Tick the box to say you may use these pictures and the words are true.'),
  /** Keep the name, colors and logo as the business in this studio. */
  keep: z.boolean().default(false),
});
export type SiteAdAsk = z.input<typeof SiteAdAsk>;

/** A short name for a picture's address, so the same one is not saved twice. */
export function pictureKey(url: string) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < url.length; i++) { const c = url.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); }

/** Marks the end of a line, so one part stands out. */
export function star(t: string) {
  const plain = t.replaceAll('*', '').trim(), w = plain.split(' '); if (w.length < 3) return plain && `*${plain}*`;
  const n = w.length > 5 ? 3 : w.length > 3 ? 2 : 1; return `${w.slice(0, -n).join(' ')} *${w.slice(-n).join(' ')}*`;
}
const short = (t: string, n: number) => { const s = t.replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const first = /^.{8,}?[^\s.]{3,}[.!?](?=\s+[A-Z])/.exec(s)?.[0] ?? ''; return first && first.length <= n ? first : ''; };
const host = (u: string) => new URL(u).hostname.replace(/^www\./, '');

/** A first draft of every line, taken from the page. People change it before anything is made. */
export function draftFromSite(r: SiteReport) {
  const called = r.name || host(r.url), name = (called.length > 28 ? called.split(/:\s/)[0]! : called).slice(0, 80), same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '');
  // Questions are mostly from a list of questions and answers, so they come last.
  const points = r.points.map((p) => short(p, 60)).filter((p) => p && !same(p, name)).sort((a, b) => Number(a.endsWith('?')) - Number(b.endsWith('?')));
  const about = [short(r.heading, 70), short(r.description, 70)].filter(Boolean), openings = [...about, ...(about.length ? [] : points.slice(0, 1)), `Meet ${name}.`].filter((x, i, all) => x && !same(x, name) && all.findIndex((y) => same(x, y)) === i).slice(0, 4);
  const own = new Set(r.pictures.map((p) => p.near.toLowerCase())), lines = points.filter((p) => !own.has(p.toLowerCase()) && !openings.some((o) => same(o, p)) && !r.offers.includes(p));
  return { name, website: r.url, openings, lines, offers: r.offers, ends: r.asks.some((a) => a.includes(' ')) ? r.asks.filter((a) => a.includes(' ')) : ['Visit our website'], address: host(r.url), colors: r.colors, pictures: r.pictures, logos: r.logos, town: r.town, niche: guessFrom([called, r.heading, r.description, r.points.join('. ')]).id };
}
export type SiteDraft = ReturnType<typeof draftFromSite>;

const spoken = (t: string) => { const s = t.replaceAll('*', '').trim(); return !s ? '' : /[.!?]$/.test(s) ? s : `${s}.`; };
/** Long enough to read at an easy pace. */
const time = (t: string, least: number) => Math.max(least, Math.min(6, Math.ceil((t.split(/\s+/).filter(Boolean).length / 2.7 + 0.8) * 2) / 2));
export function siteFilm(data: SiteAdAsk): Film {
  const a = SiteAdAsk.parse(data), site = host(a.website), niche = a.niche ? presetOf(a.niche) : null;
  const scenes = [
    ...a.shots.map((s, i) => ({ id: `site-${i + 1}`, role: i ? `Picture ${i + 1}` : 'Opening', headline: s.text, voice: spoken(s.text), visual: s.whole ? 'demo' : 'footage', assets: [s.picture], items: niche && !i ? [`music: ${niche.music || 'pulse'}`] : [], seconds: time(s.text, i ? 2.5 : 3), tone: 'light' })),
    ...(a.offer ? [{ id: 'site-offer', role: 'Offer', headline: a.offer, voice: spoken(a.offer), visual: 'words', items: [MARK], seconds: time(a.offer, 3), tone: 'bold' }] : []),
    { id: 'site-end', role: 'Ending', headline: a.end || a.name, sub: a.end ? `${a.name}, ${site}`.slice(0, 160) : site, voice: spoken(a.end || a.name), visual: 'words', items: [MARK], seconds: time(`${a.end} ${a.name}`, 3.5), tone: a.ending },
  ];
  return Film.parse({ title: `${a.name}: from the website`.slice(0, 120), style: a.style ?? niche?.look ?? 'cinema-clean', accent: a.accent, ownColors: true, workflow: WORKFLOW, scenes, brief: Brief.parse({ structure: 'local-intro', formats: ['reel'], seconds: Math.max(6, Math.round(scenes.reduce((n, s) => n + s.seconds, 0))), offer: a.offer.replaceAll('*', '') }),
    caption: [a.shots[0]!.text, a.offer, `${a.end || a.name}: ${site}`].map((x) => x.replaceAll('*', '').trim()).filter(Boolean).join('\n\n') });
}
