import { z } from 'zod';
import type { Brand } from './schema.ts';
import { AREAS, type Area, QUESTIONS, type Size, SIZES, type Solution, solution, SOLUTIONS } from './solutions.ts';

const line = (n: number) => z.string().trim().max(n), money = z.number().min(0).max(1e9);
export const SizeId = z.enum(Object.keys(SIZES) as [Size, ...Size[]]), AreaId = z.enum(Object.keys(AREAS) as [Area, ...Area[]]);
export const STAGES = { new: 'New', talking: 'Talking', planned: 'Plan sent', won: 'Won', lost: 'Lost' } as const;
export type Stage = keyof typeof STAGES;

/** A business the company is helping or wants to help. */
export const Client = z.object({
  name: line(120).min(1, 'Give the business a name'), contact: line(120).default(''), email: z.union([z.literal(''), z.email()]).default(''), phone: line(40).default(''), website: line(300).default(''),
  industry: line(60).default('other'), size: SizeId.default('small'), focus: z.array(AreaId).max(6).default([]),
  answers: z.record(z.string(), z.enum(['yes', 'no', 'unsure'])).default({}),
  stage: z.enum(Object.keys(STAGES) as [Stage, ...Stage[]]).default('new'), source: line(80).default(''), nextStep: line(200).default(''), nextDate: z.union([z.literal(''), z.iso.date()]).default(''), notes: line(4000).default(''),
});
export type Client = z.infer<typeof Client>;

export const PlanItem = z.object({ solution: z.string().max(60).default(''), name: line(120).min(1), what: line(400).default(''), why: line(400).default(''), once: money.nullable().default(null), monthly: money.nullable().default(null), free: z.boolean().default(false), days: z.number().int().min(0).max(365).nullable().default(null) });
export const GrowthPlan = z.object({
  clientId: z.string(), title: line(160).min(1), summary: line(1500).default(''),
  phases: z.array(z.object({ name: line(60).min(1), goal: line(300).default(''), items: z.array(PlanItem).max(12) })).min(1).max(5),
  terms: line(1500).default(''),
});
export type GrowthPlan = z.infer<typeof GrowthPlan>;
export type PlanState = { status: 'draft' | 'shared' | 'accepted'; code: string; opened: number; acceptedBy: string; acceptedAt: string };

export const questionsFor = (size: Size) => QUESTIONS.filter((q) => !q.sizes || q.sizes.includes(size));
/** How ready the business is in each area, from its own answers. Areas with no answers have no score. */
export function assess(c: Pick<Client, 'answers' | 'size'>) {
  const qs = questionsFor(c.size);
  const areas = (Object.keys(AREAS) as Area[]).map((id) => { const known = qs.filter((q) => q.area === id && c.answers[q.id] && c.answers[q.id] !== 'unsure'), yes = known.filter((q) => c.answers[q.id] === 'yes').length; return { id, name: AREAS[id].name, answered: known.length, asked: qs.filter((q) => q.area === id).length, score: known.length ? Math.round((yes / known.length) * 100) : null }; });
  return { areas, answered: qs.filter((q) => c.answers[q.id]).length, asked: qs.length, gaps: qs.filter((q) => c.answers[q.id] === 'no' || c.answers[q.id] === 'unsure').map((q) => ({ ...q, sure: c.answers[q.id] === 'no' })) };
}

