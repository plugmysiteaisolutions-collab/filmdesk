/**
 * Scenes with real depth: a camera, pictures that fly past, words that stand between them. One line on a scene says which,
 * `depth: ring | words | words`, and everything else is the scene's own headline and pictures. Drawn in `render/depth.ts`.
 */
export const DEPTHS = ['pile', 'search', 'card', 'ring', 'say', 'mark'] as const;
export type DepthKind = (typeof DEPTHS)[number];
const DEPTH = 'depth: ';
/** 160 letters is the most one line on a scene can hold, so words that do not fit whole are left out. */
export function depthItem(kind: DepthKind, ...parts: string[]) { let out = `${DEPTH}${kind}`; for (const p of parts) { const next = `${out} | ${p.replace(/\|/g, '/').replace(/\s+/g, ' ').trim()}`; if (next.length > 160) break; out = next; } return out; }
export function depthOf(items: string[]): { kind: DepthKind; parts: string[] } | null {
  const [kind, ...parts] = items.find((i) => i.startsWith(DEPTH))?.slice(DEPTH.length).split('|').map((x) => x.trim()) ?? []; return (DEPTHS as readonly string[]).includes(kind ?? '') ? { kind: kind as DepthKind, parts } : null;
}
/** The parts of a scene that move too fast for one sharp picture. */
export const rushes = (t: number, total: number) => t < 0.75 || t > total - 0.55;
/** When the pictures of the first scene land, on the beat. */
export const landings = (n: number, total: number) => { const room = Math.max(0.5, total - 1.25); return Array.from({ length: n }, (_, i) => 0.5 + Math.round(((room - 0.5) * i) / Math.max(1, n - 1) / 0.25) * 0.25); };
/** When each word of a ring comes up. */
export const turns = (n: number, total: number) => { const each = Math.max(0.5, Math.floor(((total - 0.75) / Math.max(1, n)) * 4) / 4); return Array.from({ length: n }, (_, i) => i * each); };
