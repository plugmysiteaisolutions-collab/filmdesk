import { z } from 'zod';
import { industry } from './industries.ts';
import type { Brand } from './schema.ts';
import { AREAS, SIZES, solution } from './solutions.ts';
import { SizeId } from './growth.ts';

const line = (n: number) => z.string().trim().max(n);
export const CampaignAsk = z.object({ name: line(120).default(''), size: SizeId.default('small'), industry: line(60).default('other'), solutions: z.array(z.string()).min(1, 'Pick at least one solution').max(6), goal: line(300).default(''), offer: line(300).default('') });
export type CampaignAsk = z.infer<typeof CampaignAsk>;
/** Everything needed to take one offer to one kind of customer. */
export const Campaign = z.object({
  ask: CampaignAsk, name: line(120).min(1), message: line(300),
  page: z.object({ headline: line(120), intro: line(400), points: z.array(line(240)).max(6), action: line(80) }),
  emails: z.array(z.object({ subject: line(120), body: line(2500), day: z.number().int().min(0).max(60) })).max(5),
  posts: z.array(line(1500)).max(6), ads: z.array(z.object({ headline: line(60), text: line(200) })).max(5), call: z.array(line(400)).max(8), filmId: z.string().default(''),
});
export type Campaign = z.infer<typeof Campaign>;

export function draftCampaign(brand: Brand, ask: CampaignAsk): Campaign {
  const picked = ask.solutions.map(solution).filter((x) => !!x), first = picked[0]!, trade = industry(ask.industry), known = ask.industry !== 'other', big = ['multi', 'enterprise'].includes(ask.size);
  const who = known ? `${trade.name.toLowerCase()} ${big ? 'organizations' : 'businesses'}` : { starting: 'new businesses', small: 'small businesses', growing: 'growing companies', multi: 'multi-location companies', enterprise: 'enterprise teams' }[ask.size];
  const action = brand.action || 'Book a call', offer = ask.offer || brand.offer, area = AREAS[first.area].name, names = picked.map((s) => s.name), list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!;
  const site = brand.website ? `\n\n${brand.website}` : '', sign = `\n\n${brand.name}${site}`;
  return Campaign.parse({
    ask, name: ask.name || `${area} for ${who}`, message: first.outcome,
    page: { headline: first.outcome.replace(/\.$/, ''), intro: `${brand.name} sets up ${list} for ${who}, and stays to keep it working.`.slice(0, 400), points: picked.map((s) => `${s.name}: ${s.what}`.slice(0, 240)), action },
    emails: [
      { day: 0, subject: `${area} at your ${known ? 'business' : 'company'}`, body: `Hi {first name},\n\nA question we ask ${who}: is this working the way you want today? ${first.outcome}\n\nThat is what ${first.name} is for. ${first.what}\n\nWould a short call this week be useful?${sign}` },
      { day: 3, subject: `How ${first.name} would work for you`, body: `Hi {first name},\n\nHere is what we would set up:\n\n${picked.map((s) => `- ${s.name}. ${s.what}`).join('\n')}\n\nEach part works on its own, so you can start with one.${offer ? `\n\n${offer}` : ''}\n\n${action}.${sign}` },
      { day: 8, subject: 'Should I close this for now?', body: `Hi {first name},\n\nI do not want to fill your inbox. If ${area.toLowerCase()} is not a priority right now, tell me and I will stop.\n\nIf it is, reply with a good time and I will bring a short plan.${sign}` },
    ],
    posts: [`${first.outcome}\n\n${first.what}\n\n${action}.`, ...picked.slice(1, 3).map((s) => `${s.outcome}\n\n${s.name}: ${s.what}\n\n${action}.`), `A question for ${who}: what takes up time every week that software should be doing?\n\nTell us below.`],
    ads: picked.slice(0, 3).map((s) => ({ headline: s.name.slice(0, 40), text: `${s.outcome} ${action}.`.slice(0, 200) })),
    call: [`Open: "What made you take this call?" Then listen.`, `Ask: "How do you handle ${area.toLowerCase()} today, and who does it?"`, big ? 'Ask: "Which systems must this work with, and who signs off?"' : 'Ask: "What does it cost you when that goes wrong?"', `Show: ${list}. Show the part they asked about, not everything.`, 'If they worry about price: start with one step and agree the scope first.', `Close: "Shall I send a one-page plan, and talk on a day that suits you?"`],
  });
}
export const sizeName = (id: keyof typeof SIZES) => SIZES[id].name;
