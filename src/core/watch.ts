import type { Rhythm } from './rhythm.ts';

/**
 * Reads the rhythm of a finished video from small gray pictures of it: where it cuts, how long a caption stays, how high
 * the captions sit and how often the picture only comes closer. It returns numbers. No picture, word or sound of the
 * video is kept, so a format can be learned from a video without copying anything in it.
 */
export type Frames = { w: number; h: number; /** Pictures each second. */ fps: number; /** One gray picture after another, one byte for each dot. */ list: Uint8Array[] };
export type Face = { at: number; top: number; bottom: number };
const median = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1]! : 0; };

/** Dots where the brightness jumps sideways, as it does along the strokes of letters. */
function edges({ w, h }: Frames, f: Uint8Array): Uint8Array { const e = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (Math.abs(f[i + 1]! - f[i - 1]!) > 64) e[i] = 1; } return e; }

type Band = { top: number; bottom: number };
/** The rows where strokes appear at once, stay still and go at once. That is lettering; things that are filmed move. */
export function captionsIn(v: Frames, e = v.list.map((f) => edges(v, f))): { band: Band; /** When each caption leaves. */ changes: number[]; /** Share of the time a caption shows. */ shown: number } | null {
  const { w, h, fps } = v, act = new Float64Array(h); if (e.length < 6) return null;
  for (let t = 2; t < e.length - 1; t++) { const a = e[t - 2]!, b = e[t - 1]!, c = e[t]!, d = e[t + 1]!; for (let i = 0; i < w * h; i++) if ((a[i]! & b[i]! && !c[i]! && !d[i]!) || (c[i]! & d[i]! && !a[i]! && !b[i]!)) act[(i / w) | 0]!++; }
  const reach = Math.max(1, Math.round(h * 0.02)), soft = Array.from(act, (_, y) => { let s = 0, n = 0; for (let k = Math.max(0, y - reach); k <= Math.min(h - 1, y + reach); k++, n++) s += act[k]!; return s / n; }), quiet = median(soft), peak = soft.reduce((m, x, i) => (x > soft[m]! ? i : m), 0), high = soft[peak]! - quiet;
  if (high < quiet * 1.2 || high < (e.length / fps) * w * 0.012) return null;
  let top = peak, bottom = peak; const on = (y: number) => soft[y]! - quiet > high * 0.25; while (top > 0 && on(top - 1)) top--; while (bottom < h - 1 && on(bottom + 1)) bottom++;
  const from = top * w, to = (bottom + 1) * w, few = Math.max(6, (to - from) * 0.006), changes: number[] = []; let shown = 0;
  for (let t = 2; t < e.length - 1; t++) {
    let before = 0, lost = 0, now = 0; for (let i = from; i < to; i++) { const was = e[t - 2]![i]! & e[t - 1]![i]!, is = e[t]![i]! | e[t + 1]![i]!; before += was; if (was && !is) lost++; now += e[t]![i]! & e[t + 1]![i]!; }
    // Only a caption that leaves is counted. New words can build up one by one, and that is still the same caption.
    if (now > few) shown++; if (before <= few || lost / before <= 0.4 || (changes.length && t / fps - changes.at(-1)! < 0.3)) continue; changes.push(t / fps);
  }
  return { band: { top: top / h, bottom: (bottom + 1) / h }, changes, shown: shown / Math.max(1, e.length - 3) };
}

/** How different two pictures are when the second is `s` times closer than the first. Only every third dot, and never the captions. */
function apart({ w, h }: Frames, a: Uint8Array, b: Uint8Array, s: number, cy: number, skip: Band | null): number {
  let n = 0, d = 0; for (let y = 1; y < h; y += 3) { if (skip && y / h > skip.top && y / h < skip.bottom) continue; const v = Math.round(cy * h + (y - cy * h) / s); if (v < 0 || v >= h) continue; for (let x = 1; x < w; x += 3) { const u = Math.round(w / 2 + (x - w / 2) / s); if (u < 0 || u >= w) continue; d += Math.abs(b[y * w + x]! - a[v * w + u]!); n++; } } return n ? d / n : 255;
}
export type Cut = { at: number; /** How much closer the same picture came, or 0 when it is another picture. */ closer: number };
export function cutsIn(v: Frames, skip: Band | null = null): Cut[] {
  const d = v.list.map((f, i) => (i ? apart(v, v.list[i - 1]!, f, 1, 0.5, skip) : 0)), out: Cut[] = [];
  for (let t = 1; t < d.length; t++) {
    const near = median(d.slice(Math.max(1, t - 5), t + 6).filter((_, k) => k !== Math.min(5, t - 1))); if (t / v.fps < 0.3 || d[t]! < 5 || d[t]! < near * 2.6 || d[t]! < (d[t - 1] ?? 0) || d[t]! < (d[t + 1] ?? 0)) continue;
    if (out.length && t / v.fps - out.at(-1)!.at < 0.3) continue;
    // The picture after a cut can still be settling, so the one after it may fit better.
    const a = v.list[t - 1]!; let best = 1, low = d[t]!; for (const b of [v.list[t]!, v.list[t + 1] ?? v.list[t]!]) for (const cy of [0.36, 0.5]) for (let s = 0.72; s < 1.4; s += 0.02) { const x = apart(v, a, b, s, cy, skip); if (x < low) { low = x; best = s; } }
    out.push({ at: t / v.fps, closer: low < d[t]! * 0.62 && Math.abs(best - 1) > 0.025 ? Math.max(best, 1 / best) - 1 : 0 });
  }
  return out;
}

/** Everything together. `looks` is how many times a face was looked for, and `faces` where one was found. */
export function rhythmOf(v: Frames, faces: Face[] = [], looks = 0): Rhythm {
  const seconds = v.list.length / v.fps, words = captionsIn(v), cuts = cutsIn(v, words?.band ?? null), zooms = cuts.filter((c) => c.closer), tall = faces.map((f) => f.bottom - f.top), usual = [...tall].sort((a, b) => a - b)[Math.floor(tall.length * 0.7)] ?? 0, seen = looks > 0 && faces.length / looks > 0.15;
  const gaps = words?.changes.slice(1).map((t, i) => t - words.changes[i]!) ?? [], round = (n: number) => Math.round(n * 1000) / 1000;
  return {
    seconds: round(seconds), shot: round(seconds / (cuts.length + 1)), caption: words && gaps.length > 2 && words.shown > 0.3 ? round(median(gaps)) : null, place: words && words.shown > 0.3 ? round((words.band.top + words.band.bottom) / 2) : null,
    full: seen ? round(tall.filter((x) => x >= usual * 0.68).length / looks) : null, away: seen ? round(1 - faces.length / looks) : null, closer: round(cuts.length ? zooms.length / cuts.length : 0), push: round(median(zooms.map((z) => z.closer))),
  };
}
