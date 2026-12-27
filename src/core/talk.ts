import type { Piece } from './cuts.ts';
import { faceItem, insertItem, type Kind, type Lay, layItem, sinceItem, type SkinId } from './inserts.ts';
import type { StyleId } from './styles.ts';
import { lit, type MoodId } from './presets.ts';

/**
 * Templates for a person talking to the camera. A template says where the speaker sits, what the space around them looks
 * like and how the words move. What goes in that space comes from the talk itself: a number they say becomes a number
 * card, a list becomes a list, a question becomes a title. Nothing is added that was not said.
 */
export type Template = {
  id: string; name: string; group: string; about: string; skin: SkinId; look: StyleId; accent: string;
  /** Where the speaker is while a card shows. Used in turn, so two in a row do not look alike. */ lays: Lay[];
  /** The speaker when nothing else shows: the whole screen, or a rounded frame on the background. */ rest: 'full' | 'inset';
  /** How much closer every other cut is. */ punch: number; music: MoodId; end: string;
};
const t = (group: string, id: string, name: string, about: string, skin: SkinId, look: StyleId, accent: string, lays: Lay[], rest: Template['rest'], punch: number, music: MoodId, end: string): Template => ({ id, name, group, about, skin, look, accent, lays, rest, punch, music, end });
const TECH = 'Tech and SaaS', COACH = 'Coaches and experts', SHOW = 'Creators and podcasts', SHOP = 'Online shops', HOME = 'Real estate', FIT = 'Health and fitness', LOCAL = 'Local business';

