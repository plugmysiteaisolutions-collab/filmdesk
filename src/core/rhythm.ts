import { z } from 'zod';
import { captioned, type Piece, type Word } from './cuts.ts';
import { score } from './direct.ts';
import { insertOf, layOf, nearItem, placeItem } from './inserts.ts';
import { style } from './styles.ts';
import { type Cue, cuesFrom, dress, type Seen, type Template, TEMPLATES, templateOf } from './talk.ts';

/**
 * The refining agent. It holds the rhythm of a format as a few numbers, makes a plan for someone's talk, measures that
 * plan in the same way, changes the one thing that helps most, and goes again until nothing helps. What a person says
 * about a finished clip moves the numbers, so the next clip starts closer to their taste. It works without AI. When the
 * AI director chose the cards, it refines those.
 */
const part = z.number().min(0).max(1);
export const Rhythm = z.object({
  seconds: z.number().min(0).max(4000), /** Seconds between two changes of the picture. */ shot: z.number().min(0.2).max(4000), /** Seconds one caption stays. */ caption: z.number().min(0.2).max(60).nullable(), /** The middle of the captions, from 0 at the top to 1. */ place: part.nullable(),
  /** Share of the time the speaker is as big as usual. */ full: part.nullable(), /** Share of the time nobody is seen. */ away: part.nullable(), /** Share of the changes that only bring the picture closer. */ closer: part, /** How much closer. */ push: part,
});
export type Rhythm = z.infer<typeof Rhythm>;

export const NOTES = [
  { id: 'keep', name: 'I like it' }, { id: 'faster', name: 'Faster' }, { id: 'slower', name: 'Slower' }, { id: 'more-cards', name: 'More cards' }, { id: 'fewer-cards', name: 'Fewer cards' }, { id: 'more-zoom', name: 'More zooms' }, { id: 'calmer', name: 'Calmer' }, { id: 'other-design', name: 'Another design' },
] as const;
export type NoteId = (typeof NOTES)[number]['id'];
const Note = z.enum(NOTES.map((n) => n.id) as [NoteId, ...NoteId[]]);
/** A format someone saved. `designs` counts what they thought of each design made with it. */
export const Kept = z.object({ name: z.string().trim().min(1, 'Give the format a name.').max(60), from: z.enum(['video', 'start']).default('video'), rhythm: Rhythm, designs: z.record(z.string().max(40), z.number().int().min(-20).max(20)).default({}), notes: z.array(z.object({ at: z.string().max(40), note: Note, design: z.string().max(40).default('') })).max(200).default([]) });
export type Kept = z.infer<typeof Kept>;
export const NoteAsk = z.object({ note: Note, design: z.string().max(40).default(''), /** The rhythm of the clip the note is about. */ made: Rhythm.optional() });
export type NoteAsk = z.infer<typeof NoteAsk>;

