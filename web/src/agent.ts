import type { Piece } from '../../src/core/cuts.ts';
import { AUTO, check, refine, type Step } from '../../src/core/direct.ts';
import { beats, lettered, rolesOf, standing, suits } from '../../src/core/dna.ts';
import type { Brand } from '../../src/core/schema.ts';
import { closing, cuesFrom, dress, type Seen, sentencesOf, templateOf, TEMPLATES } from '../../src/core/talk.ts';
import { proof } from './trial.ts';

/** What the agent settled on: the cards as it wrote them, and the design. */
export type Plan = { template: string; cards: unknown[]; rounds: number; done: boolean };

/** Words typed on one picture end there, so they do not run on into the next picture. */
export const thoughts = (pieces: Piece[]): Piece[] => pieces.map((p, i) => { const said = p.text.trim(); return p.pic && said && !/[.!?…]\W*$/.test(said) && pieces[i + 1]?.pic?.id !== p.pic.id ? { ...p, text: `${said}.` } : p; });

/** The best design for these words without AI. */
export const fitting = (pieces: Piece[], brand: Pick<Brand, 'what' | 'industry'>) => suits(sentencesOf(thoughts(pieces)).map((l) => ({ from: l.from, to: l.to, text: l.text })), `${brand.what} ${brand.industry}`)[0]?.id ?? TEMPLATES[0]!.id;

/** The agent picks the cards, and the design when asked to, and keeps improving them. Only the words are sent. Null when it could not answer. */
export async function agent(pieces: Piece[], template: string, brand: Brand, told: (t: string) => void, stop?: AbortSignal): Promise<Plan | null> {
  const talk = { about: brand.what.slice(0, 300), lines: sentencesOf(thoughts(pieces)).slice(0, 60).map((s) => ({ ...s, text: s.text.slice(0, 600) })) };
  const d = await refine(async (last) => {
    const r = await fetch('/api/research', { method: 'POST', ...(stop ? { signal: stop } : {}), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), action: 'direct', talk: { ...talk, template: last?.template ?? template, ...(last ? { last: last.cards } : {}) } }) });
    if (!r.ok) throw new Error('no answer'); return (await r.json()) as Step;
  }, (n, s) => told(s.done ? 'the scenes passed the check' : n === 1 ? 'checking the scenes' : `improving the scenes, round ${n}`)).catch(() => null); stop?.throwIfAborted();
  return d && { template: templateOf(d.template) ? d.template : template === AUTO ? fitting(pieces, brand) : template, cards: d.cards, rounds: d.rounds, done: d.done };
}

export type Worn = { /** A design, or empty for captions only. */ template: string; cards?: unknown[] | undefined; /** Captions change with what each sentence does. */ shape: boolean; /** Key words stand behind the person. */ stand: boolean; faces?: Seen[] | undefined; /** Cards and layouts that were already placed, for the same pieces. */ items?: string[][] | undefined };
/** The cards, layouts and captions for every piece. The agent's cards are checked against the words again, so an edited caption never shows an old card. */
export function scenesOf(pieces: Piece[], k: Worn): { pieces: Piece[]; items: string[][]; endItems?: string[] } {
  const read = thoughts(pieces), t = templateOf(k.template), { cues, roles } = check(k.cards ?? [], read);
  const dressed = k.items ?? (t ? dress(read, t, cues.length ? cues : cuesFrom(read), k.faces) : pieces.map(() => [])); if (!k.shape) return { pieces, items: dressed, ...(t ? { endItems: closing(t) } : {}) };
  const items = beats(read, rolesOf(sentencesOf(read).map((s) => s.text), roles), dressed), said = lettered(pieces, items);
  return { pieces: said, items: k.stand ? standing(said, items) : items, ...(t ? { endItems: closing(t) } : {}) };
}