export const TEMPLATES: Template[] = [
  t(TECH, 'top-half', 'Top half', 'White panel above, speaker below, tidy captions.', 'canvas', 'captions-clean', '#7db4ff', ['split'], 'full', 1.12, 'pulse', 'See how it *works*'),
  t(TECH, 'desk-note', 'Desk note', 'One long take with white cards.', 'canvas', 'captions-box', '#ffd84d', ['over', 'over', 'away'], 'full', 1, 'warm', 'Read the *full guide*'),
  t(TECH, 'grid-paper', 'Grid paper', 'Tilted paper cards on a blue drawing board.', 'blueprint', 'captions-clean', '#ffe27a', ['away', 'card'], 'full', 1.14, 'warm', 'Here is the *whole story*'),
  t(TECH, 'yellow-tape', 'Yellow tape', 'Giant words on yellow blocks.', 'block', 'captions-serif', '#ffdd33', ['over', 'split'], 'full', 1.16, 'pulse', 'Try it *today*'),
  t(TECH, 'lamp-light', 'Lamp light', 'Bold words one at a time, and clean white cards.', 'canvas', 'captions-bold', '#ffffff', ['away', 'over'], 'full', 1.22, 'calm', 'Take a *closer look*'),
  t(TECH, 'orange-serif', 'Orange serif', 'Cream panels, key words in orange italics.', 'cream', 'captions-serif', '#ff8a4a', ['split', 'away'], 'full', 1.1, 'pulse', 'See it *for yourself*'),
  t(TECH, 'big-numbers', 'Big numbers', 'Peach paper with fat orange numbers above the speaker.', 'peach', 'captions-box', '#ff9a5c', ['split'], 'full', 1.1, 'jaunty', 'Save this *for later*'),
  t(TECH, 'blue-hook', 'Blue hook', 'Dark glass cards over the speaker, with blue key words.', 'glass', 'captions-clean', '#6ea8ff', ['over'], 'full', 1.12, 'pulse', 'Start *here*'),
  t(TECH, 'pop-windows', 'Pop windows', 'Dark cards open over the speaker, with quick punch-ins.', 'glass', 'captions-box', '#ffb38a', ['over', 'corner'], 'full', 1.24, 'pulse', 'Open it *and try*'),
  t(TECH, 'stat-cards', 'Stat cards', 'The speaker on a rounded card under big numbers.', 'canvas', 'captions-tag', '#ffe14d', ['card', 'away', 'corner'], 'inset', 1.08, 'pulse', 'See it *in action*'),
  t(TECH, 'window-desk', 'Window desk', 'Small serif words and dark glass cards.', 'glass', 'captions-serif', '#f0d39a', ['over', 'away'], 'full', 1.06, 'warm', 'Come and *see*'),
  t(TECH, 'pale-green', 'Numbered', 'Torn paper cards and soft red key words.', 'torn', 'captions-clean', '#ff9b85', ['split', 'over'], 'full', 1.12, 'warm', 'Which one *first?*'),
  t(TECH, 'flash-cards', 'Flash cards', 'Dark cards that cut in, with glowing words.', 'dots', 'captions-glow', '#ffd28a', ['away', 'away', 'over'], 'full', 1.18, 'pulse', 'Now *build it*'),
  t(TECH, 'roundup', 'Roundup', 'Pink panels, marker captions and quick zooms.', 'pink', 'captions-marker', '#ffb3d1', ['split', 'corner'], 'full', 1.2, 'jaunty', 'Which one *do you use?*'),
  t(TECH, 'orange-punch', 'Orange punch', 'Heavy orange capitals and old desktop windows.', 'retro', 'captions-bold', '#ff7a4d', ['split', 'over'], 'full', 1.18, 'pulse', 'Do it *this week*'),
  t(TECH, 'app-tiles', 'App tiles', 'Glowing dark cards above the speaker.', 'neon', 'captions-box', '#9dc1ff', ['split', 'over'], 'full', 1.14, 'pulse', 'Get the *link*'),
  t(TECH, 'white-demo', 'White demo', 'A big headline over a seated speaker, on white.', 'canvas', 'captions-box', '#7db4ff', ['card', 'corner'], 'inset', 1, 'warm', 'See the *demo*'),
  t(TECH, 'agent-team', 'Agent team', 'Old desktop windows on teal, in a split screen.', 'retro', 'captions-box', '#ffa06b', ['split'], 'full', 1.12, 'pulse', 'Put it *to work*'),

  t(COACH, 'story-line', 'Story line', 'Glowing cards above a framed speaker.', 'neon', 'captions-serif', '#c4a5ff', ['card'], 'inset', 1, 'calm', 'What is *your story?*'),
  t(COACH, 'sticker-talk', 'Sticker talk', 'Paper notes and marker captions.', 'torn', 'captions-marker', '#ffd1e0', ['over', 'card'], 'full', 1.14, 'jaunty', 'Tell me *yours*'),
  t(COACH, 'gold-archive', 'Archive', 'Gold key words on dark cards.', 'dots', 'captions-clean', '#ffd45e', ['away', 'over'], 'full', 1.1, 'warm', 'That’s *the story*'),
  t(COACH, 'red-bar', 'Red bar', 'A dark dot grid with red key words above.', 'dots', 'captions-bold', '#ff8f8f', ['split'], 'full', 1.12, 'pulse', 'Start *today*'),
  t(COACH, 'chapters', 'Chapters', 'Torn paper cards over the speaker.', 'torn', 'captions-clean', '#ffe08a', ['over', 'corner'], 'full', 1.16, 'warm', 'On to *the next one*'),
  t(COACH, 'gold-serif', 'Gold serif', 'Gold serif words on cream.', 'cream', 'captions-serif', '#f0cf7e', ['over', 'away'], 'full', 1.12, 'calm', 'Let’s *talk*'),
  t(COACH, 'neon-lines', 'Neon lines', 'Glowing titles on a black grid.', 'neon', 'captions-bold', '#5cf598', ['split', 'away'], 'full', 1.12, 'pulse', 'See the *difference*'),

  t(SHOW, 'glass-list', 'Glass list', 'Checklists on dark glass over one long take.', 'glass', 'captions-clean', '#f0d39a', ['over'], 'full', 1.05, 'calm', 'Hear the *whole talk*'),
  t(SHOW, 'red-caps', 'Red caps', 'Huge red capitals in a dark studio.', 'dots', 'captions-bold', '#ff8080', ['away', 'over'], 'full', 1.2, '', 'Hear the *rest*'),
  t(SHOW, 'pop-ups', 'Pop-ups', 'Old desktop windows, and a box that moves with the voice.', 'retro', 'captions-chase', '#ffe14d', ['over', 'corner', 'split'], 'full', 1.14, 'jaunty', 'Press *play*'),
  t(SHOW, 'cut-paper', 'Cut paper', 'Pink panels and boxed words.', 'pink', 'captions-box', '#ffc4d6', ['split', 'card'], 'full', 1.08, 'jaunty', 'What *do you think?*'),
  t(SHOW, 'cobalt-words', 'Cobalt words', 'Each word lights up as it is said, with solid blue cards.', 'cobalt', 'captions-sing', '#9dc1ff', ['away', 'corner'], 'full', 1.1, 'pulse', 'Watch the *full episode*'),
  t(SHOW, 'yellow-hook', 'Yellow hook', 'Giant yellow words that open every thought.', 'block', 'captions-bold', '#ffe14d', ['over', 'away'], 'full', 1.22, '', 'Follow *for more*'),

  t(SHOP, 'spec-sheet', 'Spec sheet', 'Plain white cards with clean details.', 'canvas', 'captions-clean', '#ffd98a', ['away', 'split'], 'full', 1.06, 'warm', 'Find *yours*'),
  t(SHOP, 'cozy-studio', 'Cozy studio', 'Cream cards and small yellow serif words.', 'cream', 'captions-serif', '#ffe08a', ['over', 'card'], 'full', 1.08, 'warm', 'Come and *look*'),
  t(SHOP, 'report', 'Report', 'Cream cards and clean captions.', 'cream', 'captions-clean', '#ffb38a', ['split', 'away'], 'full', 1.08, 'warm', 'See what’s *new*'),

  t(HOME, 'home-tour', 'Home tour', 'Big capitals and dark glass cards over the tour.', 'glass', 'captions-bold', '#ffcf9e', ['over'], 'full', 1.1, 'pulse', 'Come and *see it*'),
  t(HOME, 'quiet-office', 'Quiet office', 'Thin words and big quiet numbers on black.', 'neon', 'captions-clean', '#f0d39a', ['away', 'over'], 'full', 1.04, 'calm', 'Ask me *anything*'),

  t(FIT, 'countdown', 'Countdown', 'Loud lime cards, with the speaker in a small window.', 'block', 'captions-bold', '#c8ff4d', ['corner', 'split'], 'full', 1.16, 'pulse', 'Which one *today?*'),
  t(FIT, 'word-pop', 'Word pop', 'White cards and bold words that pop.', 'canvas', 'captions-marker', '#c8ff4d', ['card', 'away'], 'full', 1.18, 'pulse', 'Your *first class*'),

  t(LOCAL, 'documentary', 'Documentary', 'Serif words and cream cards.', 'cream', 'captions-serif', '#ffc97a', ['away', 'over'], 'full', 1.05, 'warm', 'Save *a table*'),
  t(LOCAL, 'salon', 'Salon', 'Small serif words, gold key words and pink panels.', 'pink', 'captions-serif', '#f0cf7e', ['over', 'corner'], 'full', 1.08, 'calm', 'Take *an hour*'),
  t(LOCAL, 'workshop', 'Workshop', 'Label tape and cards on a dark dot grid.', 'dots', 'captions-tag', '#ffc933', ['split', 'over'], 'full', 1.12, 'warm', 'Tell us what’s *broken*'),
  t(LOCAL, 'front-desk', 'Front desk', 'Clean white cards and calm captions.', 'canvas', 'captions-clean', '#9fd8ff', ['card', 'over'], 'full', 1.04, 'calm', 'Book a *first visit*'),
];
export const templateOf = (id: string) => TEMPLATES.find((x) => x.id === id);