/** Ways to begin without a video. Ours, from how short talking videos are commonly built. */
export const STARTS: { id: string; name: string; about: string; rhythm: Rhythm }[] = [
  { id: 'fast', name: 'Fast and full', about: 'A change about every two seconds, short captions, many cards.', rhythm: { seconds: 35, shot: 1.9, caption: 1.3, place: 0.66, full: 0.55, away: 0.1, closer: 0.45, push: 0.16 } },
  { id: 'steady', name: 'Steady', about: 'You stay in the picture, with a card on the points that matter.', rhythm: { seconds: 45, shot: 3.6, caption: 1.9, place: 0.7, full: 0.72, away: 0.04, closer: 0.4, push: 0.1 } },
  { id: 'calm', name: 'One long take', about: 'Few changes, longer captions, no zooms.', rhythm: { seconds: 60, shot: 9, caption: 2.6, place: 0.72, full: 0.9, away: 0, closer: 0, push: 0 } },
];

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** One opinion moves the format a little. Liking a clip pulls the format towards how that clip came out. */
export function learn(k: Kept, ask: NoteAsk, at = new Date().toISOString()): Kept {
  const r = { ...k.rhythm }, m = ask.made, designs = { ...k.designs }, vote = (n: number) => { if (ask.design) designs[ask.design] = clamp((designs[ask.design] ?? 0) + n, -20, 20); }, pace = (by: number) => { r.shot = clamp(r.shot * by, 1, 30); if (r.caption !== null) r.caption = clamp(r.caption * Math.sqrt(by), 0.4, 5); }, seen = (by: number) => { r.full = clamp((r.full ?? 0.7) + by, 0.3, 1); };
  // Asking for a change, but not for another design, means the design may stay.
  if (ask.note !== 'keep' && ask.note !== 'other-design' && !designs[ask.design]) vote(1);
  if (ask.note === 'keep') { vote(1); if (m) { r.shot = mix(r.shot, m.shot, 0.3); if (r.caption !== null && m.caption !== null) r.caption = mix(r.caption, m.caption, 0.3); if (r.full !== null && m.full !== null) r.full = mix(r.full, m.full, 0.3); r.closer = mix(r.closer, m.closer, 0.3); } }
  else if (ask.note === 'faster') pace(0.78); else if (ask.note === 'slower') pace(1 / 0.78); else if (ask.note === 'more-cards') seen(-0.12); else if (ask.note === 'fewer-cards') seen(0.12);
  else if (ask.note === 'more-zoom') { r.closer = clamp(r.closer + 0.2, 0, 0.8); r.push = clamp(Math.max(0.06, r.push) * 1.3, 0, 0.3); } else if (ask.note === 'calmer') { r.closer = clamp(r.closer - 0.2, 0, 1); r.push = r.push * 0.6 < 0.03 ? 0 : r.push * 0.6; } else vote(-1);
  return Kept.parse({ ...k, rhythm: r, designs, notes: [...k.notes.slice(-199), { at, note: ask.note, design: ask.design }] });
}

/** What the agent may change. */
export type Plan = { template: string; /** Most words in one caption. */ words: number; /** Longest a caption stays. */ hold: number; /** Plain sentences in a row before one gets a card. */ rest: number; /** How many cards at most. */ cards: number; /** Where the speaker goes, or the design's own way. */ lay: 'own' | 'over' | 'split' | 'away' | 'corner'; zoom: boolean; /** Leaves a sentence without a card after every three. */ gap: boolean };
export type Made = { plan: Plan; pieces: Piece[]; items: string[][]; cues: Cue[]; rhythm: Rhythm };
/** What the agent works on: the words, how long the clip is, and the cards if the AI chose them. */
export type Talk = { words: Word[]; total: number; cues?: ((pieces: Piece[]) => Cue[]) | undefined; faces?: Seen[] | undefined };
export const LIMIT = 55;
/** A caption never covers the face, wherever the other video had it. */
function placed(want: number | null, faces: Seen[]): number | null { if (want === null) return null; const chin = faces.length ? [...faces].map((f) => f.bottom).sort((a, b) => a - b)[Math.floor(faces.length * 0.9)]! : 0.5; return clamp(want, Math.min(0.72, Math.max(0.56, chin + 0.1)), 0.72); }

