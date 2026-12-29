import { faceOf, insertOf, layOf } from './inserts.ts';

/**
 * Ways to film or edit one shot, for any clip or photo. A trick is one line on the scene, `trick: fisheye`, so it is saved
 * and copied like any other words. `src/render/tricks.ts` draws them.
 */
const TRICK = 'trick: ', ROW = 'row: ', ROWS = 'rows: ', INNER = 'inner: ', NTH = 'nth: ';
export const TRICKS = [
  { id: 'fisheye', name: 'Fish eye', use: 'A round, bulging picture on black, like a skate video.', place: 0.76 },
  { id: 'circle', name: 'Glowing circle', use: 'The picture sits in a glowing circle on black.', place: 0.7 },
  { id: 'mirror', name: 'Upside-down twin', use: 'Black and white, with an upside-down copy above and your words between.', place: 0.5 },
  { id: 'swing', name: 'Side to side', use: 'The view swings from one side to the other. Good with two people.' },
  { id: 'flash', name: 'Flash', use: 'The light keeps changing between normal, deep blue and bright.' },
  { id: 'glitch', name: 'Glitch', use: 'The picture breaks up for a moment and jumps closer.' },
  { id: 'echo', name: 'Inside itself', use: 'The picture inside the picture, smaller and smaller, moving towards you.' },
  { id: 'pull', name: 'Photo in photo', use: 'The camera pulls back and each photo turns into a small print in the next one.', place: 0.83 },
  { id: 'screens', name: 'On three screens', use: 'A camera, a phone and a game console on a table, all playing it.', place: 0.84 },
  { id: 'posts', name: 'Across two posts', use: 'One picture that runs from one social post into the next.' },
  { id: 'wide', name: 'Framed', use: 'A wide picture in a thin frame on black, with the words under it.', place: 0.66 },
  { id: 'list', name: 'Counted list', use: 'A numbered list beside a small upright picture. Each shot adds the next name.' },
  { id: 'sketch', name: 'Half drawing', use: 'A slanted line splits the picture. One side is finished, the other is its drawing.', place: 0.74 },
  { id: 'grow', name: 'Builds itself', use: 'It starts as a drawing. Then the real picture lands on it, piece by piece.', place: 0.78 },
  { id: 'count', name: 'Counted cards', use: 'One full picture for each thing, with its number in the corner, like 3/8.', place: 0.74 },
  { id: 'wall', name: 'Video wall', use: 'The camera pulls back from this shot to a curved wall of all the pictures before it.', place: 0.52 },
  { id: 'app', name: 'Editing screen', use: 'Your picture plays in an editing program while its timeline fills up.', place: 0.83 },
  { id: 'nine', name: 'Nine windows', use: 'Nine small windows change on the beat, then join into this one picture.', place: 0.5 },
  { id: 'strips', name: 'Four strips', use: 'Upright strips slide in one by one, each with another picture of your film.', place: 0.5 },
  { id: 'wedges', name: 'Slanted panels', use: 'Slanted panels cut in from both sides, then one full picture.', place: 0.74 },
  { id: 'washes', name: 'Color washes', use: 'The shot turns pink, orange and brown on the beat, then its own colors come back.' },
  { id: 'dive', name: 'Into the photo', use: 'The next picture lies in this one as a small print, and the camera flies into it.', place: 0.83 },
  { id: 'year', name: 'Counting number', use: 'Your pictures pop up around a big number, and its last digit rolls to the next. Write the new number, like 2027.' },
  { id: 'signal', name: 'Losing signal', use: 'Phone signal bars that go down with each shot, until there are none.', place: 0.62 },
  { id: 'cutout', name: 'Paper cut-out', use: 'Two flat colors, like cut paper, that open into the real shot.', place: 0.74 },
  { id: 'trail', name: 'Line of light', use: 'A glowing line is drawn across the picture.', place: 0.76 },
  { id: 'block', name: 'Word block', use: 'Your words fill the picture as one block, in mixed sizes. Words between stars are the biggest and colored.' },
  { id: 'split', name: 'Split title', use: 'A wide picture on black, with half of your words on the left and half on the right.' },
  { id: 'news', name: 'News bar', use: 'A headline bar slides in under a picture that jumps closer. The small text is its label.' },
  { id: 'tunnel', name: 'Photo tunnel', use: 'Your pictures fly past the camera from the middle, until this one fills the frame.' },
  { id: 'plain', name: 'Plain cards first', use: 'A few plain cards say your words one by one, then the picture opens. Put a comma where a new card starts.' },
  { id: 'album', name: 'All on one page', use: 'Each picture of your film fills the screen, then shrinks into its place on one white page.' },
  { id: 'crossed', name: 'Crossed out', use: 'A red pen goes through your words. Put the ones that stay between stars. The small text is the title.' },
  { id: 'versus', name: 'Plan and reality', use: 'The picture before this one on top, this one below. Write both names with a comma between them.' },
  { id: 'texts', name: 'Text messages', use: 'A chat over your picture. Each sentence is one message, and the two people take turns.' },
  { id: 'reveal', name: 'Too close, then all of it', use: 'It starts far too close and jumps back to the whole picture. The first sentence is said up close.' },
  { id: 'scrap', name: 'Scrapbook', use: 'Pages with your pictures taped in turn over one by one, and stop at this one.' },
  { id: 'mic', name: 'Talk show clip', use: 'Your clip in a frame with moving sound bars and the words a few at a time. The small text is the title.' },
  { id: 'then', name: 'Then and now', use: 'The picture before this one melts into it. Write two years, or two words, with a comma between them.' },
  { id: 'calendar', name: 'Year on a calendar', use: 'A calendar page falls off with each shot. Begin the words with the month or the day, like Jan.' },
  { id: 'finger', name: 'Finger on the circle', use: 'A black screen asks people to hold the circle. Then it opens into your picture. The small text comes last.' },
  { id: 'cube', name: 'Word cube', use: 'Your words on the sides of a rolling cube, with your pictures behind them. Put a comma where a new side starts.' },
  { id: 'floating', name: 'Words in the air', use: 'Each word hangs in the air, near or far. At the end only the last one stays.' },
  { id: 'burst', name: 'Burst', use: 'The picture bursts into tiles of your other shots, then comes back together.', place: 0.78 },
  { id: 'letters', name: 'Letter by letter', use: 'A name of up to ten letters, one on each strip of a picture. The word between stars is the name.' },
  { id: 'typed', name: 'Typed on black', use: 'Lines are typed on black, one under the other, then the picture opens. Put a comma where a new line starts.' },
  { id: 'kaleido', name: 'Kaleidoscope', use: 'Turning mirrors that open into the real picture.', place: 0.76 },
] as const;
/** The formats people share most right now, newest first. Checked on 28 December 2026. */
export const NEW = ['album', 'versus', 'crossed', 'texts', 'scrap', 'then', 'reveal', 'mic'] as const;
export type TrickId = (typeof TRICKS)[number]['id'];
export const trickNamed = (id: string) => TRICKS.find((t) => t.id === id);
export const trickItem = (id: TrickId) => `${TRICK}${id}`;
export const trickOf = (items: string[]): TrickId | null => trickNamed(items.find((x) => x.startsWith(TRICK))?.slice(TRICK.length) ?? '')?.id ?? null;
/** Puts a trick on a shot. It takes the place of a layout, because both decide where the picture goes. */
export const withTrick = (items: string[], id: TrickId | null) => [...items.filter((x) => !x.startsWith(TRICK) && !(id && (x.startsWith('lay: ') || x.startsWith('gfx: ')))), ...(id ? [trickItem(id)] : [])];
/** These lie still, also when they come from a clip, so that each picture fits the print it turns into. */
export const lies = (t: TrickId | null): t is 'pull' | 'dive' => t === 'pull' || t === 'dive';
/** These show other pictures of the film beside their own. */
export const crowd = (t: TrickId | null) => t === 'wall' || t === 'nine' || t === 'strips' || t === 'wedges' || t === 'year' || t === 'tunnel' || t === 'album' || t === 'scrap' || t === 'versus' || t === 'then' || t === 'cube' || t === 'burst' || t === 'letters';
export const isTrick = (x: string) => x.startsWith(TRICK);
/** The trick a scene really shows. A layout with its own picture window, or a moment laid over the clip, wins. */
export const trickOn = (s: { visual: string; items: string[] }): TrickId | null => (s.visual === 'footage' && !layOf(s.items) && !insertOf(s.items) ? trickOf(s.items) : null);
/** Those that leave room around a smaller picture. The others are drawn over the whole of it. */
export const roomy = (t: TrickId | null): t is 'circle' | 'wide' | 'list' => t === 'circle' || t === 'wide' || t === 'list';
export const drawn = (t: TrickId | null) => !!t && !roomy(t);

