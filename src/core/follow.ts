/**
 * Keeps the person talking inside a tall picture cut from a wide one. It gets where the faces were every half second and
 * answers where the picture should look. It holds still while someone moves a little, glides when they walk, and jumps
 * when the video itself cuts to another camera, because a slide across a cut looks like a mistake.
 */
export type Seen = { at: number; faces: { /** Middle of the face, from 0 on the left to 1 on the right. */ x: number; /** Width of the face, as a part of the picture. */ w: number }[] };
export type Step = { at: number; x: number; /** Seconds the move takes. 0 is a cut. */ over: number };
const NEAR = 0.045, FAR = 0.3, GLIDE = 0.9;

/** One face per look: the biggest, unless the one we were on is nearly as big. */
function who(seen: Seen[]): { at: number; x: number }[] {
  let last: number | undefined; const out: { at: number; x: number }[] = [];
  for (const s of seen) {
    if (!s.faces.length) continue; const big = Math.max(...s.faces.map((f) => f.w)), here = last;
    const near = here === undefined ? undefined : s.faces.filter((f) => f.w > big * 0.6 && Math.abs(f.x - here) < 0.2).sort((a, b) => Math.abs(a.x - here) - Math.abs(b.x - here))[0];
    const f = near ?? s.faces.find((g) => g.w === big)!; last = f.x; out.push({ at: s.at, x: f.x });
  }
  return out;
}
/** The moves for one clip. Empty when no face was found, so the picture stays in the middle. */
export function follow(seen: Seen[]): Step[] {
  const p = who(seen); if (p.length < Math.max(1, seen.length * 0.2)) return [];
  // The middle of the next few looks, up to the next camera cut.
  const mid = (from: number, n = 5) => { const cut = p.findIndex((q, i) => i > from && Math.abs(q.x - p[i - 1]!.x) > FAR), x = p.slice(from, Math.min(from + n, cut < 0 ? Infinity : cut)).map((q) => q.x).sort((a, b) => a - b); return x[x.length >> 1]!; }, out: Step[] = [{ at: 0, x: mid(0), over: 0 }];
  for (let i = 1; i < p.length; i++) {
    const now = out.at(-1)!.x, a = p[i]!, b = p[i + 1]; if (Math.abs(a.x - now) < NEAR) continue;
    // One odd look is a wrong guess, so a move needs the next look to agree.
    if (!b || Math.abs(b.x - a.x) > NEAR * 1.5 || Math.sign(b.x - now) !== Math.sign(a.x - now)) continue;
    const cut = Math.abs(a.x - p[i - 1]!.x) > FAR, step = { at: cut ? a.at : Math.max(out.at(-1)!.at + out.at(-1)!.over, a.at - 0.25), x: mid(i, 4), over: cut ? 0 : GLIDE }; if (Math.abs(step.x - now) >= NEAR * 0.8) out.push(step);
  }
  return out;
}
/** Where to look at one moment. */
export function lookAt(steps: Step[], t: number, still = 0.5): number {
  let x = steps[0]?.x ?? still;
  for (const s of steps.slice(1)) { if (t < s.at) break; const k = s.over ? Math.min(1, (t - s.at) / s.over) : 1; x += (s.x - x) * (k * k * (3 - 2 * k)); }
  return x;
}
/** The left edge of a `part`-wide window that looks at x, kept inside the picture. */
export const edge = (x: number, part: number) => Math.max(0, Math.min(1 - part, x - part / 2));
