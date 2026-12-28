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
] as const;
export type TrickId = (typeof TRICKS)[number]['id'];
export const trickNamed = (id: string) => TRICKS.find((t) => t.id === id);
export const trickItem = (id: TrickId) => `${TRICK}${id}`;
export const trickOf = (items: string[]): TrickId | null => trickNamed(items.find((x) => x.startsWith(TRICK))?.slice(TRICK.length) ?? '')?.id ?? null;
/** Puts a trick on a shot. It takes the place of a layout, because both decide where the picture goes. */
export const withTrick = (items: string[], id: TrickId | null) => [...items.filter((x) => !x.startsWith(TRICK) && !(id && (x.startsWith('lay: ') || x.startsWith('gfx: ')))), ...(id ? [trickItem(id)] : [])];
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
/** A video wall shows every other picture of the film before it, each one once. */
function walled<S extends Listed>(scenes: S[]): S[] {
  return scenes.map((s, i) => {
    if (trickOf(s.items) !== 'wall') return s; const seen = new Map<string, S>(); for (const x of scenes.slice(0, i).reverse()) if (x.assets?.[0] && x.assets[0] !== s.assets?.[0] && !seen.has(x.assets[0])) seen.set(x.assets[0], x);
    return { ...s, items: [...s.items.filter((x) => !x.startsWith(INNER)), ...[...seen.values()].slice(0, WALL_MOST).map((x) => `${INNER}${faceOf(x.items) ?? 0.38}|${x.assets![0]}`)] };
  });
}
/** Counted cards that follow each other share one count. */
function counted<S extends Listed>(scenes: S[]): S[] {
  const on = (i: number) => !!scenes[i] && trickOf(scenes[i]!.items) === 'count'; let n = 0; return scenes.map((s, i) => {
    if (!on(i)) { n = 0; return s; } n++; let of = n; while (on(i + of - n + 1)) of++;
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
  const has = (id: TrickId) => all.some((s) => trickOf(s.items) === id); let scenes = has('pull') ? nested(all) : all; if (has('count')) scenes = counted(scenes); if (has('wall')) scenes = walled(scenes);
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
