import { z } from 'zod';

/**
 * Getting seen where people already are: find a post worth answering, write one good answer, post it yourself, follow up.
 * Nothing here sends anything. X only lets tools answer people who asked for it, and most groups remove dropped links.
 */
export const PLACES = {
  x: { name: 'X', max: 280, rule: 'Post each reply yourself, and never the same one twice. X treats copied replies as spam.' },
  linkedin: { name: 'LinkedIn', max: 1250, rule: 'Answer in the comment first. Put a link in only when someone asks for one.' },
  reddit: { name: 'Reddit', max: 10_000, rule: 'Every group has its own rules, and many ban links to your own business. Read them before you post.' },
  instagram: { name: 'Instagram', max: 2200, rule: 'Links in comments cannot be tapped. Say something useful and let people visit your profile.' },
  threads: { name: 'Threads', max: 500, rule: 'Keep it short, and answer the way you would talk.' },
  facebook: { name: 'Facebook', max: 8000, rule: 'Local groups often have one day a week for businesses. Check the pinned post.' },
  hackernews: { name: 'Hacker News', max: 5000, rule: 'Say that you work on it. Plain facts do well here, and advertising does not.' },
  youtube: { name: 'YouTube', max: 5000, rule: 'Comments with links are often hidden. Answer without one.' },
  other: { name: 'Somewhere else', max: 5000, rule: 'Read the rules of the place before you post.' },
} as const;
export type Place = keyof typeof PLACES;
const HOSTS: Array<[RegExp, Place]> = [[/(^|\.)(x|twitter)\.com$/, 'x'], [/(^|\.)linkedin\.com$/, 'linkedin'], [/(^|\.)(reddit\.com|redd\.it)$/, 'reddit'], [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)threads\.(com|net)$/, 'threads'], [/(^|\.)(facebook\.com|fb\.com)$/, 'facebook'], [/^news\.ycombinator\.com$/, 'hackernews'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube']];
export function placeOf(url: string): Place { try { const h = new URL(url).hostname.toLowerCase(); return HOSTS.find(([re]) => re.test(h))?.[1] ?? 'other'; } catch { return 'other'; } }

const line = (max: number) => z.string().trim().max(max), web = z.url({ protocol: /^https?$/ }).max(600);
/** What to look for. Kept apart from the company details, because people rarely ask in the words a business uses. */
export const Finder = z.object({ sell: line(60).default(''), who: line(60).default(''), town: line(60).default(''), link: z.union([z.literal(''), web]).default('') });
export type Finder = z.infer<typeof Finder>;

export const STATES = { todo: 'To answer', sent: 'Answered', talking: 'Talking', won: 'Customer', closed: 'Closed' } as const;
export const Spot = z.object({
  url: web, who: line(80).default(''), said: line(1500).default(''), reply: z.string().max(10_000).default(''), state: z.enum(Object.keys(STATES) as [keyof typeof STATES, ...(keyof typeof STATES)[]]).default('todo'),
  /** The day the reply went up, and the day to look again. */ sent: z.union([z.literal(''), z.iso.date()]).default(''), again: z.union([z.literal(''), z.iso.date()]).default(''), note: line(500).default(''),
});
export type Spot = z.infer<typeof Spot>;

export type Search = { place: Place; name: string; why: string; url: string };
const go = (base: string, q: Record<string, string>) => `${base}?${new URLSearchParams(q)}`, said = (x: string) => `"${x.replaceAll('"', '')}"`;
/** Searches that open in the site itself, newest first. The words people use when they want to buy come before the popular posts. */
export function searches(f: Finder): Search[] {
  const sell = f.sell.trim(), who = f.who.trim(), town = f.town.trim(); if (!sell) return [];
  const asks = '("recommend" OR "looking for" OR "anyone know" OR "who does")', here = town ? ` ${said(town)}` : '';
  return [
    { place: 'x', name: 'People asking for it now', why: 'They want to buy, so answer these first.', url: go('https://x.com/search', { q: `${said(sell)} ${asks}${here} -filter:links -filter:retweets`, f: 'live' }) },
    { place: 'reddit', name: 'Questions this week', why: 'Long questions with room for a real answer.', url: go('https://www.reddit.com/search/', { q: `${said(sell)} (recommend OR "looking for" OR help)${here}`, sort: 'new', t: 'week' }) },
    { place: 'linkedin', name: 'Posts from the last day', why: 'Owners and managers ask here under their own names.', url: go('https://www.linkedin.com/search/results/content/', { keywords: `looking for ${sell}${town ? ` ${town}` : ''}`, datePosted: '"past-24h"', sortBy: '"date_posted"' }) },
    { place: 'threads', name: 'Recent questions', why: 'Smaller, and people often answer back.', url: go('https://www.threads.com/search', { q: `${sell} recommendations${town ? ` ${town}` : ''}`, filter: 'recent' }) },
    ...(town ? [{ place: 'facebook' as const, name: `Groups in ${town}`, why: 'Join two or three. This is where neighbors ask for names.', url: go('https://www.facebook.com/search/groups/', { q: `${town} recommendations` }) }] : []),
    { place: 'x', name: `Popular posts${who ? ` for ${who}` : ' about this'}`, why: 'Many people read the replies. Come early, and add something the post left out.', url: go('https://x.com/search', { q: `${who ? said(who) : said(sell)} min_faves:100 -filter:replies`, f: 'live' }) },
    { place: 'x', name: 'People fed up with it', why: 'Help with the problem first. Do not sell in the first reply.', url: go('https://x.com/search', { q: `${said(sell)} ("hate" OR "tired of" OR "waste of money" OR "too expensive") -filter:links -filter:retweets`, f: 'live' }) },
    { place: 'hackernews', name: 'Talk among startups', why: 'Good when you sell to founders or developers.', url: go('https://hn.algolia.com/', { dateRange: 'pastWeek', type: 'all', sort: 'byDate', query: sell }) },
  ];
}

/** Your page with the place in the address, so visits from replies can be told apart in your website's own statistics. */
export function tagged(link: string, place: Place): string {
  try { const u = new URL(link); u.searchParams.set('utm_source', place); u.searchParams.set('utm_medium', 'reply'); return u.href; } catch { return ''; }
}
const LINK = /https?:\/\/\S+|\b[a-z0-9-]+\.(?:com|co|io|net|org|app|ai|dev|shop|store)\b(?:\/\S*)?/gi;
const ASKED = /\?|\brecommend|\blooking for\b|\banyone (?:know|use|have)|\bwho (?:does|can|do you)\b|\bneed (?:a|an|some|someone|help)\b|\bsuggest/i;
const OWN = /\b(?:i|we)(?:'m| am|'re| are)? (?:run|own|make|made|build|built|work|do|sell|started|founded|offer)|\b(?:my|our) (?:own |small )?(?:business|company|shop|studio|team|tool|app|site|website|product|agency|page)\b|\bdisclosure\b|\bfounder\b|\bfull disclosure\b/i;
const words = (x: string) => new Set(x.toLowerCase().replace(LINK, ' ').match(/[\p{L}\p{N}']{3,}/gu) ?? []);
/** How much two replies share, from 0 to 1. */
export function alike(a: string, b: string): number { const x = words(a), y = words(b); if (x.size < 4 || y.size < 4) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.min(x.size, y.size); }
/** X counts every link as 23 characters. */
export const lengthOn = (place: Place, text: string) => (place === 'x' ? [...text.replace(/https?:\/\/\S+/g, 'x'.repeat(23))].length : [...text].length);

/** A day of real answers by one person. More than this starts to look like a machine. */
export const DAY_MOST = 15;
/** What would get a reply hidden, removed or ignored. `stop` ones break a rule of the place. */
export function replyNotes(spot: Pick<Spot, 'url' | 'said' | 'reply'>, others: Pick<Spot, 'reply'>[], today = 0): { stop: boolean; text: string }[] {
  const place = placeOf(spot.url), { name, max } = PLACES[place], text = spot.reply.trim(), links = text.match(LINK) ?? [], out: { stop: boolean; text: string }[] = []; if (!text) return out;
  const say = (stop: boolean, t: string) => out.push({ stop, text: t }), n = lengthOn(place, text);
  if (n > max) say(true, `This is ${n} characters. ${name} takes ${max}${place === 'x' ? ' on a free account' : ''}.`);
  if (/_{3,}/.test(text)) say(true, 'Fill in the blanks first.');
  if (others.some((o) => alike(o.reply, text) > 0.7)) say(true, 'This is almost the same as another reply of yours. Write this one for this person.');
  if (links.length > 1) say(false, 'One link is enough.');
  if (links.length && !ASKED.test(spot.said)) say(false, 'They did not ask for anything, so a link here can look like spam. Try it without one.');
  if (links.length && !OWN.test(text)) say(false, 'Say that it is your business. People trust it more, and many places require it.');
  if (links.length && ['instagram', 'youtube'].includes(place)) say(false, PLACES[place].rule);
  if (/(?:^|\s)#\w/.test(text)) say(false, 'Leave out the hashtags. They make a reply look like an advert.');
  if (today >= DAY_MOST) say(false, `You have answered ${today} posts today. Carry on tomorrow, so your account does not look automatic.`);
  return out;
}

/** Three shapes to start from. The blanks are for what only the owner knows, and a reply with a blank left in it cannot go out. */
export function starters(f: Finder, place: Place): { name: string; text: string }[] {
  const link = f.link ? ` ${tagged(f.link, place)}` : '', sell = f.sell.trim() || 'this';
  return [
    { name: 'Answer first', text: `The thing that helped most: ___. If you only do one thing this week, do ___.` },
    { name: 'From experience', text: `We see this a lot with ${f.who.trim() || 'our customers'}. It usually comes down to ___. What have you tried so far?` },
    { name: 'They asked for a name', text: `I run a business that does ${sell}${f.town.trim() ? ` in ${f.town.trim()}` : ''}, so I am biased. We are a good fit if you ___, and not if you ___.${link}` },
  ];
}
/** Opens the answer box on X with the words in it. Everywhere else has no such address, so the words are copied and the post is opened. */
export function answerAt(url: string, text: string): { url: string; filled: boolean } {
  const id = placeOf(url) === 'x' ? /\/status(?:es)?\/(\d{5,25})/.exec(url)?.[1] : undefined;
  return id ? { url: go('https://x.com/intent/post', { in_reply_to: id, text }), filled: true } : { url, filled: false };
}
/** What to do next, oldest first. */
export const due = <T extends Pick<Spot, 'state' | 'again'>>(spots: T[], today: string) => spots.filter((s) => s.again && s.again <= today && (s.state === 'sent' || s.state === 'talking')).sort((a, b) => a.again.localeCompare(b.again));
