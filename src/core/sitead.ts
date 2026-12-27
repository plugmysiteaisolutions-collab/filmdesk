import { z } from 'zod';
import { Brand, Brief, Film } from './schema.ts';
import { draftIdeas, PARTS } from './adideas.ts';
import { depthItem } from './depth.ts';
import { insertItem, layItem, type Lay, SKINS } from './inserts.ts';
import { guessFrom, PRESETS, presetOf } from './presets.ts';
import type { SiteReport } from './sitecheck.ts';
import { PAUSE } from './voice.ts';

/** An ad made from a business's own website: its pictures, its words, its offer. Nothing is added that the page does not say. */
export const MOST = 9;
export const WORKFLOW = 'website-ad';
/** The lettering made for words over a picture. */
export const WEAR = ['cinema', 'cinema-clean', 'cinema-poster', 'captions', 'captions-bold', 'captions-marker', 'captions-box', 'captions-clean', 'captions-serif', 'captions-code', 'captions-glow', 'captions-tag'] as const;
const words = (n: number) => z.string().trim().max(n);
export const SiteAdAsk = z.object({
  name: words(80).min(1, 'Add the business name.'),
  website: z.url({ protocol: /^https?$/ }),
  /** The scenes, in order. A picture, or a designed card with words from the site. */
  shots: z.array(z.object({ part: z.enum(PARTS).default('picture'), picture: words(80).default(''), text: words(140).default(''), /** Said by the narrator. Left out, the words on screen are said. */ voice: words(260).optional(),
    /** Show the whole picture in a window. For screenshots. */ whole: z.boolean().default(false), /** Wider than it is tall, so it sits in a frame with the words above it. */ wide: z.boolean().default(false),
    /** The figure of a number card, or the old way in a comparison. */ big: words(48).default(''), points: z.array(words(48)).max(5).default([]), /** Who said the quote. */ who: words(60).default('') }).refine((s) => s.part !== 'picture' || !!s.picture, 'Pick a picture for every picture scene.')).min(1, 'Add at least one scene.').max(MOST),
  offer: words(100).default(''),
  end: words(80).default(''),
  /** `depth` flies the pictures and words through space, with a camera and sound on every cut. `flat` is pictures with words over them. */
  look: z.enum(['flat', 'depth']).default('flat'),
  /** How the cards look. `brand` uses the business's own colors. */
  skin: z.enum(SKINS).default('brand'),
  /** Left out, it is the niche's. */
  music: z.enum(['pulse', 'warm', 'jaunty', 'calm', '']).optional(),
  /** The kind of business, which sets the lettering, the color of the key words and the music. */
  niche: z.enum(['', ...PRESETS.map((p) => p.id)] as [string, ...string[]]).default(''),
  /** Lettering on the pictures, when it should differ from the niche's. */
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
  const facts = { name, openings, lines, offers: r.offers, proof: r.proof.map((p) => p.slice(0, 110)), quotes: r.quotes.filter((q) => q.text.length <= 130), ends: r.asks.filter((a) => a.includes(' ')), pictures: r.pictures };
  return { name, website: r.url, words: (r as { words?: string }).words ?? `${r.title}. ${r.description}\n${r.text}`, proof: facts.proof, quotes: facts.quotes, ideas: draftIdeas(facts, star), openings, lines, offers: r.offers, ends: r.asks.some((a) => a.includes(' ')) ? r.asks.filter((a) => a.includes(' ')) : ['Visit our website'], address: host(r.url), colors: r.colors, pictures: r.pictures, logos: r.logos, town: r.town, niche: guessFrom([called, r.heading, r.description, r.points.join('. ')]).id };
}
export type SiteDraft = ReturnType<typeof draftFromSite>;

const spoken = (t: string) => { const s = t.replaceAll('*', '').trim(); return !s ? '' : /[.!?]$/.test(s) ? s : `${s}.`; };
/** Long enough to read at an easy pace, and to say. */
const time = (t: string, voice: string, least: number) => { const n = (x: string) => x.split(/\s+/).filter(Boolean).length; return Math.max(least, Math.min(8, Math.ceil(Math.max(n(t) / 2.7 + 0.8, n(voice) / 2.6 + 0.2) * 2) / 2)); };
const TONES = ['dark', 'light', 'bold'] as const;
/** The same scenes with a camera. Every word and picture is still the one that was approved; only how it moves differs. */
function depthScenes(a: z.output<typeof SiteAdAsk>, music: string) {
  const site = host(a.website), all = [...new Set(a.shots.map((s) => s.picture).filter(Boolean))].slice(0, 6), from = (id: string) => [id, ...all.filter((x) => x !== id)]; let paged = false, cards = 0;
  const say = (s: { text: string; voice?: string | undefined }) => (s.voice === undefined ? spoken(s.text) : spoken(s.voice)) || PAUSE;
  const beat = (text: string, voice: string, least: number) => Math.max(least, Math.min(7, time(text, voice, least)));
  const scenes = [
    ...a.shots.map((s, i) => {
      const base = { id: `site-${i + 1}`, headline: s.text, voice: say(s), role: i ? `Scene ${i + 1}` : 'Opening', visual: 'words', assets: s.picture ? from(s.picture) : all, tone: 'dark' };
      if (!i && s.text && all.length > 1 && (s.part === 'picture' || s.part === 'question')) return { ...base, items: [depthItem('pile')], seconds: beat(s.text, base.voice, 3) };
      if (s.part === 'picture') {
        // The first picture after the opening is shown as the website itself: someone types the address and the page opens.
        if (i && !paged) { paged = true; return { ...base, items: [depthItem('search', site)], seconds: beat(s.text, base.voice, 4.5) }; }
        return { ...base, items: [depthItem('card')], seconds: beat(s.text, base.voice, 2.5), tone: cards++ % 2 ? 'dark' : 'bold' };
      }
      if (s.part === 'list') { const points = s.points.filter(Boolean); return { ...base, items: [depthItem('ring', ...points)], seconds: Math.max(beat('', base.voice, 2.5), (points.length + 1) * 0.75 + 0.75) }; }
      const who = s.part === 'quote' ? s.who : '';
      return { ...base, items: [depthItem('say', s.part, s.part === 'number' || s.part === 'versus' ? s.big : '', who)], seconds: beat(`${s.text} ${s.big} ${who}`, base.voice, 2.5), tone: TONES[cards++ % 3] };
    }),
    ...(a.offer && a.offer.replaceAll('*', '').toLowerCase() !== a.end.replaceAll('*', '').toLowerCase() ? [{ id: 'site-offer', role: 'Offer', headline: a.offer, voice: spoken(a.offer), visual: 'words', items: [depthItem('say', 'offer')], assets: all, seconds: beat(a.offer, a.offer, 2.5), tone: 'light' }] : []),
    { id: 'site-end', role: 'Ending', headline: a.end || a.name, sub: a.end ? site : '', voice: spoken(a.end || a.name), visual: 'words', items: [depthItem('mark')], assets: all, seconds: beat(`${a.end} ${a.name}`, a.end, 4), tone: a.ending },
  ];
  // Everything is a whole number of half seconds, so each cut is on the beat.
  return scenes.map((s, i) => ({ ...s, seconds: Math.ceil(s.seconds * 2) / 2, items: i || !music ? s.items : [...s.items, `music: ${music}`] }));
}
const CARD = { number: 'stat', list: 'list', versus: 'versus', quote: 'quote', question: 'ask', offer: 'offer' } as const;
export function siteFilm(data: SiteAdAsk): Film {
  const a = SiteAdAsk.parse(data), site = host(a.website), line = (s: { text: string; voice?: string | undefined }) => (s.voice === undefined ? spoken(s.text) : spoken(s.voice)) || PAUSE; let cards = 0, tall = 0;
  const niche = a.niche ? presetOf(a.niche) : null, wear = a.style ?? niche?.look, music = a.music ?? (niche?.music || 'pulse');
  const scenes = a.look === 'depth' ? depthScenes(a, music) : [
    ...a.shots.map((s, i) => {
      const base = { id: `site-${i + 1}`, headline: s.text, voice: line(s), role: i ? `Scene ${i + 1}` : 'Opening' };
      if (s.part !== 'picture') {
        const extra = s.part === 'number' || s.part === 'versus' ? [s.big] : s.part === 'list' ? s.points : s.part === 'quote' ? ['', s.who] : [];
        return { ...base, visual: 'words', items: [layItem('away', a.skin), insertItem(CARD[s.part], ...extra)], seconds: time(`${s.text} ${extra.join(' ')}`, base.voice, 2.5), tone: TONES[cards++ % 3] };
      }
      // Tall pictures take turns, so two in a row do not look alike. A wide one keeps its shape in a frame.
      const lay: Lay = !s.text ? 'full' : s.wide ? 'card' : (['over', 'split'] as const)[tall++ % 2]!;
      return { ...base, visual: s.whole ? 'demo' : 'footage', assets: [s.picture], /** With a lettering picked, words over a picture wear it. Without one they stand on a card. */ items: s.whole || (lay === 'over' && wear) ? [] : [layItem(lay, a.skin), ...(s.text ? [insertItem('hook')] : [])], seconds: time(s.text, base.voice, i ? 2.5 : 3), tone: i % 2 ? 'light' : 'dark' };
    }),
    ...(a.offer ? [{ id: 'site-offer', role: 'Offer', headline: a.offer, voice: spoken(a.offer), visual: 'words', items: [layItem('away', a.skin), insertItem('offer')], seconds: time(a.offer, a.offer, 3), tone: 'light' }] : []),
    { id: 'site-end', role: 'Ending', headline: a.end || a.name, sub: a.end ? site : '', voice: spoken(a.end || a.name), visual: 'words', items: [layItem('away', a.skin), insertItem('end')], seconds: time(`${a.end} ${a.name}`, a.end, 3.5), tone: a.ending },
  ].map((s, i) => (i || !music ? s : { ...s, items: [...s.items, `music: ${music}`] }));
  const facts = a.shots.map((s) => [s.text, s.big, s.points.join('. '), s.voice ?? ''].join(' ')).join('\n').replaceAll('*', '').slice(0, 1000);
  return Film.parse({ title: `${a.name}: from the website`.slice(0, 120), style: wear ?? 'cinema-clean', accent: a.accent, ownColors: true, workflow: WORKFLOW, site, scenes, brief: Brief.parse({ structure: 'local-intro', formats: ['reel'], seconds: Math.max(6, Math.min(180, Math.round(scenes.reduce((n, s) => n + s.seconds, 0)))), offer: a.offer.replaceAll('*', ''), /** The owner said these are true. */ notes: facts }),
    caption: [a.shots[0]!.text, a.offer, `${a.end || a.name}: ${site}`].map((x) => x.replaceAll('*', '').trim()).filter(Boolean).join('\n\n') });
}
