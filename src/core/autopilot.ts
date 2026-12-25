import { z } from 'zod';
import { LOOKS } from './looks.ts';
import { SizeId } from './growth.ts';
import { Post } from './schema.ts';

/** The steps every run goes through, in order. */
export const STEPS = { message: 'Message', script: 'Script', check: 'Check', storyboard: 'Storyboard', approve: 'Your OK', video: 'Video', calendar: 'Calendar' } as const;
export type Step = keyof typeof STEPS;
export const ORDER = Object.keys(STEPS) as Step[];
const line = (n: number) => z.string().trim().max(n);

export const RunAsk = z.object({
  name: line(120).default(''), size: SizeId.default('small'), industry: line(60).default('other'), solutions: z.array(z.string()).min(1, 'Pick at least one solution').max(6), goal: line(300).default(''), offer: line(300).default(''),
  length: z.enum(['full', 'short']).default('full'), formats: z.array(z.string()).min(1, 'Pick at least one shape').max(3).default(['reel']), look: z.enum(LOOKS).default('immersive'), quality: z.enum(['draft', 'final', '4k']).default('4k'), music: z.boolean().default(true),
  /** Follow a saved blueprint word for word, instead of writing a new script. */
  blueprint: z.string().default(''),
  /** Stop after the storyboard and wait for a person. */
  review: z.boolean().default(true), channels: z.array(Post.shape.channel).max(6).default(['instagram']), start: z.union([z.literal(''), z.iso.date()]).default(''),
});
export type RunAsk = z.infer<typeof RunAsk>;
export type RunStatus = 'working' | 'review' | 'done' | 'failed' | 'stopped';
export type Run = {
  ask: RunAsk; name: string; status: RunStatus; step: Step; note: string; by: 'person' | 'weekly'; created: string; turn: number; log: Partial<Record<Step, { at: string; note: string }>>;
  campaignId: string; filmId: string; boardId: string; boardVersion: number; videoIds: string[]; postIds: string[]; fixes: string[];
};

export const Topic = z.object({ size: SizeId, industry: line(60).default('other'), solutions: z.array(z.string()).min(1).max(6) });
/** A run that starts by itself every week, working through a list of topics. */
export const Weekly = z.object({ on: z.boolean().default(false), weekday: z.number().int().min(0).max(6).default(1), hour: z.number().int().min(0).max(23).default(6), topics: z.array(Topic).min(1, 'Add at least one topic').max(24), make: RunAsk.omit({ name: true, size: true, industry: true, solutions: true, goal: true, start: true, blueprint: true }) });
export type Weekly = z.infer<typeof Weekly>;
export type WeeklyState = Weekly & { next: number; last: string; note: string };

/** The latest moment the weekly run should have started, on this computer's clock. */
export function lastSlot(now: Date, weekday: number, hour: number) { const d = new Date(now); d.setHours(hour, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() - weekday + 7) % 7)); if (d > now) d.setDate(d.getDate() - 7); return d; }
export function nextSlot(now: Date, weekday: number, hour: number) { const d = lastSlot(now, weekday, hour); d.setDate(d.getDate() + 7); return d; }
/** A starting list: one topic per area, moving through the sizes that area suits. */
export const STARTER_TOPICS: z.input<typeof Topic>[] = [
  { size: 'small', solutions: ['website', 'visibility', 'booking'] }, { size: 'growing', solutions: ['dashboard', 'automation', 'crm'] }, { size: 'starting', solutions: ['payments', 'website', 'social-setup'] },
  { size: 'enterprise', solutions: ['integrations', 'automation', 'kpi', 'custom'] }, { size: 'small', solutions: ['concierge', 'quotes', 'invoices'] }, { size: 'multi', solutions: ['integrations', 'inventory', 'kpi'] },
];