/** As many names as fit under each other and on one scene. */
export const LIST_MOST = 12;
type Listed = { headline: string; sub?: string; items: string[]; assets?: string[] };
/** Shots that pull back through each other know the pictures before them, and how many there were. */
function nested<S extends Listed>(scenes: S[]): S[] {
  let seen: S[] = []; return scenes.map((s, i) => {
    if (trickOf(s.items) !== 'pull' || !s.assets?.[0]) { seen = []; return s; }
    // Two captions on one photo are one stop, so the camera waits there.
    const same = seen.at(-1)?.assets![0] === s.assets[0] && i > 0; if (!same) seen = [...seen, s]; const before = seen.slice(-3, -1).reverse();
    return { ...s, items: [...s.items.filter((x) => !x.startsWith(INNER)), `${INNER}${seen.length - 1}${same ? ' still' : ''}`, ...before.map((x) => `${INNER}${faceOf(x.items) ?? 0.38}|${x.assets![0]}`)] };
  });
}
/** As many pictures as a video wall shows besides its own. More would not fit on one scene. */
export const WALL_MOST = 8;
/** Other pictures of the film, each one once: those before this shot, nearest first, and then those after it. A wall only looks back. */
function crowded<S extends Listed>(scenes: S[]): S[] {
  return scenes.map((s, i) => {
    const id = trickOf(s.items); if (!crowd(id)) return s; const seen = new Map<string, S>(), back = scenes.slice(0, i).reverse(); for (const x of id === 'wall' ? back : [...back, ...scenes.slice(i + 1)]) if (x.assets?.[0] && x.assets[0] !== s.assets?.[0] && !seen.has(x.assets[0])) seen.set(x.assets[0], x);
    return { ...s, items: [...s.items.filter((x) => !x.startsWith(INNER)), ...[...seen.values()].slice(0, WALL_MOST).map((x) => `${INNER}${faceOf(x.items) ?? 0.38}|${x.assets![0]}`)] };
  });
}
/** Shots that fly into the next picture know the two that follow, and how many there were. */
function diving<S extends Listed>(scenes: S[]): S[] {
  let n = -1; const on = (i: number) => trickOf(scenes[i]?.items ?? []) === 'dive'; return scenes.map((s, i) => {
    if (!on(i) || !s.assets?.[0]) { n = -1; return s; } n++; const next: S[] = []; for (let k = i; next.length < 2 && on(k) && scenes[k + 1]?.assets?.[0]; k++) next.push(scenes[k + 1]!); const same = next[0]?.assets![0] === s.assets[0];
    return { ...s, items: [...s.items.filter((x) => !x.startsWith(INNER)), `${INNER}${n}${same ? ' still' : ''}`, ...(same ? [] : next).map((x) => `${INNER}${faceOf(x.items) ?? 0.38}|${x.assets![0]}`)] };
  });
}
/** Counted cards that follow each other share one count, and so do shots that lose signal. */
function counted<S extends Listed>(scenes: S[]): S[] {
  const id = (i: number) => trickOf(scenes[i]?.items ?? []), on = (i: number) => id(i) === 'count' || id(i) === 'signal'; let n = 0; return scenes.map((s, i) => {
    if (!on(i)) { n = 0; return s; } if (i && id(i - 1) !== id(i)) n = 0; n++; let of = n; while (id(i + of - n + 1) === id(i)) of++;
    return { ...s, items: [...s.items.filter((x) => !x.startsWith(NTH)), `${NTH}${n}/${of}`] };
  });
}
export function nthOf(items: string[]): { n: number; of: number } { const m = /^nth: (\d+)\/(\d+)$/.exec(items.find((x) => x.startsWith(NTH)) ?? ''); return m ? { n: Number(m[1]), of: Number(m[2]) } : { n: 1, of: 1 }; }
/** The pictures before this one, nearest first, and the number of this one. */
export function innerOf(items: string[]): { n: number; /** The camera is already here. */ still: boolean; before: { id: string; face: number }[] } {
  const all = items.filter((x) => x.startsWith(INNER)).map((x) => x.slice(INNER.length)); const at = all.find((x) => !x.includes('|')) ?? '0'; return { n: parseInt(at, 10) || 0, still: at.endsWith('still'), before: all.filter((x) => x.includes('|')).map((x) => ({ face: Number(x.split('|')[0]), id: x.slice(x.indexOf('|') + 1) })) };
}
/** Shots of a counted list that follow each other share one list. Their headlines are its names, and the small text of the first one is its title. */
export function relist<S extends Listed>(all: S[]): S[] {
  const has = (id: TrickId) => all.some((s) => trickOf(s.items) === id); let scenes = has('pull') ? nested(all) : all; if (has('dive')) scenes = diving(scenes); if (has('count') || has('signal')) scenes = counted(scenes); if (scenes.some((s) => crowd(trickOf(s.items)))) scenes = crowded(scenes);
  if (!scenes.some((s) => trickOf(s.items) === 'list')) return scenes;
  let from = 0; return scenes.map((s, i) => {
    if (trickOf(s.items) !== 'list') return s; if (!i || trickOf(scenes[i - 1]!.items) !== 'list' || i - from >= LIST_MOST) from = i;
    let to = i; while (to + 1 < scenes.length && to + 1 - from < LIST_MOST && trickOf(scenes[to + 1]!.items) === 'list') to++;
    return { ...s, items: [...s.items.filter((x) => !x.startsWith(ROW) && !x.startsWith(ROWS)), `${ROWS}${to - from + 1} ${scenes[from]!.sub ?? ''}`.trim().slice(0, 160), ...scenes.slice(from, i + 1).map((x) => `${ROW}${x.headline.replaceAll('*', '')}`.slice(0, 160))] };
  });
}
export function rowsOf(s: Listed): { title: string; total: number; names: string[] } {
  const m = /^rows: (\d+) ?(.*)$/.exec(s.items.find((x) => x.startsWith(ROWS)) ?? ''), names = s.items.filter((x) => x.startsWith(ROW)).map((x) => x.slice(ROW.length));
  return m ? { total: Number(m[1]), title: m[2]!, names } : { total: 1, title: s.sub ?? '', names: [s.headline.replaceAll('*', '')] };
}
/** The number that counts up, what it counts from and the words after it. The caption leaves these words to the picture. */
export function yearOf(s: Pick<Listed, 'headline' | 'sub'>): { from: string; to: string; under: string } | null {
  const m = /^\s*(\d{1,6})\s*(.{0,60})$/.exec(s.headline.replaceAll('*', '')); if (!m || Number(m[1]) < 1) return null; return { from: String(Number(m[1]) - 1).padStart(m[1]!.length, ' '), to: m[1]!, under: (m[2] || s.sub || '').trim() };
}
export type Said = { words: { text: string; big: boolean }[]; small: string; accent: string };
/** Effects that set the words themselves, as part of the picture. */
export const writes = (t: TrickId | null) => t === 'block' || t === 'split' || t === 'news' || t === 'plain' || t === 'calendar' || t === 'finger' || t === 'cube' || t === 'floating' || t === 'letters' || t === 'typed' || NEW.includes(t as (typeof NEW)[number]);
/** The words one by one. Those between stars are the big ones. */
export function saidOf(s: Pick<Listed, 'headline' | 'sub'>, accent: string): Said | null {
  let big = false; const words = s.headline.split(/(\*)/).flatMap((x) => { if (x === '*') { big = !big; return []; } return x.split(/\s+/).filter(Boolean).map((text) => ({ text, big })); }); return words.length ? { words: words.slice(0, 24), small: (s.sub ?? '').replaceAll('*', '').trim(), accent } : null;
}
/** The words shared out over plain cards. A comma or a full stop starts a new card, and without any there are two or three words on each. */
export function cardsOf(words: Said['words'], most = 5): string[] {
  const out: string[][] = [[]], marked = words.slice(0, -1).some((x) => /[,.;:!?]$/.test(x.text)), size = Math.max(2, Math.ceil(words.length / most));
  for (const [i, x] of words.entries()) { out.at(-1)!.push(x.text); if (i < words.length - 1 && (marked ? /[,.;:!?]$/.test(x.text) && out.length < most : out.at(-1)!.length >= size)) out.push([]); }
  return out.map((x) => x.join(' ').replace(/[,;]$/, ''));
}
/** The words shared out over messages, labels or years: one for each sentence, or for each comma when there is only one sentence. */
export function turnsOf(words: Said['words'], most = 5): string[] {
  const cut = (end: RegExp) => { const out: string[][] = [[]]; words.forEach((x, i) => { out.at(-1)!.push(x.text); if (end.test(x.text) && i < words.length - 1 && out.length < most) out.push([]); }); return out.map((x) => x.join(' ').replace(/[,;.]$/, '')).filter(Boolean); };
  const said = cut(/[.!?]$/); return said.length > 1 ? said : cut(/[,;]$/);
}
