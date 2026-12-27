import { captioned, lasts, MIN, type Piece, type Word } from './cuts.ts';
import type { Spoken } from './voice.ts';

/**
 * Typed words over photos and clips. Nobody has to talk: the words are timed at the pace people read, or to a made voice,
 * and come out as the same pieces a talking video gives. So every caption look and every design works on them.
 */
export type Pic = { /** The stored photo or clip. */ id: string; still: boolean; /** How long a clip is. */ seconds?: number; text: string; /** Wider than it is tall, so it is shown whole. */ wide?: boolean };
/** What fits in one film, with room for its last card. */
export const MANY = 57, LONG = 170, PICS = 20;
const FPS = 24, snap = (t: number) => Math.round(t * FPS) / FPS, count = (t: string) => t.split(/\s+/).filter(Boolean);

/** What is said or read in one go. A new line starts a new one, and so does the end of a sentence. */
export const linesOf = (text: string) => text.split(/\n+/).flatMap((l) => l.match(/[^.!?…]+(?:[.!?…]+(?!\s|$)[^.!?…]*)*[.!?…]*["”']?/g) ?? []).map((l) => l.trim()).filter((l) => /[\p{L}\p{N}]/u.test(l))
  // The voice loses its way in a very long sentence.
  .flatMap((l) => { const w = count(l), n = Math.ceil(w.length / 40); return Array.from({ length: n }, (_, i) => w.slice(Math.round((i * w.length) / n), Math.round(((i + 1) * w.length) / n)).join(' ')); });
/** How long each word takes, next to the others. The end of a phrase takes a breath. */
const weigh = (w: string) => 2 + w.replace(/[^\p{L}\p{N}]/gu, '').length + (/[,;:]$/.test(w) ? 2 : 0);

/** Where the voice starts and stops in its recording. */
function edges({ samples, rate }: Spoken) {
  let top = 0; for (const v of samples) top = Math.max(top, Math.abs(v)); const gate = top * 0.04; let a = 0, b = samples.length - 1; while (a < b && Math.abs(samples[a]!) < gate) a++; while (b > a && Math.abs(samples[b]!) < gate) b--; return { from: a / rate, to: (b + 1) / rate };
}
/** The words of one line, each with the moment it is read or said. */
export function wordsOf(line: string, at: number, spoken?: Spoken | null): Word[] {
  const w = count(line), sizes = w.map(weigh), all = sizes.reduce((a, b) => a + b, 0), { from, to } = spoken ? edges(spoken) : { from: 0.1, to: 0.1 + Math.max(0.9, all * 0.052) }; let k = 0;
  return w.map((text, i) => { const a = at + from + ((to - from) * k) / all; k += sizes[i]!; return { text, from: a, to: at + from + ((to - from) * k) / all }; });
}

/** `said` has one recording for each line of each picture, in the order of `linesOf`. */
export function worded(pics: Pic[], said?: (Spoken | null)[][]): { pieces: Piece[]; sound: Spoken | null } {
  const cut = (most: number) => {
    const pieces: Piece[] = [], put: { at: number; spoken: Spoken }[] = []; let at = 0;
    pics.forEach((p, n) => {
      const start = at, lines = linesOf(p.text), own: Piece[] = [], shown = () => ({ id: p.id, still: p.still });
      if (!lines.length) { at = snap(at + (p.still ? 2.2 : Math.max(MIN, Math.min(4, p.seconds ?? 4)))); own.push({ from: start, to: at, text: '' }); }
      lines.forEach((line, i) => {
        const spoken = said?.[n]?.[i] ?? null, words = wordsOf(line, at, spoken), end = snap(Math.max(at + 1.2, spoken ? at + spoken.samples.length / spoken.rate + 0.12 : words.at(-1)!.to + 0.35));
        if (spoken) put.push({ at, spoken }); const got = captioned(words, end, { words: most, hold: most * 0.42, most: MANY }); let from = at;
        // The picture never goes black between two captions, so each one runs until the next.
        got.forEach((g, k) => { const to = k === got.length - 1 ? end : g.to; if (to - from < MIN - 0.001 && k) { const last = own.at(-1)!; last.to = to; last.text += ` ${g.text}`; last.said = [...last.said!, ...g.said!]; } else own.push({ ...g, from, to }); from = to; }); at = end;
      });
      // A highlight that runs over two captions is closed in the first and opened again in the second.
      let lit = false; for (const o of own) { const was = lit; if ((o.text.split('*').length - 1) % 2) lit = !lit; o.text = `${was ? '*' : ''}${o.text}${lit ? '*' : ''}`; }
      for (const o of own) pieces.push({ ...o, ...(p.wide ? { wide: true } : {}), pic: { ...shown(), at: p.still ? 0 : (o.from - start) % Math.max(0.1, p.seconds ?? 3600), run: [(o.from - start) / (at - start), (o.to - start) / (at - start)] } });
    });
    return { pieces, put };
  };
  let made = cut(6); for (const most of [8, 11, 14, 18]) if (made.pieces.length > MANY) made = cut(most);
  const total = lasts(made.pieces), rate = made.put[0]?.spoken.rate; if (!rate) return { pieces: made.pieces, sound: null };
  const samples = new Float32Array(Math.round(total * rate)); for (const { at, spoken } of made.put) samples.set(spoken.samples.subarray(0, Math.max(0, samples.length - Math.round(at * rate))), Math.round(at * rate)); return { pieces: made.pieces, sound: { samples, rate } };
}
/** What is wrong with the words, or nothing. */
export function tooMuch(pieces: Piece[]): string {
  if (!pieces.length) return 'Add a photo or a clip first.'; const t = lasts(pieces); if (t > LONG) return `That is ${Math.round(t)} seconds. Use fewer words, up to about ${Math.floor(LONG / 60)} and a half minutes.`; return pieces.length > MANY ? 'That is more than one video can hold. Use fewer words or fewer pictures.' : '';
}
