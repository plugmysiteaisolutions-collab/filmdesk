import { z } from 'zod';
import { Card } from './cards.ts';
import { type Brand, Brief, Film, Post, Scene } from './schema.ts';

/** Real reviews in, posts out. The words shown are always an exact part of the review, so nobody can be misquoted. */
export const PLACES = { google: 'Google review', facebook: 'Facebook review', yelp: 'Yelp review', message: 'Customer message', other: 'Customer review' } as const;
export const REVIEW_CHANNELS = ['instagram', 'facebook', 'google', 'linkedin', 'x'] as const;
export const LONGEST = 136, MOST = 6, WORKFLOW = 'review-post';

const Said = z.object({
  text: z.string().trim().min(1, 'Paste the review first.').min(12, 'That review is too short to use.').max(1500, 'Keep each review under 1,500 characters.'),
  name: z.string().trim().min(1, 'Add who wrote it.').max(30, 'Keep the name under 30 characters.'),
  from: z.enum(Object.keys(PLACES) as [keyof typeof PLACES, ...(keyof typeof PLACES)[]]).default('google'),
  /** The part to show. */
  line: z.string().trim().min(3, 'Choose the words to show.').max(LONGEST, `Show ${LONGEST} characters or fewer.`),
  mayUse: z.literal(true, { error: 'Tick the box to confirm you may use this review.' }),
}).refine((r) => isExact(r.text, r.line), 'The words must be an exact part of the review.');
export type Said = z.infer<typeof Said>;
export const ReviewsAsk = z.object({
  reviews: Said.array().min(1, 'Paste the review first.').max(MOST, 'You can do six at a time.'), tone: z.enum(['light', 'dark', 'bold']).default('light'),
  start: z.iso.date(), everyDays: z.union([z.literal(7), z.literal(14)]).default(7), channels: z.enum(REVIEW_CHANNELS).array().min(1, 'Pick at least one place to post.').max(5).default(['instagram', 'facebook']),
  /** 4K takes about four times as long to make. */ quality: z.enum(['final', '4k']).default('final'),
});
export type ReviewsAsk = z.infer<typeof ReviewsAsk>;

const LETTER = /[\p{L}\p{N}]/u;
/** Whether the line is in the review as written, and does not start or stop inside a word. */
export function isExact(text: string, line: string): boolean {
  for (let at = text.indexOf(line); line && at >= 0; at = text.indexOf(line, at + 1)) {
    const before = [...text.slice(0, at)].at(-1) ?? '', after = [...text.slice(at + line.length)][0] ?? '', [first = ''] = line, last = [...line].at(-1) ?? '';
    if (!(LETTER.test(before) && LETTER.test(first)) && !(LETTER.test(last) && LETTER.test(after))) return true;
  }
  return false;
}
function sentences(text: string): string[] {
  const parts = typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)].map((x) => x.segment) : text.match(/[^.!?\n]+[.!?]*\s*/g) ?? [text];
  return parts.flatMap((x) => x.split('\n')).map((x) => x.trim()).filter((x) => LETTER.test(x));
}
/** Parts of the review short enough to show, best first. A sentence that is too long stops at a comma or a space. */
export function pickLines(text: string, sells = ''): string[] {
  const all = text.trim(), about = new Set(sells.toLowerCase().match(/\p{L}{5,}/gu) ?? []);
  const cut = (x: string) => { if (x.length <= LONGEST) return x; const head = x.slice(0, LONGEST + 1), comma = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; ')), at = comma > 100 ? comma : head.lastIndexOf(' '); return at > 0 ? x.slice(0, at).trim() : ''; };
  const score = (x: string) => (x.length >= 30 && x.length <= 110 ? 3 : 0) + (/\d/.test(x) ? 2 : 0) + ((x.toLowerCase().match(/\p{L}{5,}/gu) ?? []).some((w) => about.has(w)) ? 2 : 0) + (x.length === LONGEST || !/[.!?…”"')]$/.test(x) ? -2 : 0) - (/^(but|and|so|then|it|they|he|she|this|that)\b/i.test(x) ? 1 : 0);
  const list = [...new Set(sentences(all).map(cut))].filter((x) => x.length >= 3 && isExact(all, x)).map((x, i) => ({ x, i, n: score(x) })).sort((a, b) => b.n - a.n || a.i - b.i).map((s) => s.x);
  return all.length <= LONGEST && !all.includes('\n') ? [...new Set([all, ...list])] : list;
}
/** The line as shown. Dots mark a sentence that goes on in the full review. */
export const shown = (r: { text: string; line: string }) => { const rest = r.text.slice(r.text.indexOf(r.line) + r.line.length).trim(); return rest && !/[.!?…”"')]$/.test(r.line) ? `${r.line.replace(/[,;:]$/, '')}…` : r.line; };
/** Stars mark a highlight in our layouts, so a star the customer typed is drawn as a look-alike. */
const safe = (x: string) => x.replace(/\s+/g, ' ').replaceAll('*', '∗');
export const signedBy = (r: Pick<Said, 'name' | 'from'>) => `${r.name}, ${PLACES[r.from]}`;

export function reviewCaption(r: Said, brand: Brand): string { return [`“${shown(r)}”`, signedBy(r), brand.action].filter(Boolean).join('\n\n').slice(0, 2200); }
export function reviewCard(r: Said, brand: Brand, tone: ReviewsAsk['tone']): Card { return Card.parse({ template: 'review', lines: [safe(shown(r)), safe(signedBy(r))], caption: reviewCaption(r, brand), size: 'tall', tone }); }
export function reviewFilm(r: Said, brand: Brand, tone: ReviewsAsk['tone']): Film {
  const line = safe(shown(r)), seconds = Math.min(16, Math.max(5, Math.ceil((1.5 + line.split(' ').length / 2.6) * 2) / 2)), action = brand.action || 'Get in touch';
  // No voice: a made voice reading a customer's words could be taken for the customer.
  const scenes = [Scene.parse({ id: 'w1', role: 'Review', visual: 'words', headline: `“${line}”`, sub: safe(signedBy(r)), seconds, tone }), Scene.parse({ id: 'w2', role: 'Outro', visual: 'logo', headline: 'Be the *next one.*', sub: action.slice(0, 160), seconds: 3, tone: tone === 'bold' ? 'dark' : 'bold' })];
  return Film.parse({ title: `Review from ${r.name}`, workflow: WORKFLOW, scenes, caption: reviewCaption(r, brand), brief: Brief.parse({ structure: 'problem-solution', goal: 'leads', seconds: Math.round(seconds + 3), formats: ['reel'], topic: 'A real review', notes: r.text.slice(0, 1000), action: action.slice(0, 120) }) });
}
const later = (date: string, days: number) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
/** The days for review number `i`: its video first, its picture three days after. */
export const reviewDays = (ask: Pick<ReviewsAsk, 'start' | 'everyDays'>, i: number) => ({ video: later(ask.start, i * ask.everyDays), picture: later(ask.start, i * ask.everyDays + 3) });
export function reviewPosts(r: Said, i: number, ask: ReviewsAsk, brand: Brand, filmId: string, cardId: string): Post[] {
  const d = reviewDays(ask, i), base = { caption: reviewCaption(r, brand), status: 'planned' as const };
  return ask.channels.flatMap((channel) => [Post.parse({ ...base, channel, filmId, title: `Review from ${r.name}, video`, date: d.video }), Post.parse({ ...base, channel, cardId, title: `Review from ${r.name}, picture`, date: d.picture })]);
}