const WORTH: Record<string, number> = { hook: 9, stat: 6, list: 5, versus: 4, shot: 4, ask: 3, word: 1 };
/** Drops the weakest card out of every run that is too long. */
function apartFrom(all: Cue[]): Cue[] {
  const out = [...all]; for (;;) { let from = 0, cut = -1; for (let i = 1; i <= out.length; i++) { if (i < out.length && out[i]!.first === out[i - 1]!.last + 1) { if (i - from >= ROW) { const run = out.slice(from + 1, i + 1); cut = from + 1 + run.reduce((m, c, k) => ((WORTH[c.gfx.kind] ?? 2) < (WORTH[run[m]!.gfx.kind] ?? 2) ? k : m), 0); break; } } else from = i; } if (cut < 0) return out; out.splice(cut, 1); }
}
function build(t: Talk, p: Plan, like: Rhythm): Made {
  const tpl = templateOf(p.template)!, pieces = captioned(t.words, t.total, { words: p.words, hold: p.hold, most: LIMIT }), all = t.cues?.(pieces) ?? cuesFrom(pieces, [], p.rest), keep = new Set((p.gap ? apartFrom(all) : all).slice().sort((a, b) => (WORTH[b.gfx.kind] ?? 2) - (WORTH[a.gfx.kind] ?? 2) || a.first - b.first).slice(0, p.cards));
  const cues = all.filter((c) => keep.has(c)).map((c, i) => (p.lay === 'own' ? c : { ...c, lay: (p.lay === 'away' || p.lay === 'corner') && i % 2 ? 'split' as const : p.lay })), worn: Template = { ...tpl, punch: p.zoom ? 1 + clamp(like.push || 0.08, 0.04, 0.28) : 1 }, place = placed(like.place, t.faces ?? []);
  const items = dress(pieces, worn, cues, t.faces).map((x) => [...x, ...(place === null || insertOf(x) ? [] : [placeItem(place)]), nearItem(like.closer < 0.05 ? 0.35 : clamp(like.push / 0.12, 0.5, 1.6))]);
  return { plan: p, pieces, items, cues, rhythm: planned(pieces, items, place, style(tpl.look).anim === 'punch') };
}
/** The same numbers, read from a plan instead of from pictures. `single` is a look that shows one word at a time, so each word counts as a caption. */
export function planned(pieces: Piece[], items: string[][], place: number | null = null, single = false): Rhythm {
  let cuts = 0, zooms = 0, full = 0, away = 0, all = 0, push = 0; const looks = pieces.map((_, i) => { const l = layOf(items[i]!), g = insertOf(items[i]!); return { card: g ? `${g.kind}${g.parts.join()}` : '', lay: l?.lay ?? 'full', zoom: l?.zoom ?? 1 }; });
  pieces.forEach((p, i) => {
    const n = p.to - p.from, a = looks[i]!, b = looks[i - 1]; all += n; if (a.lay === 'away') away += n; else if (a.lay === 'full' || a.lay === 'over' || a.lay === 'inset') full += n; if (!b) return;
    const other = a.lay !== b.lay || a.card !== b.card || p.from - pieces[i - 1]!.to > 0.3; if (other || a.zoom !== b.zoom) cuts++; if (!other && a.zoom !== b.zoom) { zooms++; push = Math.max(a.zoom, b.zoom) / Math.min(a.zoom, b.zoom) - 1; }
  });
  const holds = pieces.filter((p) => p.text).flatMap((p) => (single && p.said?.length ? p.said.map((t, i) => (p.said![i + 1] ?? p.to) - t) : [p.to - p.from])).sort((a, b) => a - b); all ||= 1;
  return { seconds: all, shot: Math.max(0.2, all / (cuts + 1)), caption: holds.length ? Math.max(0.2, holds[holds.length >> 1]!) : null, place, full: full / all, away: away / all, closer: cuts ? zooms / cuts : 0, push };
}

/** Below this a caption is about one word. The exact time then follows the speaker, not the format. */
const WORD = 0.7;
const PARTS = [['shot', 0.3], ['caption', 0.26], ['full', 0.22], ['away', 0.08], ['closer', 0.14]] as const;
export type PartId = (typeof PARTS)[number][0];
/** 1 is the same. A pace three times off is 0, and so is a share that is 60 points off. */
export function alike(a: Rhythm, b: Rhythm): { all: number; parts: Partial<Record<PartId, number>> } {
  const parts: Partial<Record<PartId, number>> = {}; let sum = 0, of = 0;
  for (const [k, w] of PARTS) { const x = a[k], y = b[k]; if (x === null || y === null) continue; const s = k === 'caption' && x < WORD && y < WORD ? 1 : k === 'shot' || k === 'caption' ? 1 - Math.min(1, Math.abs(Math.log(x / y)) / Math.log(3)) : 1 - Math.min(1, Math.abs(x - y) / 0.6); parts[k] = s; sum += s * w; of += w; }
  return { all: of ? sum / of : 0, parts };
}