/** A card, with its words. For a list each part is `seconds~words`, so a line waits until it is said. */
export type Gfx = { kind: Kind; parts: string[] };

/** Too common in plain talk to make a card by themselves, but equal to their figures. */
const DIGITS = 'zero one two three four five six seven eight nine'.split(' ');
const NUMBERS: Record<string, string> = { ten: '10', eleven: '11', twelve: '12', fifteen: '15', twenty: '20', thirty: '30', forty: '40', fifty: '50', sixty: '60', ninety: '90', hundred: '100', half: 'Half', twice: '2x', double: '2x', triple: '3x' };
const bare = (w: string) => w.replace(/^[^\p{L}\p{N}$£€]+|[^\p{L}\p{N}%]+$/gu, ''), cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), clean = (s: string) => s.replace(/[|~*]/g, '').replace(/\s+/g, ' ').trim();
const LEAD = /^(?:and|but|so|or|then|okay|ok|well|now|yeah|also)[, ]+/i, DROP = /^(?:they|we|you|i|it|he|she|that|there|this|to|a|an|the|your|our|my|and|or)\s+/i, WEAK = /^(?:the|a|an|of|to|in|on|and|or|is|are|was|were|it|for|with|at|by|from|that|this|you|we|they|will|can|have|has|be|your|our|my|their|how|not|but|so|if|as|i|when|who|than|until|then|there|just)$/i;

