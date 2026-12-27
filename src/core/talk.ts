import { type Piece, SAID } from './cuts.ts';
import type { StyleId } from './styles.ts';
import type { MoodId } from './presets.ts';

/**
 * Templates for a person talking to the camera. A template says where the speaker sits, what the space around them looks
 * like and how the words move. What goes in that space comes from the talk itself: a number they say becomes a number
 * card, a list becomes a list, a question becomes a title. Nothing is added that was not said.
 */
export const SKINS = ['canvas', 'dots', 'blueprint', 'peach', 'block', 'glass', 'retro', 'torn', 'cobalt', 'neon', 'cream', 'pink'] as const;
export type SkinId = (typeof SKINS)[number];
/** Where the speaker is while a graphic shows: below it, on a card under it, small in a corner, behind it, or away. */
export type Lay = 'split' | 'card' | 'corner' | 'over' | 'away';
export type Template = {
  id: string; name: string; group: string; about: string; skin: SkinId; look: StyleId; accent: string;
  /** Used in turn, so two graphics in a row do not look alike. */ lays: Lay[];
  /** The speaker when nothing else shows: the whole screen, or a rounded frame on the background. */ rest: 'full' | 'inset';
  /** How much closer every other cut is. */ punch: number; music: MoodId; end: string;
};
const t = (group: string, id: string, name: string, about: string, skin: SkinId, look: StyleId, accent: string, lays: Lay[], rest: Template['rest'], punch: number, music: MoodId, end: string): Template => ({ id, name, group, about, skin, look, accent, lays, rest, punch, music, end });
const TECH = 'Tech and SaaS', COACH = 'Coaches and experts', SHOW = 'Creators and podcasts', SHOP = 'Online shops', HOME = 'Real estate', FIT = 'Health and fitness', LOCAL = 'Local business';

