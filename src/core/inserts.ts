import { readCard } from './graphics.ts';

/**
 * Designed cards that share the screen with a picture, a clip or a person talking: a number, a list, a question, a
 * quote. They are written on a scene as items, so a film stays plain data. Where a card says nothing itself, it shows
 * the scene's own headline, and changing the headline changes the card.
 */
export const SKINS = ['brand', 'canvas', 'dots', 'blueprint', 'peach', 'block', 'glass', 'retro', 'torn', 'cobalt', 'neon', 'cream', 'pink'] as const;
export type SkinId = (typeof SKINS)[number];
/** `full` picture only, `inset` picture in a rounded frame, `split` card above and picture below, `card` the same with a frame, `corner` small picture, `over` card on top of the picture, `away` card only. */
export const LAYS = ['full', 'inset', 'split', 'card', 'corner', 'over', 'away'] as const;
export type Lay = (typeof LAYS)[number];
export const KINDS = ['hook', 'stat', 'list', 'ask', 'versus', 'word', 'shot', 'quote', 'offer', 'end'] as const;
export type Kind = (typeof KINDS)[number];
/** For a list, each part is its words, or `seconds~words` when it should wait for the voice. */
export type Insert = { kind: Kind; parts: string[]; /** Over a list, when it is not the headline. */ title?: string };
const LAY = 'lay: ', GFX = 'gfx: ', SINCE = 'since: ', FACE = 'face: ';
const plain = (t: string) => t.replace(/[|~]/g, ' ').replace(/\s+/g, ' ').trim();

export const layItem = (lay: Lay, skin: SkinId, zoom = 1) => `${LAY}${lay} ${skin}${zoom > 1 ? ` ${zoom}` : ''}`;
export const insertItem = (kind: Kind, ...parts: string[]) => { let out = `${GFX}${kind}`; for (const p of parts) { const next = `${out}|${kind === 'list' ? p.replace(/\|/g, ' ').trim() : plain(p)}`; if (next.length > 160) break; out = next; } return out; };
/** A sentence can run across several cuts. The card then keeps its place instead of starting again. */
export const sinceItem = (seconds: number) => `${SINCE}${seconds.toFixed(2)}`;
const NEAR = 'near: ', PLACE = 'place: ', amount = (items: string[], key: string) => { const i = items.find((x) => x.startsWith(key)), n = i ? Number(i.slice(key.length)) : NaN; return Number.isFinite(n) ? n : null; };
/** How far the picture comes closer on a key word, against the usual 1. */
export const nearItem = (n: number) => `${NEAR}${n.toFixed(2)}`;
export const nearOf = (items: string[]) => Math.max(0, Math.min(2, amount(items, NEAR) ?? 1));
/** The middle of the captions on a bare clip, from 0 at the top to 1. Null is the usual place. */
export const placeItem = (n: number) => `${PLACE}${n.toFixed(3)}`;
export const placeOf = (items: string[]) => { const p = amount(items, PLACE); return p === null ? null : Math.max(0.3, Math.min(0.74, p)); };
const has = <T extends string>(list: readonly T[], x: string | undefined): x is T => list.includes(x as T);

export function layOf(items: string[]): { lay: Lay; skin: SkinId; zoom: number } | null {
  const l = items.find((i) => i.startsWith(LAY)); if (!l) return null;
  const [lay, skin, z] = l.slice(LAY.length).split(' '); return { lay: has(LAYS, lay) ? lay : 'full', skin: has(SKINS, skin) ? skin : 'brand', zoom: Math.max(1, Math.min(2, Number(z) || 1)) };
}
export function insertOf(items: string[]): Insert | null { const [kind, ...parts] = items.find((i) => i.startsWith(GFX))?.slice(GFX.length).split('|') ?? []; return has(KINDS, kind) ? { kind, parts } : null; }
/** The card on a scene. A graphic made for bare footage turns into the card of the design it is put in, so its words can be edited the same way. */
export function cardOn(scene: { items: string[]; headline: string }): Insert | null {
  const own = insertOf(scene.items), g = own || !layOf(scene.items) ? null : readCard(scene.items), [a = '', b = '', c = ''] = g?.words ?? [], rest = (g?.words ?? []).slice(1).filter(Boolean); if (!g) return own;
  const line = (text: string): Insert | null => { const t = scene.headline || text; return t ? { kind: 'word', parts: [t] } : null; };
  switch (g.kind) {
    case 'points': return rest.length ? { kind: 'list', parts: rest, title: a } : line(a);
    case 'spec': return rest.length ? { kind: 'list', parts: rest.map((x) => x.replace(/\s*=\s*/, ': ')), title: a } : line(a);
    case 'chat': return { kind: 'list', parts: [a, b, c].filter(Boolean), title: scene.headline };
    case 'prompt': return { kind: 'list', parts: [a, b].filter(Boolean), title: scene.headline };
    case 'count': return a ? { kind: 'stat', parts: [a, b] } : line(b);
    case 'slot': return b ? { kind: 'stat', parts: [b, [a, c].filter(Boolean).join('. ')] } : line(a);
    case 'tag': return a ? { kind: 'offer', parts: [a, b] } : line(b);
    case 'pin': return { kind: 'offer', parts: [a || scene.headline.replaceAll('*', ''), b] };
    case 'wave': return { kind: 'offer', parts: [b || scene.headline.replaceAll('*', ''), a] };
    case 'photos': return { kind: 'shot', parts: [] };
    case 'window': return line(a);
  }
}
/** The middle of the face, from 0 at the top of the picture to 1. A cropped picture then keeps the face instead of its own middle. */
export const faceItem = (y: number) => `${FACE}${y.toFixed(2)}`;
export const faceOf = (items: string[]) => { const y = Number(items.find((i) => i.startsWith(FACE))?.slice(FACE.length)); return y > 0 && y < 1 ? y : null; };
export const sinceOf = (items: string[]) => Number(items.find((i) => i.startsWith(SINCE))?.slice(SINCE.length)) || 0;
