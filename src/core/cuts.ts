import { Brief, Film, type Brand } from './schema.ts';
import type { StyleId } from './styles.ts';
import { OWN, PAUSE, phrases, type Spoken } from './voice.ts';

/**
 * One filmed clip, cut into pieces with a caption on each. The sound of the kept pieces becomes the film's voice track,
 * so a picture can cover a piece while the person keeps talking.
 */
export type Piece = { from: number; to: number; text: string; /** A picture or clip shown over this piece. The voice goes on underneath. */ cover?: string | undefined; /** Wider than it is tall, such as a product screen. It is shown whole, in a window. */ wide?: boolean };
export type Word = { text: string; from: number; to: number };
/** Marks a shot that does not slowly zoom, so a cut inside one clip does not jump. */
export const HOLD = 'hold';
export const MIN = 1, MAX = 20, MOST = 23;
const FPS = 24, snap = (t: number) => Math.round(t * FPS) / FPS, size = (p: Piece) => p.to - p.from;
export const lasts = (pieces: Piece[]) => pieces.reduce((n, p) => n + size(p), 0);

/** Every piece starts and ends on a frame, is long enough to see and short enough for one scene. */
export function tidy(pieces: Piece[], total: number): Piece[] {
  const out: Piece[] = [];
  for (const p of pieces) {
    let from = snap(Math.max(0, p.from, 0)), to = snap(Math.min(total, p.to)); if (to - from < 0.1) continue;
    const last = out.at(-1);
    // A sliver joins the piece before it when they touch. Otherwise it grows until it can be seen.
    if (to - from < MIN) { if (last && from - last.to < 0.05 && to - last.from <= MAX && !last.cover && !p.cover) { last.to = to; last.text = [last.text, p.text].filter(Boolean).join(' ').slice(0, 140); continue; } to = Math.min(Math.floor(total * FPS) / FPS, from + MIN); from = Math.max(0, to - MIN); }
    for (let a = from; a < to - 0.01; a += MAX) out.push({ ...p, from: a, to: Math.min(to, a + MAX), text: a === from ? p.text : '' });
  }
  return out;
}
export const even = (total: number, seconds: number) => { const n = Math.max(1, Math.min(MOST, Math.round(total / seconds))); return tidy(Array.from({ length: n }, (_, i) => ({ from: (total * i) / n, to: (total * (i + 1)) / n, text: '' })), total); };
/** Cuts a piece in two at a moment of the clip. Null when either side would be too short. */
export function cutAt(pieces: Piece[], at: number): Piece[] | null {
  const t = snap(at), i = pieces.findIndex((p) => t - p.from >= MIN && p.to - t >= MIN); if (i < 0 || pieces.length >= MOST) return null;
  const p = pieces[i]!; return [...pieces.slice(0, i), { ...p, to: t }, { ...p, from: t, text: '' }, ...pieces.slice(i + 1)];
}
/** Keeps the parts where someone talks. */
export function withoutPauses(sound: Spoken, total: number): Piece[] {
  const out: Piece[] = [];
  for (const x of phrases(sound)) { const from = Math.max(0, x.at - 0.05), to = Math.min(total, x.at + x.spoken.samples.length / x.spoken.rate + 0.05), last = out.at(-1); if (last && (from - last.to < 0.15 || last.to - last.from < MIN)) last.to = to; else out.push({ from, to, text: '' }); }
  while (out.length > MOST) { let k = 0; for (let i = 1; i < out.length - 1; i++) if (out[i + 1]!.from - out[i]!.to < out[k + 1]!.from - out[k]!.to) k = i; out[k]!.to = out[k + 1]!.to; out.splice(k + 1, 1); }
  return tidy(out, total).slice(0, MOST);
}
/** Short captions from what was said, each with the piece of video it belongs to. Longer silences are left out. */
export function captioned(words: Word[], total: number): Piece[] {
  const said = words.filter((w) => w.text.trim()), long = said.length ? said.at(-1)!.to - said[0]!.from : 0, most = Math.max(5, Math.ceil(said.length / 18)), hold = Math.max(1.4, long / 18), out: Piece[] = []; let now: Word[] = [];
  const close = () => { if (now.length) out.push({ from: Math.max(0, now[0]!.from - 0.08), to: Math.min(total, now.at(-1)!.to + 0.12), text: now.map((w) => w.text.trim()).join(' ').slice(0, 140) }); now = []; };
  for (const w of said) {
    const gap = now.length ? w.from - now.at(-1)!.to : 0, span = now.length ? now.at(-1)!.to - now[0]!.from : 0;
    if (now.length && (gap > 0.7 || (span >= MIN && (now.length >= most || span >= hold * 1.6 || /[.!?]$/.test(now.at(-1)!.text.trim()))))) close(); now.push(w);
  }
  close();
  // Pieces that follow on directly meet in the middle, so no word is said twice.
  for (let i = 1; i < out.length; i++) { const a = out[i - 1]!, b = out[i]!; if (b.from - a.to < 0.45) { const m = Math.max(a.from, (a.to + b.from) / 2); a.to = m; b.from = m; } }
  return tidy(out, total).slice(0, MOST);
}
/** The sound of the kept pieces, one after another. A very short fade on each cut keeps it from clicking. */
export function joined({ samples, rate }: Spoken, pieces: Piece[]): Spoken {
  const out = new Float32Array(Math.round(lasts(pieces) * rate)), fade = Math.round(rate * 0.008); let at = 0;
  for (const p of pieces) { const a = Math.round(p.from * rate), start = Math.round(at * rate), n = Math.round(size(p) * rate); for (let i = 0; i < n && start + i < out.length; i++) out[start + i] = (samples[a + i] ?? 0) * Math.min(1, i / fade, (n - i) / fade); at += size(p); }
  return { samples: out, rate };
}
/** The film. `voice` is the stored sound of the pieces, and is empty for a clip without any. */
export function cutFilm(ask: { clip: string; pieces: Piece[]; style: StyleId; title: string; voice: string; end: { text: string; small: string } | null }, brand: Pick<Brand, 'name'>): Film {
  const scenes = ask.pieces.map((p, i) => ({ id: `cut-${i + 1}`, role: p.cover ? 'Picture over the voice' : `Piece ${i + 1}`, headline: p.text, visual: p.cover && p.wide ? 'demo' : 'footage', assets: [p.cover ?? ask.clip], from: p.cover ? 0 : p.from, seconds: size(p), voice: PAUSE, items: p.cover ? [] : [HOLD], tone: 'light' }));
  return Film.parse({
    title: (ask.title || `${brand.name}: my video`).slice(0, 120), style: ask.style, ownColors: true, workflow: 'my-video', narrator: ask.voice && OWN + ask.voice,
    brief: Brief.parse({ structure: 'founder-launch', formats: ['reel'], seconds: Math.max(6, Math.min(180, Math.round(lasts(ask.pieces) + (ask.end ? 3 : 0)))) }),
    scenes: [...scenes, ...(ask.end ? [{ id: 'cut-end', role: 'Ending', headline: ask.end.text, sub: ask.end.small, voice: PAUSE, visual: 'words', seconds: 3, tone: 'dark' }] : [])],
  });
}