export const TEMPLATES: Template[] = [
  t(TECH, 'top-half', 'Top half', 'White panel above, speaker below, a caption on the seam.', 'canvas', 'captions-clean', '#7db4ff', ['split'], 'full', 1.12, 'pulse', 'See how it *works*'),
  t(TECH, 'desk-note', 'Desk note', 'One take with white cards and a hand-drawn arrow.', 'canvas', 'captions-box', '#ffd84d', ['over', 'over', 'away'], 'full', 1, 'warm', 'Read the *full guide*'),
  t(TECH, 'grid-paper', 'Grid paper', 'Paper cutouts on a blue drawing board.', 'blueprint', 'captions-clean', '#ffe27a', ['away', 'card'], 'full', 1.14, 'warm', 'Here is the *whole story*'),
  t(TECH, 'yellow-tape', 'Yellow tape', 'Giant words on yellow blocks under a handwritten line.', 'block', 'captions-serif', '#ffdd33', ['over', 'split'], 'full', 1.16, 'pulse', 'Try it *today*'),
  t(TECH, 'lamp-light', 'Lamp light', 'A dark room, one word at a time, product cards on white.', 'canvas', 'captions-bold', '#ffffff', ['away', 'over'], 'full', 1.22, 'calm', 'Take a *closer look*'),
  t(TECH, 'orange-serif', 'Orange serif', 'Screens above the speaker, key words in orange italics.', 'cream', 'captions-serif', '#ff8a4a', ['split', 'away'], 'full', 1.1, 'pulse', 'See it *for yourself*'),
  t(TECH, 'big-numbers', 'Big numbers', 'Peach paper with fat orange numbers above the speaker.', 'peach', 'captions-box', '#ff9a5c', ['split'], 'full', 1.1, 'jaunty', 'Save this *for later*'),
  t(TECH, 'blue-hook', 'Blue hook', 'A stacked white and blue title, then windows over the desk.', 'glass', 'captions-clean', '#6ea8ff', ['over'], 'full', 1.12, 'pulse', 'Start *here*'),
  t(TECH, 'pop-windows', 'Pop windows', 'App windows open over the speaker, with quick punch-ins.', 'glass', 'captions-box', '#ffb38a', ['over', 'corner'], 'full', 1.24, 'pulse', 'Open it *and try*'),
  t(TECH, 'stat-cards', 'Stat cards', 'The speaker on a rounded card under big black numbers.', 'canvas', 'captions-tag', '#ffe14d', ['card'], 'inset', 1.08, 'pulse', 'Comment *and I’ll send it*'),
  t(TECH, 'window-desk', 'Window desk', 'Small serif words and glass panels in soft daylight.', 'glass', 'captions-serif', '#f0d39a', ['over', 'away'], 'full', 1.06, 'warm', 'Come and *see*'),
  t(TECH, 'pale-green', 'Numbered', 'Red section numbers over a pale green room.', 'torn', 'captions-clean', '#ff9b85', ['split', 'over'], 'full', 1.12, 'warm', 'Which one *first?*'),
  t(TECH, 'flash-cards', 'Flash cards', 'Kinetic type cards that cut in for a second.', 'dots', 'captions-glow', '#ffd28a', ['away', 'away', 'over'], 'full', 1.18, 'pulse', 'Now *build it*'),
  t(TECH, 'roundup', 'Roundup', 'A countdown of tools, with pink labels and drawn numbers.', 'pink', 'captions-marker', '#ffb3d1', ['split', 'corner'], 'full', 1.2, 'jaunty', 'Which one *do you use?*'),
  t(TECH, 'orange-punch', 'Orange punch', 'Heavy orange capitals and a teal paper list.', 'retro', 'captions-bold', '#ff7a4d', ['split', 'over'], 'full', 1.18, 'pulse', 'Do it *this week*'),
  t(TECH, 'app-tiles', 'App tiles', 'Glowing tiles and a screen above the speaker.', 'neon', 'captions-box', '#9dc1ff', ['split', 'over'], 'full', 1.14, 'pulse', 'Get the *link*'),
  t(TECH, 'white-demo', 'White demo', 'A big headline over a seated speaker, on white.', 'canvas', 'captions-box', '#7db4ff', ['card', 'corner'], 'inset', 1, 'warm', 'See the *demo*'),
  t(TECH, 'agent-team', 'Agent team', 'Teal chat chips and orange tiles in a split screen.', 'retro', 'captions-box', '#ffa06b', ['split'], 'full', 1.12, 'pulse', 'Put it *to work*'),

  t(COACH, 'story-line', 'Story line', 'A glowing line above a boxed speaker.', 'neon', 'captions-serif', '#c4a5ff', ['card'], 'inset', 1, 'calm', 'What is *your story?*'),
  t(COACH, 'sticker-talk', 'Sticker talk', 'Paper notes and stickers, like a bedroom wall.', 'torn', 'captions-marker', '#ffd1e0', ['over', 'card'], 'full', 1.14, 'jaunty', 'Tell me *yours*'),
  t(COACH, 'gold-archive', 'Archive', 'Yellow captions and gold labels on dark.', 'dots', 'captions-clean', '#ffd45e', ['away', 'over'], 'full', 1.1, 'warm', 'That’s *the story*'),
  t(COACH, 'red-bar', 'Red bar', 'Dark dot grid, red title bars, cards above.', 'dots', 'captions-bold', '#ff8f8f', ['split'], 'full', 1.12, 'pulse', 'Start *today*'),
  t(COACH, 'chapters', 'Chapters', 'Torn pastel tags name each chapter.', 'torn', 'captions-clean', '#ffe08a', ['over', 'corner'], 'full', 1.16, 'warm', 'On to *the next one*'),
  t(COACH, 'gold-serif', 'Gold serif', 'Gold and white serif titles above the speaker.', 'cream', 'captions-serif', '#f0cf7e', ['over', 'away'], 'full', 1.12, 'calm', 'Let’s *talk*'),
  t(COACH, 'neon-lines', 'Neon lines', 'Glowing titles on a black grid.', 'neon', 'captions-bold', '#5cf598', ['split', 'away'], 'full', 1.12, 'pulse', 'See the *difference*'),

  t(SHOW, 'glass-list', 'Glass list', 'Checklists on dark glass over one long take.', 'glass', 'captions-clean', '#f0d39a', ['over'], 'full', 1.05, 'calm', 'Hear the *whole talk*'),
  t(SHOW, 'red-caps', 'Red caps', 'Huge red capitals in a dark studio.', 'dots', 'captions-bold', '#ff8080', ['away', 'over'], 'full', 1.2, '', 'Hear the *rest*'),
  t(SHOW, 'pop-ups', 'Pop-ups', 'Old desktop windows on teal.', 'retro', 'captions-box', '#ffe14d', ['over', 'corner', 'split'], 'full', 1.14, 'jaunty', 'Press *play*'),
  t(SHOW, 'cut-paper', 'Cut paper', 'Pink and navy paper shapes.', 'pink', 'captions-box', '#ffc4d6', ['split', 'card'], 'full', 1.08, 'jaunty', 'What *do you think?*'),
  t(SHOW, 'cobalt-words', 'Cobalt words', 'One word at a time, with solid blue cards.', 'cobalt', 'captions-glow', '#9dc1ff', ['away', 'corner'], 'full', 1.1, 'pulse', 'Watch the *full episode*'),
  t(SHOW, 'yellow-hook', 'Yellow hook', 'Giant yellow words that open every thought.', 'block', 'captions-bold', '#ffe14d', ['over', 'away'], 'full', 1.22, '', 'Follow *for more*'),

  t(SHOP, 'spec-sheet', 'Spec sheet', 'White product cards with plain details.', 'canvas', 'captions-clean', '#ffd98a', ['away', 'split'], 'full', 1.06, 'warm', 'Find *yours*'),
  t(SHOP, 'cozy-studio', 'Cozy studio', 'Cream cards and small yellow serif words.', 'cream', 'captions-serif', '#ffe08a', ['over', 'card'], 'full', 1.08, 'warm', 'Come and *look*'),
  t(SHOP, 'report', 'Report', 'Drawn circles, boxed years and cream cards.', 'cream', 'captions-clean', '#ffb38a', ['split', 'away'], 'full', 1.08, 'warm', 'See what’s *new*'),

  t(HOME, 'home-tour', 'Home tour', 'Big stacked capitals over a walk through the house.', 'glass', 'captions-bold', '#ffcf9e', ['over'], 'full', 1.1, 'pulse', 'Come and *see it*'),
  t(HOME, 'quiet-office', 'Quiet office', 'Thin words and big quiet numbers on black.', 'neon', 'captions-clean', '#f0d39a', ['away', 'over'], 'full', 1.04, 'calm', 'Ask me *anything*'),

  t(FIT, 'countdown', 'Countdown', 'Numbered lime cards, speaker in a small window.', 'block', 'captions-bold', '#c8ff4d', ['corner', 'split'], 'full', 1.16, 'pulse', 'Which one *today?*'),
  t(FIT, 'word-pop', 'Word pop', 'White cards and bold words that pop.', 'canvas', 'captions-marker', '#c8ff4d', ['card', 'away'], 'full', 1.18, 'pulse', 'Your *first class*'),

  t(LOCAL, 'documentary', 'Documentary', 'Gold script titles and cream paper cards.', 'cream', 'captions-serif', '#ffc97a', ['away', 'over'], 'full', 1.05, 'warm', 'Save *a table*'),
  t(LOCAL, 'salon', 'Salon', 'Small words, gold key words and rounded cards.', 'pink', 'captions-serif', '#f0cf7e', ['over', 'corner'], 'full', 1.08, 'calm', 'Take *an hour*'),
  t(LOCAL, 'workshop', 'Workshop', 'Labels and cards on a dark dot grid.', 'dots', 'captions-tag', '#ffc933', ['split', 'over'], 'full', 1.12, 'warm', 'Tell us what’s *broken*'),
  t(LOCAL, 'front-desk', 'Front desk', 'Clean white cards and calm captions.', 'canvas', 'captions-clean', '#9fd8ff', ['card', 'over'], 'full', 1.04, 'calm', 'Book a *first visit*'),
];
export const templateOf = (id: string) => TEMPLATES.find((x) => x.id === id);

