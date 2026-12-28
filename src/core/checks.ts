import { trickOf } from './tricks.ts';
import { HOLD } from './cuts.ts';
import type { Brand, Film } from './schema.ts';
import { format } from './formats.ts';
import { structure } from './structures.ts';

export type Check = { level: 'fix' | 'improve'; scene?: string; text: string };
const words = (s: string) => s.replaceAll('*', '').split(/\s+/).filter(Boolean).length;
const NUMBER = /(?:[$€£]\s?)?\d[\d,.]*\s?(?:%|\+|k\b|x\b|(?:[a-z]+\s)?(?:percent|years?|customers?|clients?|reviews?|stars?)\b)/gi;
const HYPE = /\b(best|#1|number one|guaranteed?|cheapest|fastest|world[- ]class|revolutionary|unbeatable|100% safe|cures?)\b/gi;

/** Reviews a film the way an editor would, before any time is spent rendering it. */
const round = (n: number) => Math.round(n * 10) / 10;
export function checkFilm(film: Film, brand: Brand): Check[] {
  const out: Check[] = [], total = film.scenes.reduce((n, s) => n + s.seconds, 0);
  const facts = [...brand.proof, brand.offer, brand.what, film.brief.offer, film.brief.topic, film.brief.notes].join(' ').toLowerCase();
  const first = film.scenes[0]!;
  if (words(first.headline) > 9) out.push({ level: 'improve', scene: first.id, text: 'The opening line is long. Aim for nine words or fewer so it reads at a glance.' });
  if (first.visual === 'logo' && film.brief.structure !== 'local-intro') out.push({ level: 'improve', scene: first.id, text: 'Opening on your logo gives people a reason to scroll. Open on their problem or the result.' });
  if (first.seconds > 6) out.push({ level: 'improve', scene: first.id, text: 'The first scene runs over six seconds. Change something sooner.' });

  for (const [i, s] of film.scenes.entries()) {
    // A title that stays up while the shots change is not read again on every shot.
    const read = words(s.headline) + (trickOf(s.items) === 'list' || (s.sub && s.sub === film.scenes[i - 1]?.sub) ? 0 : words(s.sub)), need = 0.6 + read / 3.2;
    if (read && need > s.seconds && s.items[0] !== HOLD) out.push({ level: 'fix', scene: s.id, text: `${read} words need about ${need.toFixed(1)} seconds to read. This scene has ${round(s.seconds)}.` });
    if (words(s.voice) / 2.6 > s.seconds + 0.3) out.push({ level: 'fix', scene: s.id, text: `The voice line needs about ${(words(s.voice) / 2.6).toFixed(1)} seconds. Shorten it or give the scene more time.` });
    if ((s.headline.match(/\*/g)?.length ?? 0) % 2) out.push({ level: 'fix', scene: s.id, text: 'A star is missing around the highlighted words.' });
    if ((s.visual === 'footage' || s.visual === 'demo') && !s.assets.length) out.push({ level: 'fix', scene: s.id, text: 'Add your photo or video to this scene.' });
    if (s.visual === 'tiles' && s.items.length < 4) out.push({ level: 'fix', scene: s.id, text: 'A tile wall needs at least four items.' });
    if (s.visual === 'cards' && (s.items.length < 2 || s.items.length > 4)) out.push({ level: 'fix', scene: s.id, text: 'Cards need two to four items.' });
    if (s.visual === 'review' && (!s.items[0] || /paste the exact/i.test(s.items[0]))) out.push({ level: 'fix', scene: s.id, text: 'Paste a real customer review. Never write one yourself.' });
    if (['payment', 'offer', 'stat', 'booking'].includes(s.visual) && !s.items[0]) out.push({ level: 'fix', scene: s.id, text: 'This visual needs its main text in item 1.' });
    const said = `${s.headline} ${s.sub} ${s.voice} ${s.visual === 'payment' ? '' : s.items.join(' ')}`.replaceAll('*', '');
    for (const claim of new Set([...said.matchAll(NUMBER)].map((m) => m[0].trim())))
      if (!facts.includes(claim.toLowerCase())) out.push({ level: 'fix', scene: s.id, text: `"${claim}" is not in your facts. Add it to your brand facts if it is true, or remove it.` });
    for (const w of new Set([...said.matchAll(HYPE)].map((m) => m[0])))
      out.push({ level: 'improve', scene: s.id, text: `"${w}" is hard to prove and may break ad rules. Say something specific instead.` });
  }
  const last = film.scenes.at(-1)!;
  if (!/\b(book|call|visit|try|start|get|order|message|comment|come|ask|apply|save|see|shop|join|sign|text|find|hear|tell|send|talk|bring)\b/i.test(`${last.headline} ${last.sub}`))
    out.push({ level: 'improve', scene: last.id, text: 'End with one clear action, such as book, call or visit.' });
  for (const id of film.brief.formats) {
    const f = format(id);
    if (total > f.seconds[1]) out.push({ level: 'fix', text: `${f.name} works up to ${f.seconds[1]} seconds. This film is ${round(total)}.` });
    if (total < f.seconds[0]) out.push({ level: 'improve', text: `${f.name} usually needs at least ${f.seconds[0]} seconds. This film is ${round(total)}.` });
  }
  const need = structure(film.brief.structure).needs;
  if (need && !film.scenes.some((s) => s.assets.length) && !/review/i.test(need)) out.push({ level: 'improve', text: `This story needs: ${need.toLowerCase()}.` });
  return out;
}
export const score = (checks: Check[]) => Math.max(0, 100 - checks.reduce((n, c) => n + (c.level === 'fix' ? 12 : 5), 0));