export type Refined = Made & { /** How close it is to the format, 0 to 1. */ like: number; start: number; /** What changed from the first cut to the last, in plain words. */ steps: string[]; /** How many times it went again. */ rounds: number; /** What could not be matched, and why. */ short: string[] };
const s1 = (n: number) => `${n.toFixed(1)} seconds`, pc = (n: number) => `${Math.round(n * 100)}%`;
/** `why` puts the difference between two cuts in words, or is empty when there is none. */
const MOVES: { why: (a: Made, b: Made) => string; to: (p: Plan, m: Made) => Plan[] }[] = [
  { why: (a, b) => (s1(a.rhythm.caption ?? 0) === s1(b.rhythm.caption ?? 0) ? '' : `${b.rhythm.caption! < a.rhythm.caption! ? 'Shortened' : 'Lengthened'} the captions from ${s1(a.rhythm.caption!)} to ${s1(b.rhythm.caption!)} each`), to: (p) => [{ ...p, words: p.words - 1, hold: p.hold * 0.85 }, { ...p, words: p.words - 2, hold: p.hold * 0.65 }, { ...p, words: p.words + 1, hold: p.hold * 1.2 }, { ...p, words: p.words + 3, hold: p.hold * 1.5 }].filter((x) => x.words >= 2 && x.words <= 16 && x.hold >= 1 && x.hold <= 6) },
  { why: (a, b) => (b.cues.length === a.cues.length ? '' : b.cues.length > a.cues.length ? `Went from ${a.cues.length} to ${b.cues.length} cards` : `Took out ${a.cues.length - b.cues.length} of ${a.cues.length} cards`), to: (p, m) => [{ ...p, cards: m.cues.length - 1 }, { ...p, cards: m.cues.length - 3 }, { ...p, cards: 40, rest: 1 }, { ...p, gap: true }, { ...p, cards: 40, rest: 1, gap: true }, { ...p, cards: m.cues.length + 1, rest: 1 }].filter((x) => x.cards >= 1) },
  { why: (a, b) => (a.plan.lay === b.plan.lay ? '' : ({ own: 'Let the design place the speaker', over: 'Kept the speaker full screen under the cards', split: 'Put the cards above the speaker', away: 'Gave some cards the whole screen', corner: 'Made the speaker small next to some cards' } as Record<Plan['lay'], string>)[b.plan.lay]), to: (p) => (['own', 'over', 'split', 'away', 'corner'] as const).filter((l) => l !== p.lay).map((lay) => ({ ...p, lay })) },
  { why: (a, b) => (a.plan.zoom === b.plan.zoom ? '' : b.plan.zoom ? 'Added a zoom on every other cut' : 'Took out the zooms on cuts'), to: (p) => [{ ...p, zoom: !p.zoom }] },
];
/** Habits that make a video work, whatever the format: it opens on a hook, and cards differ from one to the next. */
const habits = (m: Made) => { const s = score({ cues: m.cues, faults: [] }, m.pieces); return s.opens * 0.6 + s.variety * 0.4; };
/**
 * What no rhythm is worth. Without these the numbers can be met by hiding the speaker behind card after card, which
 * scores well and is dull to watch. Seconds with nobody on screen, and sentences in a row under a card.
 */
export const GONE = 4.5, ROW = 3;
export function excess(m: Pick<Made, 'pieces' | 'items' | 'cues'>): number {
  let gone = 0, most = 0, row = 0, long = 0, last = -2; m.pieces.forEach((p, i) => { gone = layOf(m.items[i]!)?.lay === 'away' ? gone + p.to - p.from : 0; most = Math.max(most, gone); });
  for (const c of m.cues) { row = c.first === last + 1 ? row + c.last - c.first + 1 : c.last - c.first + 1; last = c.last; long = Math.max(long, row); }
  return Math.max(0, most - GONE) * 0.1 + Math.max(0, long - ROW) * 0.08;
}
const total = (m: Made, like: Rhythm) => alike(m.rhythm, like).all * 0.88 + habits(m) * 0.12 - excess(m);

