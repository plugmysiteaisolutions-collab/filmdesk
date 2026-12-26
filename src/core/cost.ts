import { z } from 'zod';
import type { Package } from './shop.ts';

/** What the owner pays. Every number can be changed under Site and prices. */
export const Costs = z.object({
  /** One hour of a 4-core server without a graphics card. */ serverHour: z.number().min(0).max(100).default(0.15),
  feePercent: z.number().min(0).max(20).default(2.9), feeFixed: z.number().min(0).max(5).default(0.3),
  /** A person reviews every film. */ reviewMinutes: z.number().min(0).max(600).default(20), personHour: z.number().min(0).max(1000).default(40),
  /** AI writing stops for the month once it has cost this much. */ aiCap: z.number().min(0).max(1e5).default(25),
});
export type Costs = z.infer<typeof Costs>;

/** Seconds of computer time for one frame, measured on a 4-core server. */
const FRAME = { motion: 0.25, final: 2.7, '4k': 12 };
export const cents = (n: number) => Math.round(n * 100) / 100;
/** Hours of rendering for a package, with its storyboard. */
export function renderHours(p: Pick<Package, 'look' | 'quality' | 'full'>, videos: number) {
  const frames = (p.full ? 40 : 20) * 24, each = p.look === 'motion' ? FRAME.motion : FRAME[p.quality]; return (frames * each * videos + 240) / 3600;
}
export type Cost = { render: number; ai: number; fee: number; person: number; total: number; keep: number; hours: number };
/** What a film costs to make and what is left of its price. */
export function filmCost(c: Costs, price: number, hours: number, ai = 0): Cost {
  const render = cents(hours * c.serverHour), fee = price ? cents((price * c.feePercent) / 100 + c.feeFixed) : 0, person = cents((c.reviewMinutes / 60) * c.personHour), total = cents(render + ai + fee + person); return { render, ai: cents(ai), fee, person, total, keep: cents(price - total), hours };
}

/** Dollars for a million tokens, from the providers' price lists in December 2026. */
const PRICES: Array<[RegExp, input: number, output: number]> = [[/fable-5-2/, 8, 40], [/fable/, 10, 50], [/opus-5-[56]/, 4, 20], [/opus/, 5, 25], [/sonnet-5/, 2, 10], [/sonnet/, 3, 15], [/haiku-5/, 0.5, 2.5], [/haiku/, 1, 5]];
/** An unknown model counts at a high price, so the monthly cap is never too generous. */
export function tokenCost(model: string, input: number, output: number) { const [, i, o] = PRICES.find(([re]) => re.test(model)) ?? [null, 10, 50]; return (input * i + output * o) / 1e6; }