export type Said = { text: string; from: number; pieces: number[] };
/** The talk as sentences, each knowing which pieces it runs across. */
export function talk(pieces: Piece[]): Said[] {
  const out: Said[] = []; let open: Said | undefined;
  pieces.forEach((p, i) => { const text = p.text.replaceAll('*', '').trim(); if (!text) return; if (!open) out.push((open = { text: '', from: p.said?.[0] ?? p.from, pieces: [] })); open.text = `${open.text} ${text}`.trim(); open.pieces.push(i); if (/[.!?…]["”']?$/.test(text)) open = undefined; }); return out;
}
const when = (pieces: Piece[], s: Said, word: number) => { let n = word; for (const i of s.pieces) { const p = pieces[i]!, k = p.text.split(/\s+/).filter(Boolean).length; if (n < k) return p.said?.[n] ?? p.from; n -= k; } return pieces[s.pieces.at(-1)!]!.from; };

/** The picture a sentence asks for, or nothing. */
export function pictureFor(text: string, at: (word: number) => number): Gfx | null {
  const words = text.split(/\s+/), plain = clean(text.replace(LEAD, '')).replace(/[.!…]+$/, '');
  // "They polish the page, they rewrite the pitch, and they tell nobody."
  const parts = text.replace(/[.!?]+$/, '').split(/,\s*|\s+(?=and\s)/).map((x) => x.trim()).filter(Boolean);
  if (parts.length >= 3 && parts.length <= 5 && parts.every((x) => x.split(/\s+/).length <= 7)) { let k = 0; const list = parts.map((x) => { const start = k; k += x.split(/\s+/).length; let y = clean(x.replace(LEAD, '')); while (DROP.test(y) && y.split(' ').length > 2) y = y.replace(DROP, ''); return `${at(start).toFixed(2)}~${cap(y).slice(0, 34)}`; }); return { kind: 'list', parts: list }; }
  // "The subject line was the problem, not the product."
  const no = /(?:^|\s)(?:the |a |an )?([\p{L}\p{N}' -]{2,26}?),? not (?:the |a |an |your |our )?([\p{L}\p{N}' -]{2,26})[.!?]*$/iu.exec(clean(text)); if (no && !/\b(?:do|does|did|can|could|will|would|should|have|has|had|may|might|must|am)$/i.test(no[1]!.trim()) && no[2]!.trim().split(' ').length <= 3) { const yes = no[1]!.trim().split(' ').slice(-2).filter((w, i, a) => !(i === 0 && a.length > 1 && WEAK.test(w))).join(' '); if (yes && !WEAK.test(yes)) return { kind: 'versus', parts: [cap(no[2]!.trim()), cap(yes)] }; }
  const k = words.findIndex((w) => /\d/.test(w) || NUMBERS[bare(w).toLowerCase()] !== undefined);
  if (k >= 0) {
    const n = bare(words[k]!), big = /\d/.test(n) ? n : NUMBERS[n.toLowerCase()]!, after: string[] = []; for (const w of words.slice(k + 1)) { if (after.length >= 3 || (after.length && WEAK.test(bare(w)))) break; after.push(bare(w)); if (/[,.!?;:]$/.test(w)) break; }
    while (after.length && WEAK.test(after[0]!)) after.shift(); const lead = clean(words.slice(Math.max(0, k - 3), k).join(' ')); if (big.length <= 9 && (after.length || lead)) return { kind: 'stat', parts: [big, after.join(' ').slice(0, 34) || lead.slice(0, 34), at(k).toFixed(2)] };
  }
  if (text.endsWith('?') && plain.length <= 80) return { kind: 'ask', parts: [plain] };
  return plain.split(' ').length <= 9 && plain.length <= 54 ? { kind: 'word', parts: [cap(plain)] } : null;
}

/** One card: the sentences it covers, what it shows, and where the speaker goes meanwhile. */
export type Cue = { first: number; last: number; gfx: Gfx; lay?: Lay | undefined };
/** Where the face is, from 0 at the top of the picture to 1 at the bottom. */
export type Face = { top: number; bottom: number };
export type Seen = Face & { /** Seconds into the clip. */ at: number };
const near = (list: number[], part: number) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * part)]!;
/** The face through one stretch: nearly its highest top and its lowest chin, so one wrong look does not count. A stretch without a look uses the whole clip. */
export function faceIn(seen: Seen[], from: number, to: number): Face | null {
  const here = seen.filter((s) => s.at >= from - 0.25 && s.at <= to + 0.25), l = here.length ? here : seen; return l.length ? { top: near(l.map((s) => s.top), 0.1), bottom: near(l.map((s) => s.bottom), 0.9) } : null;
}
export const sentencesOf = (pieces: Piece[]) => talk(pieces).map((s) => { const a = pieces[s.pieces[0]!]!, b = pieces[s.pieces.at(-1)!]!; return { text: s.text, from: a.from, to: b.to }; });
/** Finds the second, counted from the start of the cue, at which some words of it are said. */
export function heardAt(pieces: Piece[], first: number, last: number, find: string): number {
  const said = talk(pieces).slice(first, last + 1), start = said[0] ? pieces[said[0].pieces[0]!]!.from : 0, key = tokens(find).filter((w) => !WEAK.test(w));
  for (const s of said) { const w = s.text.split(/\s+/), i = w.findIndex((x) => tokens(x).some((y) => y === key[0])); if (i >= 0) return Math.max(0, played(pieces, start, when(pieces, s, i))); }
  return 0;
}
/** Seconds of film between two moments of the clip. Pauses that were cut out do not count. */
const played = (pieces: Piece[], from: number, to: number) => pieces.reduce((n, p) => n + Math.max(0, Math.min(p.to, to) - Math.max(p.from, from)), 0);
/** Words as they compare: small letters, no punctuation, numbers as figures. */
export const tokens = (t: string) => t.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/[’']/g, '').split(/[^\p{L}\p{N}.%$£€]+/u).map((w) => w.replace(/^\.+|\.+$/g, '')).filter(Boolean).map((w) => NUMBERS[w]?.toLowerCase() ?? (DIGITS.includes(w) ? String(DIGITS.indexOf(w)) : w));

/** The cards the words ask for, decided without AI. `shots` are the person's own pictures; they take the place of plain word cards. `rest` is how many plain sentences it takes before one gets a card. */
export function cuesFrom(pieces: Piece[], shots: string[] = [], rest = 2): Cue[] {
  const out: Cue[] = []; let quiet = 0, shot = 0;
  talk(pieces).forEach((s, n) => {
    const start = pieces[s.pieces[0]!]!.from; let g = pictureFor(s.text, (w) => Math.max(0, played(pieces, start, when(pieces, s, w))));
    if (n === 0) { const t = clean(s.text.replace(LEAD, '')).replace(/[.!…]+$/, ''); g = g?.kind === 'stat' || g?.kind === 'list' ? g : t.length <= 84 ? { kind: 'hook', parts: [cap(t)] } : null; }
    // A plain sentence gives the eyes a rest. Two in a row bring a word card or one of their pictures.
    else if (g?.kind === 'word' || !g) { quiet++; if (quiet < rest) g = null; else if (shots.length) g = { kind: 'shot', parts: [shots[shot++ % shots.length]!] }; }
    if (g) { quiet = 0; out.push({ first: n, last: n, gfx: g }); }
  });
  return out;
}

/** The last card, in the same design. */
export const closing = (tpl: Template) => [layItem('away', tpl.skin), insertItem('end')];
/** With captions under the card, a card over the picture needs this much of the height to itself. */
const ROOM = 0.24;
/** Turns the cards into items for each piece's scene, and says where the speaker sits in every piece. */
export function dress(pieces: Piece[], tpl: Template, cues: Cue[], seen: Seen[] = []): string[][] {
  const out: string[][] = pieces.map(() => []), said = talk(pieces); let turn = 0;
  for (const c of cues) {
    const own = said.slice(c.first, c.last + 1).flatMap((s) => s.pieces), seconds = own.reduce((k, i) => k + pieces[i]!.to - pieces[i]!.from, 0); if (seconds < 0.9 || own.some((i) => out[i]!.length)) continue;
    const face = faceIn(seen, pieces[own[0]!]!.from, pieces[own.at(-1)!]!.to); let lay = c.lay ?? tpl.lays[turn % tpl.lays.length]!; turn++;
    // Nobody wants to lose sight of the speaker for long, or on the first line.
    if (lay === 'away' && (seconds > 4 || c.first === 0)) lay = tpl.lays.find((l) => l !== 'away') ?? 'over'; if (c.first === 0 && lay === 'corner') lay = 'over';
    // A card never covers the face. Without room for it above, the picture moves down instead.
    const captions = c.gfx.kind === 'stat' || c.gfx.kind === 'list' || c.gfx.kind === 'versus' || c.gfx.kind === 'shot'; if (lay === 'over' && face && (captions ? face.top < ROOM + 0.1 : face.bottom > 0.56)) lay = 'split';
    // A wide picture of someone's own is shown whole, so nothing goes on top of it.
    if (own.some((i) => pieces[i]!.pic && pieces[i]!.wide) && (lay === 'over' || lay === 'corner')) lay = 'split';
    let since = 0; for (const i of own) { const p = pieces[i]!; if (!p.cover) out[i] = [layItem(lay, tpl.skin), insertItem(c.gfx.kind, ...(c.gfx.kind === 'hook' || c.gfx.kind === 'word' || c.gfx.kind === 'ask' ? c.gfx.parts.map(lit) : c.gfx.parts)), sinceItem(since)]; since += p.to - p.from; }
  }
  let close = false; pieces.forEach((p, i) => { if (p.cover) return; if (!out[i]!.length) { close = !close; out[i] = [layItem(tpl.rest, tpl.skin, close ? tpl.punch : 1)]; } const f = faceIn(seen, p.from, p.to); out[i]!.push(faceItem(f ? (f.top + f.bottom) / 2 : 0.36)); });
  return out;
}