/** What a scene shows besides the speaker. The first part is the kind, the rest is its text. */
export const LAY = 'lay: ', GFX = 'gfx: ', SINCE = 'since: ';
export type Kind = 'hook' | 'stat' | 'list' | 'ask' | 'versus' | 'word' | 'shot';
export type Gfx = { kind: Kind; /** Words, or for a list `seconds~words`. */ parts: string[] };
export const gfxOf = (items: string[]): Gfx | null => { const g = items.find((i) => i.startsWith(GFX))?.slice(GFX.length).split('|'); return g ? { kind: g[0] as Kind, parts: g.slice(1) } : null; };

const NUMBERS: Record<string, string> = { ten: '10', eleven: '11', twelve: '12', fifteen: '15', twenty: '20', thirty: '30', forty: '40', fifty: '50', sixty: '60', ninety: '90', hundred: '100', half: 'Half', twice: '2x', double: '2x', triple: '3x' };
const bare = (w: string) => w.replace(/^[^\p{L}\p{N}$£€]+|[^\p{L}\p{N}%]+$/gu, ''), cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), clean = (s: string) => s.replace(/[|~*]/g, '').replace(/\s+/g, ' ').trim();
const LEAD = /^(?:and|but|so|or|then|okay|ok|well|now|yeah|also)[, ]+/i, DROP = /^(?:they|we|you|i|it|he|she|that|there|this|to|a|an|the|your|our|my|and|or)\s+/i, WEAK = /^(?:the|a|an|of|to|in|on|and|or|is|are|was|were|it|for|with|at|by|from|that|this|you|we|they|will|can|have|has|be|your|our|my|their|how|not|but|so|if|as|i|when|who|than|until|then|there|just)$/i;

