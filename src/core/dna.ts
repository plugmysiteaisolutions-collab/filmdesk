import { type Piece, SAID } from './cuts.ts';
import { insertOf, placeOf, nearOf } from './inserts.ts';
import { guessFrom, lit } from './presets.ts';
import { type Cue, pictureFor, type Template, TEMPLATES, talk, tokens } from './talk.ts';

/**
 * The shape of a script. Every sentence does a job: it opens, names a problem, gives a number, lists steps, and so on.
 * The captions change with the job, so a question looks asked and a number looks counted. The words stay the ones that
 * were said. It works without AI; the director may correct it, see `direct.ts`.
 */
export const ROLES = ['hook', 'problem', 'number', 'steps', 'contrast', 'question', 'point', 'ask', 'plain'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAMES: Record<Role, string> = { hook: 'Opening', problem: 'Problem', number: 'Number', steps: 'Steps', contrast: 'This, not that', question: 'Question', point: 'Point', ask: 'What to do next', plain: 'Talking' };
export type Roles = Partial<Record<number, Role>>;

const FILLER = /^(?:um+|uh+|okay|ok|well|hi|hey|hello|thank you|thanks|anyway|so here is|that is all|i am joking)\b/i, START = /^(?:(?:so|and|then|now|please|if you[^,]*|if it[^,]*|if that[^,]*)[, ]+)*/i;
const DO = /^(?:try|book|call|visit|sign up|get|follow|download|start|join|order|come|send|save|comment|message|tap|click|subscribe|show|go|ask|tell|write|reply|check|see|read|pick|grab|buy|reserve)\b/i;
const STEP = /^(?:first|second|third|fourth|then|next|after that|finally|last|step \w+)\b[, ]/i, PAIN = /\b(?:problem|nobody|no one|never works?|struggl\w*|tired of|wast\w+|los(?:e|es|ing|t)|broken|breaks?|stuck|too (?:slow|long|late|hard|many|much|expensive)|hate|fail\w*|wrong|costs? (?:me|you|us)|miss(?:es|ed|ing)?|annoying|complain\w*|late again)\b/i;
/** Small numbers are too common to count by themselves, but not in front of what they measure. */
const COUNTED = /\b(?:one|two|three|four|five|six|seven|eight|nine)\s+(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|percent|dollars|times|people|customers|clients)\b/i;
const CONTRAST = /\bnot (?:the|a|an|your|our|because|just)?\b/i;

/** What one sentence does, seen on its own. */
function jobOf(text: string, near: { last: boolean }): Role {
  const t = text.trim(), core = t.replace(START, ''), n = t.split(/\s+/).length; if (FILLER.test(t)) return 'plain';
  if (near.last && DO.test(core)) return 'ask'; if (/\?["”']?$/.test(t)) return 'question';
  const g = pictureFor(t, () => 0); if (g?.kind === 'versus' || (/^not\b[^,]+,/i.test(t))) return 'contrast';
  if (g?.kind === 'list' || STEP.test(t)) return 'steps'; if (g?.kind === 'stat' || COUNTED.test(t)) return 'number';
  if (CONTRAST.test(t) && /\b(?:is|are|was|were) not\b/i.test(t) && n <= 8) return 'contrast';
  if (PAIN.test(t)) return 'problem'; return n <= 6 ? 'point' : 'plain';
}
/** The job of every sentence. `known` is what the director decided, and wins. */
export function rolesOf(lines: string[], known: Roles = {}): Role[] {
  const out: Role[] = [], open = Math.max(0, lines.findIndex((l) => !FILLER.test(l.trim())));
  lines.forEach((l, i) => {
    let r: Role = known[i] ?? (i === open ? 'hook' : i < open ? 'plain' : jobOf(l, { last: i >= lines.length - 2 }));
    // A short line only stands out after something quiet.
    if (r === 'point' && !known[i] && out[i - 1] !== undefined && out[i - 1] !== 'plain' && i < lines.length - 1) r = 'plain'; out.push(r);
  }); return out;
}

const BEAT = 'beat: ';
/** How one caption is shown, and its place in a run of steps. */
export function beatOf(items: string[]): { role: Role; n: number } | null { const [r, n] = items.find((i) => i.startsWith(BEAT))?.slice(BEAT.length).split(' ') ?? []; return ROLES.includes(r as Role) ? { role: r as Role, n: Number(n) || 0 } : null; }
const FIGURE = (w: string) => { const t = tokens(w)[0]; return !!t && /\d/.test(t); };
/** "twelve" as "12": the same number, quicker to read when it is big. */
const figured = (w: string) => { const m = /^([^\p{L}\p{N}]*)([\p{L}]+)([^\p{L}\p{N}]*)$/u.exec(w), t = m && tokens(m[2]!)[0]; return t && /^\d+$/.test(t) ? `${m[1]}${t}${m[3]}` : w; };
/** The part of a caption that carries its job gets the *stars*. */
export function starred(text: string, role: Role): string {
  if (text.includes('*')) return text; const w = text.split(/\s+/).filter(Boolean);
  if (role === 'number') { const i = w.findIndex(FIGURE); if (i >= 0) return w.map((x, k) => (k === i ? `*${figured(x)}*` : x)).join(' '); }
  if (role === 'contrast') { const i = w.findIndex((x) => /^not$/i.test(x)); if (i === 0) { const k = w.findIndex((x) => /,$/.test(x)); if (k > 0 && k < w.length - 1) return `${w.slice(0, k + 1).join(' ')} *${w.slice(k + 1).join(' ')}*`; } else if (i > 0) return `*${w.slice(0, i).join(' ')}* ${w.slice(i).join(' ')}`; if (i >= 0) return text; }
  return lit(text);
}
/** Which words of a caption are the wrong side, and get a line through them. */
export function struck(text: string): [number, number] | null {
  const w = text.replaceAll('*', '').split(/\s+/).filter(Boolean), i = w.findIndex((x) => /^not$/i.test(x)); if (i < 0 || i === w.length - 1) return null; const k = w.findIndex((x, n) => n > i && /[,.!;]$/.test(x)); return [i + 1, k < 0 ? w.length : k + 1];
}
/**
 * One line for every piece. Pieces that already carry a card keep plain captions, because the card shows the moment.
 * `items` are what `dress` made, or empty when there is no design.
 */
export function beats(pieces: Piece[], roles: Role[], items: string[][] = []): string[][] {
  const out = pieces.map((_, i) => [...(items[i] ?? [])]); let step = 0;
  talk(pieces).forEach((s, n) => {
    const role = roles[n] ?? 'plain'; if (role !== 'steps') step = 0;
    // Several things named in one breath are a list, and carry no count of their own.
    const listed = role === 'steps' && pictureFor(s.text, () => 0)?.kind === 'list'; if (role === 'steps' && !listed) step++;
    for (const i of s.pieces) {
      const p = pieces[i]!; let r: Role = role; if (p.cover || insertOf(out[i]!)) continue;
      // A long sentence is several captions. Only the one with the figure, or with the "not", looks different.
      if (r === 'number' && !p.text.split(/\s+/).some(FIGURE)) r = 'plain'; if (r === 'contrast' && !struck(p.text)) r = s.pieces.some((k) => k < i && struck(pieces[k]!.text)) ? 'point' : 'plain';
      if (r !== 'plain') out[i]!.push(`${BEAT}${r}${r === 'steps' && !listed ? ` ${step}` : ''}`);
    }
  }); return out;
}
/** The captions, with the right words lit for what each one does. */
export const lettered = (pieces: Piece[], items: string[][]): Piece[] => pieces.map((p, i) => ({ ...p, text: starred(p.text, beatOf(items[i] ?? [])?.role ?? 'plain') }));

/** How much closer the picture comes on the word that matters. */
const NEARER: Record<Role, number> = { hook: 0.07, problem: 0.09, number: 0.13, steps: 0.05, contrast: 0.07, question: 0.06, point: 0.11, ask: 0.06, plain: 0 };
/** The moment in a scene when its key word is said, in seconds from its start. Null when the caption has no job. */
export function momentOf(s: { items: string[]; headline: string; seconds: number }): { role: Role; at: number; nearer: number } | null {
  const b = beatOf(s.items); if (!b || b.role === 'plain') return null;
  const w = s.headline.split(/\s+/).filter(Boolean), said = s.items.find((i) => i.startsWith(SAID))?.slice(SAID.length).split(' ').map(Number) ?? [], no = b.role === 'contrast' ? struck(s.headline) : null;
  // A question, a warning and what to do next are about the whole line, so they count from its first word.
  const k = no ? no[0] : ['question', 'ask', 'problem', 'steps'].includes(b.role) ? 0 : Math.max(0, w.findIndex((x) => x.startsWith('*')));
  return { role: b.role, at: Math.max(0, Math.min(said.length === w.length ? said[k]! : 0.1, s.seconds - 0.4)), nearer: NEARER[b.role] * nearOf(s.items) };
}
/** How close the picture is at `t`. It gets there in a quarter of a second and stays, so the next cut lets it go. */
export function zoomAt(m: { at: number; nearer: number } | null, t: number) { return m ? 1 + m.nearer * (1 - (1 - Math.max(0, Math.min(1, (t - m.at + 0.05) / 0.26))) ** 3) : 1; }

const BEHIND = 'behind: ';
/** Big words that stand behind the person while this caption is on. */
export const behindOf = (items: string[]): string => items.find((i) => i.startsWith(BEHIND))?.slice(BEHIND.length) ?? '';
/** Puts the key words of an opening, a point or a number behind the person. Never on two pieces in a row, and never where a card or a cover already is, or where a rhythm places the captions. */
export function standing(pieces: Piece[], items: string[][]): string[][] {
  let before = false; return pieces.map((p, i) => {
    const own = items[i] ?? [], r = beatOf(own)?.role, lit = [...p.text.matchAll(/\*([^*]+)\*/g)].map((m) => m[1]!).join(' ').replace(/[^\p{L}\p{N}%$€£' .,]/gu, '').replace(/[.,]+(?=\s|$)/g, '').trim();
    const go = !before && !p.cover && !insertOf(own) && placeOf(own) === null && ['hook', 'point', 'number'].includes(r ?? '') && lit.length > 1 && lit.length <= 16; before = go; return go ? [...own, BEHIND + lit.toUpperCase()] : own;
  });
}

export type Fit = { id: string; why: string };
const GROUP: Record<string, string> = { saas: 'Tech and SaaS', ai: 'Tech and SaaS', fitness: 'Health and fitness', realestate: 'Real estate', ecommerce: 'Online shops', restaurant: 'Local business' };
/** The designs that suit a script, best first: who is talking, what they say a lot of, and how fast. */
export function suits(pieces: Piece[], about = ''): Fit[] {
  const lines = talk(pieces).map((s) => s.text), roles = rolesOf(lines), many = (r: Role) => roles.filter((x) => x === r).length, seconds = pieces.reduce((n, p) => n + p.to - p.from, 0) || 1, pace = pieces.reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0) / seconds;
  const niche = guessFrom([about, lines.join(' ')]), home = GROUP[niche.id] ?? (TEMPLATES.some((t) => t.group === niche.group) ? niche.group : ''), numbers = many('number'), lists = many('steps'), asks = many('question'), fast = pace > 2.9, slow = pace < 2.1;
  const rate = (t: Template) => { const why: string[] = []; let n = 0;
    if (home && t.group === home) { n += 3; why.push(`made for ${home.toLowerCase().replace('saas', 'SaaS')}`); }
    if (numbers > 1 && /number|stat|countdown/i.test(`${t.name} ${t.about}`)) { n += 2.5; why.push(`you say ${numbers} numbers`); }
    if (lists && /list|card|panel|window/i.test(`${t.name} ${t.about}`)) { n += 1.2; why.push('you list things'); }
    if (asks > 1 && /line|note|talk|serif/i.test(t.name)) { n += 1; why.push('you ask questions'); }
    if (fast && (t.punch >= 1.16 || t.music === 'pulse')) { n += 1.2; why.push('you talk fast'); } if (slow && (t.music === 'calm' || t.music === 'warm')) { n += 1.2; why.push('you talk calmly'); }
    return { id: t.id, n, why: why.slice(0, 2).join(' and ') }; };
  const best = TEMPLATES.map(rate).filter((x) => x.n > 0).sort((a, b) => b.n - a.n), out: typeof best = [];
  for (const x of best) { const look = TEMPLATES.find((t) => t.id === x.id)!; if (out.length < 3 && !out.some((y) => TEMPLATES.find((t) => t.id === y.id)!.look === look.look)) out.push(x); }
  return out.map(({ id, why }) => ({ id, why: why.charAt(0).toUpperCase() + why.slice(1) }));
}
