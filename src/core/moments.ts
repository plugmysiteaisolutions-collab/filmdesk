import type { Word } from './cuts.ts';

/**
 * Finds the parts of a long talk that work as short videos on their own. Everything is decided from the words and their
 * timing, so it runs anywhere and costs nothing. An AI model can pick instead: it only returns sentence numbers, so a
 * clip always starts and ends on something that was really said.
 */
export type Sentence = { from: number; to: number; text: string };
export type Moment = { /** First and last sentence, counted from 0. */ first: number; last: number; title: string; /** Why this part was picked, in plain words. */ why: string[] };
export const LENGTHS = [{ id: 'short', name: 'Up to 30 seconds', least: 12, most: 30 }, { id: 'medium', name: '30 to 60 seconds', least: 28, most: 60 }, { id: 'long', name: '60 to 90 seconds', least: 55, most: 90 }] as const;
export type LengthId = (typeof LENGTHS)[number]['id'];
export const lengthOf = (id: string) => LENGTHS.find((l) => l.id === id) ?? LENGTHS[0];
export const MOST_CLIPS = 8;

/** Sentences, from the punctuation and the pauses. Speech without either is split so no sentence runs on forever. */
export function sentences(words: Word[]): Sentence[] {
  const out: Sentence[] = []; let open: Word[] = [];
  const close = () => { if (open.length) out.push({ from: open[0]!.from, to: open.at(-1)!.to, text: open.map((w) => w.text.trim()).join(' ') }); open = []; };
  for (const w of words) {
    if (!w.text.trim()) continue; const last = open.at(-1);
    if (last && (w.from - last.to > 0.9 || open.length >= 45)) close();
    open.push(w); if (/[.!?…]["”']?$/.test(w.text.trim()) && !/^(?:mr|mrs|ms|dr|st|vs|no)\.$/i.test(w.text.trim())) close();
  }
  close(); return out;
}

/** An opening that leans on something said before it makes no sense by itself. */
const LEANS = /^(?:and|but|so|because|or|that|it|they|he|she|this|these|those|which|also|then|yeah|yes|no|um|uh|okay|ok|like|well|right|anyway|as i said)\b/i;
const STRONG = /\b(?:mistakes?|never|nobody|no one|secret|truth|wrong|stop|why|how to|the reason|biggest|worst|best|hardest|actually|turns out|i learned|most people|everyone thinks|problem|imagine)\b/i;
const TURN = /\b(?:but|however|until|instead|except|then one day|and then)\b/i, LANDS = /\b(?:that's why|that is why|which means|that's how|that is how|so now|the lesson|in the end|from then on|bottom line)\b/i;
const count = (t: string) => t.split(/\s+/).filter(Boolean).length;

function judge(s: Sentence[], a: number, b: number, target: number) {
  const first = s[a]!, last = s[b]!, part = s.slice(a, b + 1), seconds = last.to - first.from, why: string[] = []; let n = 0;
  if (first.text.endsWith('?')) { n += 2; why.push('Opens with a question'); } else if (STRONG.test(first.text)) { n += 2; why.push('Opens with a strong line'); } else if (/\d/.test(first.text)) { n += 1.2; why.push('Opens with a number'); }
  if (LEANS.test(first.text)) n -= 2.5; else n += 0.6;
  if (count(first.text) <= 14) n += 0.5;
  const body = part.slice(1).map((x) => x.text).join(' '); if (TURN.test(body)) { n += 0.6; why.push('Has a turn in it'); }
  if (LANDS.test(part.slice(-2).map((x) => x.text).join(' '))) { n += 0.8; why.push('Ends on the point'); }
  const before = a ? first.from - s[a - 1]!.to : 1, after = b < s.length - 1 ? s[b + 1]!.from - last.to : 1; if (before > 0.6) n += 0.4; if (after > 0.6) { n += 0.7; why.push('Ends on a finished thought'); }
  if (last.text.endsWith('?')) n -= 1;
  const pace = part.reduce((k, x) => k + count(x.text), 0) / Math.max(1, seconds); if (pace < 1.3) n -= 2; else if (pace > 2.2) { n += 0.5; why.push('Keeps moving'); }
  for (let i = a + 1; i <= b; i++) if (s[i]!.from - s[i - 1]!.to > 3) n -= 1.5;
  return { n: n - Math.abs(seconds - target) / target, why };
}

export const titleOf = (text: string) => { const t = text.replace(/\s+/g, ' ').trim(); return t.length <= 70 ? t : `${t.slice(0, 68).replace(/\s+\S*$/, '')}…`; };
const apart = (kept: Moment[], a: number, b: number) => kept.every((m) => b < m.first || a > m.last);

/** The best parts that do not share a sentence, best first. */
export function findMoments(s: Sentence[], length: { least: number; most: number }, most = MOST_CLIPS): Moment[] {
  const all: (Moment & { n: number })[] = [], target = (length.least + length.most) / 2;
  for (let a = 0; a < s.length; a++) for (let b = a; b < s.length; b++) {
    const seconds = s[b]!.to - s[a]!.from; if (seconds > length.most) break; if (seconds < length.least) continue;
    const { n, why } = judge(s, a, b, target); all.push({ first: a, last: b, title: titleOf(s[a]!.text), why: why.slice(0, 3), n });
  }
  // A talk shorter than one clip is one clip.
  if (!all.length && s.length && s.at(-1)!.to - s[0]!.from < length.least) return [{ first: 0, last: s.length - 1, title: titleOf(s[0]!.text), why: ['The whole video'] }];
  const kept: Moment[] = []; for (const { n: _, ...m } of all.sort((x, y) => y.n - x.n || x.first - y.first)) { if (kept.length >= most) break; if (apart(kept, m.first, m.last)) kept.push(m); }
  return kept;
}

/** What a model answered, kept only where it fits: real sentence numbers, the right length, and no two clips sharing a sentence. */
export function checkPicks(picks: { first: number; last: number; title: string; why: string }[], s: Sentence[], length: { least: number; most: number }): Moment[] {
  const kept: Moment[] = [];
  for (const p of picks) {
    const a = p.first; let b = p.last; if (!s[a] || !s[b] || b < a) continue;
    while (b > a && s[b]!.to - s[a]!.from > length.most * 1.15) b--;
    const seconds = s[b]!.to - s[a]!.from; if (seconds > length.most * 1.15 || seconds < Math.min(8, length.least) || !apart(kept, a, b) || kept.length >= MOST_CLIPS) continue;
    kept.push({ first: a, last: b, title: titleOf(p.title || s[a]!.text), why: p.why ? [p.why] : [] });
  }
  return kept;
}

/** The words of one part, with times counted from its start. */
export const wordsBetween = (words: Word[], from: number, to: number): Word[] => words.filter((w) => w.from >= from - 0.02 && w.from < to - 0.01).map((w) => ({ text: w.text, from: Math.max(0, w.from - from), to: Math.min(to, w.to) - from }));

/** Where to split a long recording so no word is cut: the quietest spot near every few minutes. */
export function splits(samples: { length: number; [i: number]: number }, rate: number, every = 120, look = 12): number[] {
  const out = [0], w = Math.round(rate * 0.2);
  while (samples.length - out.at(-1)! > (every + look) * rate) {
    const near = out.at(-1)! + every * rate; let best = near, low = Infinity;
    for (let i = near - look * rate; i < near + look * rate; i += w) { let e = 0; for (let k = i; k < i + w; k += 4) e += samples[k]! ** 2; if (e < low) { low = e; best = i + (w >> 1); } }
    out.push(Math.round(best));
  }
  return [...out, samples.length];
}