type Said = { text: string; from: number; pieces: number[] };
/** The talk as sentences, each knowing which pieces it runs across. */
function talk(pieces: Piece[]): Said[] {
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
  const no = /(?:^|\s)(?:the |a |an )?([\p{L}\p{N}' -]{2,26}?),? not (?:the |a |an |your |our )?([\p{L}\p{N}' -]{2,26})[.!?]*$/iu.exec(clean(text)); if (no && no[2]!.trim().split(' ').length <= 3) { const yes = no[1]!.trim().split(' ').slice(-2).filter((w, i, a) => !(i === 0 && a.length > 1 && WEAK.test(w))).join(' '); if (yes && !WEAK.test(yes)) return { kind: 'versus', parts: [cap(no[2]!.trim()), cap(yes)] }; }
  const k = words.findIndex((w) => /\d/.test(w) || NUMBERS[bare(w).toLowerCase()] !== undefined);
  if (k >= 0) {
    const n = bare(words[k]!), big = /\d/.test(n) ? n : NUMBERS[n.toLowerCase()]!, after: string[] = []; for (const w of words.slice(k + 1)) { if (after.length >= 3 || (after.length && WEAK.test(bare(w)))) break; after.push(bare(w)); if (/[,.!?;:]$/.test(w)) break; }
    while (after.length && WEAK.test(after[0]!)) after.shift(); const lead = clean(words.slice(Math.max(0, k - 3), k).join(' ')); if (big.length <= 9 && (after.length || lead)) return { kind: 'stat', parts: [big, after.join(' ').slice(0, 34) || lead.slice(0, 34), at(k).toFixed(2)] };
  }
  if (text.endsWith('?') && plain.length <= 80) return { kind: 'ask', parts: [plain] };
  return plain.split(' ').length <= 9 && plain.length <= 54 ? { kind: 'word', parts: [cap(plain)] } : null;
}

/**
 * Plans a whole clip: which pieces show a graphic, and where the speaker sits. `shots` are the person's own pictures, such
 * as a product screen; they take the place of plain word cards. Returns extra items for each piece's scene.
 */
export function plan(pieces: Piece[], tpl: Template, shots: string[] = []): string[][] {
  const out: string[][] = pieces.map(() => []), said = talk(pieces); let turn = 0, quiet = 0, shot = 0;
  said.forEach((s, n) => {
    const first = pieces[s.pieces[0]!]!, start = first.from, seconds = s.pieces.reduce((k, i) => k + pieces[i]!.to - pieces[i]!.from, 0); let g = pictureFor(s.text, (w) => Math.max(0, when(pieces, s, w) - start));
    if (n === 0) { const t = clean(s.text.replace(LEAD, '')).replace(/[.!…]+$/, ''); g = g?.kind === 'stat' || g?.kind === 'list' ? g : t.length <= 84 ? { kind: 'hook', parts: [cap(t)] } : null; }
    // A plain sentence gives the eyes a rest. Two in a row bring a word card or one of their pictures.
    else if (g?.kind === 'word' || !g) { quiet++; if (quiet < 2) g = null; else if (shots.length) g = { kind: 'shot', parts: [shots[shot++ % shots.length]!] }; }
    if (!g || seconds < 0.9) return; quiet = 0;
    // Nobody wants to lose sight of the speaker for long, or on the first line.
    let lay = tpl.lays[turn++ % tpl.lays.length]!; if (lay === 'away' && (seconds > 4 || n === 0)) lay = tpl.lays.find((l) => l !== 'away') ?? 'over'; if (n === 0 && lay === 'corner') lay = 'over';
    let since = 0; for (const i of s.pieces) { const p = pieces[i]!; if (p.cover) continue; out[i] = [`${LAY}${lay}`, `${GFX}${[g.kind, ...g.parts].join('|')}`.slice(0, 160), `${SINCE}${since.toFixed(2)}`]; since += p.to - p.from; }
  });
  let near = false; pieces.forEach((p, i) => { if (p.cover || out[i]!.length) return; near = !near; out[i] = [`${LAY}${tpl.rest}${near && tpl.punch > 1 ? ` ${tpl.punch}` : ''}`]; });
  return out;
}
export const layOf = (items: string[]): { lay: Lay | 'full' | 'inset'; zoom: number } => { const [lay = 'full', z] = items.find((i) => i.startsWith(LAY))?.slice(LAY.length).split(' ') ?? []; return { lay: lay as Lay, zoom: Number(z) || 1 }; };
export const saidIn = (items: string[]) => items.find((i) => i.startsWith(SAID))?.slice(SAID.length).split(' ');
