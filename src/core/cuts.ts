import { Brief, Film, type Brand } from './schema.ts';
import { insertOf, layOf } from './inserts.ts';
import type { StyleId } from './styles.ts';
import { OWN, PAUSE, phrases, type Spoken } from './voice.ts';

/**
 * One filmed clip, cut into pieces with a caption on each. The sound of the kept pieces becomes the film's voice track,
 * so a picture can cover a piece while the person keeps talking.
 */
export type Piece = { from: number; to: number; text: string; /** A picture or clip shown over this piece. The voice goes on underneath. */ cover?: string | undefined; /** This piece shows its own picture or clip instead of the main one. */ source?: string | undefined; /** Wider than it is tall, such as a product screen. It is shown whole, in a window. */ wide?: boolean; /** The moment of the clip each word is said, when we heard it. */ said?: number[] };
export type Word = { text: string; from: number; to: number };
/** Written on a scene, it holds the second each word of the caption is said, so the words come up with the voice. */
export const SAID = 'said: ';
/** Marks a shot that does not slowly zoom, so a cut inside one clip does not jump. */
export const HOLD = 'hold';
/** Shows a wide picture whole, on a soft copy of itself. */
export const WHOLE = 'whole';
/** Written on a card of words, it puts the logo above them and centers both, in any lettering. */
export const MARK = 'logo';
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
    if (to - from < MIN) { if (last && from - last.to < 0.05 && to - last.from <= MAX && !last.cover && !p.cover) { last.to = to; last.text = [last.text, p.text].filter(Boolean).join(' ').slice(0, 140); if (last.said && p.said) last.said = [...last.said, ...p.said]; continue; } to = Math.min(Math.floor(total * FPS) / FPS, from + MIN); from = Math.max(0, to - MIN); }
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
/** Listening often starts a word too early, inside the silence before it. This moves the start to where the sound begins. */
export function settle(words: Word[], { samples, rate }: Spoken): Word[] {
  const w = Math.max(1, Math.round(rate * 0.02)), n = Math.floor(samples.length / w), loud = Array.from({ length: n }, (_, i) => { let e = 0; for (let k = i * w; k < (i + 1) * w; k++) e += samples[k]! ** 2; return Math.sqrt(e / w); });
  const gate = ([...loud].sort((a, b) => b - a)[Math.floor(n * 0.05)] ?? 0) * 0.12, on = (t: number) => Math.floor((t * rate) / w), second = (i: number) => (i * w) / rate; if (!gate) return words;
  return words.map((x, k) => {
    let i = on(x.from); const end = Math.min(n, on(Math.min(x.to + 1, words[k + 1]?.to ?? x.to + 1))); while (i < end && loud[i]! < gate) i++;
    // A quiet consonant can open a word, so only a real silence counts.
    const from = second(i); return i >= end || from - x.from < 0.12 ? x : { ...x, from, to: Math.max(x.to, from + 0.12) };
  });
}
const ENDS = /[.!?…]["”']?$/, JOINS = /^(?:and|or|but|nor|because|which|who|that|than)$/i, OPENS = /^(?:first|second|third|next|then|now|so|well|okay|ok|today|yesterday|also|finally|instead|yes|no|look|listen|and|but)$/i;
const ASKS = /^(?:(?:do|does|did|are|is|was|were|can|could|would|will|should|have|has) (?:you|we|they|i|he|she|it|your|the|this|that|anyone|someone)\b|(?:what|why|who|how|where|when|which) (?:is|are|was|were|do|does|did|can|could|would|will|should|if|stops?|makes?|happens?|happened|owns?|wants?|needs?|keeps?)\b|how (?:many|much|long|often) \w+ (?:is|are|do|does|did|can|would|will|have)\b)/i;
/**
 * Listening often writes a whole talk as one sentence with commas. People stop for a moment between sentences, so the
 * full stops are put back where the voice paused. Only the marks and the first capital change, never a word. Sentences
 * that already have a normal length are left alone. `words` have to be settled first, or the pauses are not in them.
 */
export function sentenced(words: Word[]): Word[] {
  const out = words.map((w) => ({ ...w })), text = (i: number) => out[i]!.text.trim(); let a = 0;
  while (a < out.length) {
    let b = a; while (b < out.length - 1 && !ENDS.test(text(b))) b++; const end = b + 1; if (end - a <= 16) { a = end; continue; }
    let from = a; const close = (i: number) => { const said = out.slice(from, i + 1).map((w) => w.text.trim()).join(' '); if (i < b || !ENDS.test(text(i))) out[i]!.text = `${text(i).replace(/[,;:]$/, '')}${ASKS.test(said) ? '?' : '.'}`; out[from]!.text = text(from).replace(/^\p{Ll}/u, (c) => c.toUpperCase()); from = i + 1; };
    for (let i = a; i < b; i++) {
      const gap = out[i + 1]!.from - out[i]!.to, comma = /[,;:]$/.test(text(i)), n = i - from + 1; if (gap < (comma ? 0.2 : 0.45) || JOINS.test(text(i + 1).replace(/\W+$/, ''))) continue;
      // "First, warm up", "Not a hard one, a short one" and the items of a list stay together.
      if ((n === 1 && OPENS.test(text(i).replace(/\W+$/, ''))) || (/^not$/i.test(text(from)) && comma && !out.slice(from, i).some((w) => w.text.trim().endsWith(','))) || n < 2) continue; let next = i + 1; while (next < b && !/[,;:]$/.test(text(next))) next++; if (next - i < 3 && !OPENS.test(text(i + 1).replace(/\W+$/, ''))) continue;
      close(i);
    }
    close(b); a = end;
  }
  return out;
}
/** Short captions from what was said, each with the piece of video it belongs to. Longer silences are left out. `pace` is how many words a caption holds, how long it stays, and how many pieces there may be. */
export function captioned(words: Word[], total: number, pace: { words: number; hold: number; most: number } = { words: 6, hold: 2.4, most: MOST }): Piece[] {
  const said = words.filter((w) => w.text.trim()), long = said.length ? said.at(-1)!.to - said[0]!.from : 0, sentences: Word[][] = [];
  for (const w of said) { const last = sentences.at(-1), end = last?.at(-1); if (!last || !end || w.from - end.to > 0.7 || /[.!?]$/.test(end.text.trim())) sentences.push([w]); else last.push(w); }
  // One sentence is one caption when it is short. A longer one is shared out evenly, after a comma where there is one nearby.
  const share = (most: number, hold: number) => sentences.flatMap((s) => {
    const span = s.at(-1)!.to - s[0]!.from, parts = Math.max(1, Math.min(Math.floor(span / MIN), Math.max(Math.ceil(s.length / most), Math.ceil(span / hold)))), cuts = [0];
    for (let i = 1; i < parts; i++) { const near = Math.round((s.length * i) / parts), at = [near, near - 1, near + 1].find((k) => k > cuts.at(-1)! && k < s.length && /[,;:]$/.test(s[k - 1]!.text.trim())) ?? near; if (at > cuts.at(-1)! && at < s.length) cuts.push(at); }
    return cuts.map((c, i) => s.slice(c, cuts[i + 1]));
  });
  let groups = share(pace.words, pace.hold); for (let k = 1; groups.length > pace.most && k < 12; k++) groups = share(pace.words + k * 2, Math.max(pace.hold, long / (pace.most - 5)) + k * 0.5);
  const out: Piece[] = groups.map((g) => ({ from: Math.max(0, g[0]!.from - 0.08), to: Math.min(total, g.at(-1)!.to + 0.12), text: g.map((w) => w.text.trim()).join(' ').slice(0, 140), said: g.map((w) => w.from) }));
  // Pieces that follow on directly meet in the middle, so no word is said twice.
  for (let i = 1; i < out.length; i++) { const a = out[i - 1]!, b = out[i]!; if (b.from - a.to < 0.45) { const m = Math.max(a.from, (a.to + b.from) / 2); a.to = m; b.from = m; } }
  return tidy(out, total).slice(0, pace.most);
}
/** The sound of the kept pieces, one after another. A very short fade on each cut keeps it from clicking. */
export function joined({ samples, rate }: Spoken, pieces: Piece[]): Spoken {
  const out = new Float32Array(Math.round(lasts(pieces) * rate)), fade = Math.round(rate * 0.008); let at = 0;
  for (const p of pieces) { const a = Math.round(p.from * rate), start = Math.round(at * rate), n = Math.round(size(p) * rate); for (let i = 0; i < n && start + i < out.length; i++) out[start + i] = (samples[a + i] ?? 0) * Math.min(1, i / fade, (n - i) / fade); at += size(p); }
  return { samples: out, rate };
}
const count = (t: string) => t.split(/\s+/).filter(Boolean).length;
/** The timing only holds while the caption still has the words we heard. */
const timed = (p: Piece) => (p.said?.length && p.said.length === count(p.text) && p.said.length <= 22 ? [SAID + p.said.map((t) => Math.max(0, t - p.from).toFixed(2)).join(' ')] : []);
/** The film. `voice` is the stored sound of the pieces, and is empty for a clip without any. */
export function cutFilm(ask: { clip: string; pieces: Piece[]; style: StyleId; /** The color of the key words. Left out, it is the brand's. */ accent?: string; /** A mood for the music, see `filmScore`. */ mood?: string; title: string; voice: string; /** Cards and layouts for each piece, see `dress`. */ items?: string[][]; /** The design of the last card. */ endItems?: string[]; end: { text: string; small: string } | null }, brand: Pick<Brand, 'name'>): Film {
  const scenes = ask.pieces.map((p, i) => {
    const own = p.cover ?? p.source, staged = !!layOf(ask.items?.[i] ?? []);
    return { id: `cut-${i + 1}`, role: p.cover ? 'Picture over the voice' : p.source ? `Picture ${i + 1}` : `Piece ${i + 1}`, headline: p.text, visual: own && p.wide && !staged ? 'demo' : 'footage', assets: [own ?? ask.clip], from: own ? 0 : p.from, seconds: size(p), voice: (p.source && p.text.replaceAll('*', '').trim()) || PAUSE, items: [...(own ? [] : [HOLD]), ...(ask.mood && !i ? [`music: ${ask.mood}`] : []), ...(own && p.wide && insertOf(ask.items?.[i] ?? []) ? [] : timed(p)), ...(ask.items?.[i] ?? []), ...(own && p.wide && staged ? [WHOLE] : [])], tone: 'light' };
  });
  return Film.parse({
    title: (ask.title || `${brand.name}: my video`).slice(0, 120), style: ask.style, ownColors: true, accent: ask.accent ?? '', workflow: 'my-video', narrator: ask.voice && OWN + ask.voice,
    brief: Brief.parse({ structure: 'founder-launch', formats: ['reel'], seconds: Math.max(6, Math.min(180, Math.round(lasts(ask.pieces) + (ask.end ? 3 : 0)))) }),
    scenes: [...scenes, ...(ask.end ? [{ id: 'cut-end', role: 'Ending', headline: ask.end.text, sub: ask.end.small, voice: PAUSE, visual: 'words', items: ask.endItems ?? [], seconds: 3, tone: 'dark' }] : [])],
  });
}

/** How long a line stays up when nobody says it: long enough to read twice, never a blink. */
export const reads = (text: string) => { const n = count(text); return snap(n ? Math.min(6, Math.max(2.4, 1.1 + n / 2.6)) : 2.4); };
/** Someone's own pictures and clips, one after another, each with a line. The words come up as if they were being said. */
export function gallery(shots: { source: string; text: string; wide?: boolean; seconds?: number }[]): Piece[] {
  let at = 0; return shots.slice(0, MOST).map((x) => { const from = at, long = snap(Math.max(MIN, Math.min(MAX, x.seconds ?? reads(x.text)))), n = count(x.text); at += long; return { from, to: at, text: x.text, source: x.source, wide: !!x.wide, ...(n ? { said: Array.from({ length: n }, (_, i) => from + 0.15 + (i * Math.min(0.32, (long * 0.55) / n))) } : {}) }; });
}
