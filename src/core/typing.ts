import { SECTORS, STORIES, story } from './shop.ts';

/** What the studio offers while someone types: their own earlier words first, then lines from the sector library. */
export type Kind = 'line' | 'sector' | 'service' | 'action' | 'text';

const clean = (x: string) => x.replaceAll('*', '').replace('{first}', '').replace('{list}', '').replace(/\s+/g, ' ').trim();
const unique = (list: string[]) => [...new Set(list.map(clean).filter((x) => x.length > 2))];

let made: Record<Kind, string[]> | null = null;
export function library(): Record<Kind, string[]> {
  if (made) return made;
  const all = [...STORIES, ...SECTORS.filter((s) => s.story).map((s) => story(s.id))];
  const line = unique(all.flatMap((s) => [...s.openings.map((o) => o[1]), s.problem[0], s.claim, s.premise[0], ...s.demos.map((d) => d[1]), s.doubt[0]]));
  const service = unique(all.flatMap((s) => s.what.split(',')));
  const action = unique(all.map((s) => s.action));
  return (made = { line, service, action, sector: unique([...all.map((s) => s.name), ...all.flatMap((s) => [...s.for.split(','), ...s.what.split(',')])]), text: unique([...line, ...SECTORS.flatMap((s) => [...s.plan.post, s.plan.offer])]) });
}

/** Lines that start with what was typed come first, then lines where a word does, then lines holding every word. */
export function complete(typed: string, mine: string[], lib: string[], most = 6): string[] {
  const q = typed.toLowerCase().replace(/\s+/g, ' ').trimStart(), words = q.split(' ').filter(Boolean);
  if (q.trim().length < 2) return [];
  const rank = (x: string) => { const l = x.toLowerCase(); return l === q.trim() ? -1 : l.startsWith(q) ? 0 : ` ${l}`.includes(` ${q}`) ? 1 : words.every((w) => ` ${l}`.includes(` ${w}`)) ? 2 : -1; };
  const seen = new Set<string>();
  return [...mine.map((x) => [x, rank(x) * 2] as const), ...lib.map((x) => [x, rank(x) * 2 + 1] as const)]
    .filter(([x, r]) => r >= 0 && !seen.has(x.toLowerCase()) && !!seen.add(x.toLowerCase())).sort((a, b) => a[1] - b[1] || a[0].length - b[0].length).slice(0, most).map(([x]) => x);
}