function climb(t: Talk, template: string, like: Rhythm): Refined {
  let now = build(t, { template, words: 6, hold: 2.4, rest: 2, cards: 40, lay: 'own', zoom: templateOf(template)!.punch > 1, gap: false }, like), best = total(now, like); const first = now; let rounds = 0;
  for (; rounds < 16; rounds++) {
    let next: { m: Made; n: number } | undefined;
    for (const mv of MOVES) for (const p of mv.to(now.plan, now)) { const m = build(t, p, like), n = total(m, like); if (n > (next?.n ?? best + 0.01)) next = { m, n }; }
    if (!next) break; now = next.m; best = next.n;
  }
  return { ...now, like: alike(now.rhythm, like).all, start: alike(first.rhythm, like).all, steps: MOVES.map((m) => m.why(first, now)).filter(Boolean), rounds, short: missing(now.rhythm, like) };
}
function missing(a: Rhythm, b: Rhythm): string[] {
  const p = alike(a, b).parts, out: string[] = [];
  if ((p.caption ?? 1) < 0.7) out.push(b.caption! < a.caption! ? `Its captions change every ${s1(b.caption!)}. In this design a caption stays at least one second, so yours change every ${s1(a.caption!)}.` : `Its captions stay ${s1(b.caption!)}. Your sentences are shorter, so yours stay ${s1(a.caption!)}.`);
  if ((p.shot ?? 1) < 0.8) out.push(b.shot < a.shot ? `Its picture changes every ${s1(b.shot)}, yours every ${s1(a.shot)}. Pictures of your own on some parts would bring it closer.` : `Its picture changes every ${s1(b.shot)}, yours every ${s1(a.shot)}.`);
  if ((p.full ?? 1) < 0.7) out.push(b.full! < a.full! ? `It covers the speaker more. You said fewer things that make a card.` : `It shows the speaker full screen ${pc(b.full!)} of the time, yours ${pc(a.full!)}.`);
  return out;
}

/** Refines one talk towards a format. Leave `template` empty and it also tries every design and picks one. */
export function refine(t: Talk, k: Pick<Kept, 'rhythm' | 'designs'>, template = '', first: string[] = []): Refined | null {
  if (!t.words.some((w) => w.text.trim())) return null; if (templateOf(template)) return climb(t, template, k.rhythm);
  // Designs they turned down go last, ones they liked first. `first` are the ones that suit the words.
  const taste = (id: string) => (k.designs[id] ?? 0) * 0.05 + (first.includes(id) ? 0.06 - first.indexOf(id) * 0.01 : 0), tries = TEMPLATES.map((x) => ({ id: x.id, n: total(build(t, { template: x.id, words: 6, hold: 2.4, rest: 2, cards: 40, lay: 'own', zoom: x.punch > 1, gap: false }, k.rhythm), k.rhythm) + taste(x.id) })).sort((a, b) => b.n - a.n).slice(0, 5);
  const done = tries.map((x) => climb(t, x.id, k.rhythm)); return done.sort((a, b) => total(b, k.rhythm) + taste(b.plan.template) - total(a, k.rhythm) - taste(a.plan.template))[0]!;
}

/** A format in plain words, for the person who saved it. */
export function described(r: Rhythm): string[] {
  return [`The picture changes about every ${s1(r.shot)}`, ...(r.caption === null ? ['No captions found'] : r.caption < WORD ? ['Captions show about one word at a time'] : [`A new caption about every ${s1(r.caption)}`]), ...(r.place === null ? [] : [`Captions ${r.place < 0.4 ? 'near the top' : r.place < 0.6 ? 'in the middle' : r.place < 0.75 ? 'below the middle' : 'near the bottom'}`]),
    ...(r.full === null ? ['We found no face for most of it, so your cards follow your words'] : [`The speaker is full size ${pc(r.full)} of the time`]), r.closer < 0.08 ? 'Hardly any zooms' : `${pc(r.closer)} of the changes are zooms`];
}