const PHASES = [['Start', 'Fix what is losing customers today.'], ['Build', 'Make winning and serving customers repeatable.'], ['Scale', 'Grow without adding the same amount of work.']] as const;
const FIRST: Area[] = ['paid', 'found', 'win', 'run', 'seen', 'grow'];
/** Turns the gaps into a phased plan. Areas the client cares about come first, and nothing is added without a stated reason. */
export function draftGrowthPlan(client: Client & { id: string }, seller: Pick<Brand, 'name'> | null): GrowthPlan {
  const { gaps, answered } = assess(client), rank = (a: Area) => (client.focus.includes(a) ? client.focus.indexOf(a) - 10 : FIRST.indexOf(a)), chosen: { s: Solution; why: string; order: number }[] = [];
  const pick = (id: string, why: string, order: number) => { const s = solution(id); if (!s || !s.sizes.includes(client.size) || chosen.some((c) => c.s.id === id)) return; if (s.needs) pick(s.needs, `Needed for ${s.name}.`, order - 0.1); chosen.push({ s, why, order }); };
  for (const g of gaps) { const fits = g.fixes.filter((id) => solution(id)?.sizes.includes(client.size)); fits.slice(0, client.size === 'starting' ? 1 : 2).forEach((id, i) => pick(id, `${g.sure ? 'You answered no to' : 'You were not sure about'}: "${g.ask}"`, rank(g.area) + (g.sure ? 0 : 3) + i * 6)); }
  if (!answered) for (const a of client.focus.length ? client.focus : (['found', 'win', 'paid'] as Area[])) { const s = SOLUTIONS.find((x) => x.area === a && x.sizes.includes(client.size))!; pick(s.id, `A usual first step to ${AREAS[a].name.toLowerCase()}. We confirm the fit when we talk.`, rank(a)); }
  if (['multi', 'enterprise'].includes(client.size)) { pick('integrations', `${SIZES[client.size].name} organizations usually need new tools to work with the systems already in place.`, 4); pick('kpi', 'Gives leaders one view across teams and locations.', 9); }
  chosen.sort((a, b) => a.order - b.order);
  const total = Math.min(chosen.length, 10), per = Math.max(2, Math.ceil(total / 3)), name = seller?.name ?? 'We';
  const phases = PHASES.map(([n, goal], i) => ({ name: n, goal, items: chosen.slice(i * per, Math.min(total, (i + 1) * per)).map(({ s, why }) => PlanItem.parse({ solution: s.id, name: s.name, what: s.what, why, once: s.once, monthly: s.monthly, free: !!s.free, days: s.days })) })).filter((p) => p.items.length);
  const areas = [...new Set(chosen.slice(0, per).map((c) => AREAS[c.s.area].name.toLowerCase()))];
  return GrowthPlan.parse({
    clientId: client.id, title: `Growth plan for ${client.name}`, phases: phases.length ? phases : [{ name: 'Start', goal: 'Agree on the first step.', items: [] }],
    summary: phases.length ? `${name} would start with what helps ${client.name} ${areas.length > 1 ? `${areas.slice(0, -1).join(', ')} and ${areas.at(-1)}` : areas[0]}. Each step works on its own, so you can stop or change direction after any of them.` : `${client.name} answered yes to everything we asked. Let us talk about what would move the business forward next.`,
    terms: 'Prices are estimates until we confirm the scope together. Items marked "Price agreed first" are quoted before any work starts. Card processing fees are separate.',
  });
}
export function planTotals(p: Pick<GrowthPlan, 'phases'>) { const items = p.phases.flatMap((x) => x.items); return { items: items.length, once: items.reduce((n, i) => n + (i.once ?? 0), 0), monthly: Math.round(items.reduce((n, i) => n + (i.monthly ?? 0), 0) * 100) / 100, open: items.filter((i) => !i.free && i.once === null && i.monthly === null).length }; }

export type Deal = Client & { id: string; updatedAt: string; plan: (ReturnType<typeof planTotals> & PlanState & { id: string }) | null };
/** The state of business development. It uses the company's own win rate once there are enough closed deals, never a guessed one. */
export function pipeline(deals: Deal[], today: string) {
  const closed = deals.filter((d) => d.stage === 'won' || d.stage === 'lost'), won = deals.filter((d) => d.stage === 'won'), open = deals.filter((d) => !closed.includes(d));
  const sum = (ds: Deal[]) => ({ count: ds.length, once: ds.reduce((n, d) => n + (d.plan?.once ?? 0), 0), monthly: ds.reduce((n, d) => n + (d.plan?.monthly ?? 0), 0) }), rate = closed.length >= 5 ? won.length / closed.length : null;
  const todo = open.flatMap((d) => d.nextDate && d.nextDate <= today ? [{ id: d.id, name: d.name, what: d.nextStep || 'Follow up', date: d.nextDate, late: d.nextDate < today }] : !d.nextStep ? [{ id: d.id, name: d.name, what: 'Choose a next step', date: '', late: false }] : d.plan?.status === 'accepted' ? [{ id: d.id, name: d.name, what: 'Plan accepted. Confirm the scope and mark it won.', date: '', late: false }] : []);
  const sources = [...Map.groupBy(deals.filter((d) => d.source), (d) => d.source)].map(([name, ds]) => ({ name, count: ds.length, won: ds.filter((d) => d.stage === 'won').length })).sort((a, b) => b.won - a.won || b.count - a.count);
  return { stages: (Object.keys(STAGES) as Stage[]).map((id) => ({ id, name: STAGES[id], ...sum(deals.filter((d) => d.stage === id)) })), open: sum(open), won: sum(won), winRate: rate, closed: closed.length, todo: todo.sort((a, b) => Number(b.late) - Number(a.late) || (a.date || '9').localeCompare(b.date || '9')), sources };
}
