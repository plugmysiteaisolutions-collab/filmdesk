import { Brief, type Brand, type Film, type Post, type Scene } from './schema.ts';
import { industry } from './industries.ts';
import { structure } from './structures.ts';

const plain = (s: string) => s.replaceAll('*', '');
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}`);
/** Marks inside a filled value would break the marks around it, so only a whole-line value keeps its own. */
function fill(text: string, values: Record<string, string>) {
  const whole = /^\{(\w+)\}$/.exec(text);
  if (whole) return values[whole[1]!] ?? '';
  return text.replace(/\{(\w+)\}/g, (_, key: string) => plain(values[key] ?? '')).replace(/,\s*$/, '').replace(/^\s*,\s*/, '').trim();
}

export function values(brand: Brand, brief: Brief) {
  const trade = industry(brand.industry);
  const named = brand.what.split(/[,;\n]|\band\b/).map((s) => s.trim().replace(/\.$/, '')).filter((s) => s.length > 1 && s.length <= 34);
  // One named service leads, and the trade's usual ones fill the rest.
  const services = named.length >= 2 ? named : [...named, ...trade.services].slice(0, Math.max(3, trade.services.length));
  return {
    services,
    map: {
      name: brand.name, location: brand.location, audience: brand.audience ? clip(brand.audience, 40) : 'you',
      what: clip(brand.what, 90) || trade.services.join(', '), pain: trade.pain, benefit: trade.benefit, doubt: trade.doubt, answer: trade.answer,
      proof: brand.proof[0] ?? trade.benefit, offer: brief.offer || brand.offer || 'Ask about our current offer',
      action: brief.action || brand.action || 'Get in touch', topic: brief.topic || trade.ideas[0]!,
      search: clip(`${named.length || trade.id !== 'other' ? services[0]!.toLowerCase() : 'someone good'} near me`, 40),
    } as Record<string, string>,
  };
}

/** Writes a complete first draft without any AI, so the product works before a model is connected. */
export function draftFilm(brand: Brand, brief: Brief): Film {
  const plan = structure(brief.structure), { services, map } = values(brand, brief);
  const total = plan.beats.reduce((n, b) => n + b.weight, 0);
  const scenes = plan.beats.map((beat, n): Scene => {
    const limit = beat.visual === 'dashboard' ? 3 : beat.visual === 'cards' ? 4 : 12;
    const items = (beat.items ?? []).flatMap((x) => (x === '{services}' ? services.slice(0, limit) : [fill(x, map)])).filter(Boolean);
    let visual = beat.visual;
    if (visual === 'tiles' && items.length < 4) visual = 'cards';
    const headline = clip(fill(beat.headline, map), 140), sub = clip(fill(beat.sub ?? '', map), 160);
    return {
      id: `s${n + 1}`, role: beat.role, headline, sub, voice: [plain(headline), sub].filter(Boolean).join(' '),
      seconds: Math.max(1, Math.round((brief.seconds * beat.weight * 2) / total) / 2), visual, items: items.map((s) => clip(s, 160)), from: 0, assets: [visual === 'website' ? brand.screens.site : visual === 'dashboard' ? brand.screens.app : ''].filter(Boolean), tone: beat.tone,
    };
  });
  // People decide in the first seconds, so a long opening gives its extra time to the rest of the film.
  const first = scenes[0]!, spare = first.seconds - 5, rest = scenes.slice(1);
  if (spare > 0 && rest.length) { first.seconds = 5; for (let k = 0; k < spare * 2; k++) rest[k % rest.length]!.seconds += 0.5; }
  const trade = industry(brand.industry);
  return {
    title: `${plan.name}: ${clip(brief.topic || brand.name, 70)}`, brief, scenes, hooks: trade.ideas.slice(0, 3),
    caption: [plain(scenes[0]!.headline), brief.topic, map.action, brand.website].filter(Boolean).join('\n\n'), hashtags: [], status: 'draft', style: 'studio', ownColors: false, workflow: '', narrator: '', accent: '',
  };
}

const CHANNEL_FORMAT: Record<Post['channel'], string> = {
  x: 'x', instagram: 'reel', tiktok: 'tiktok', youtube: 'short', facebook: 'feed', linkedin: 'linkedin', google: 'google', website: 'website', email: 'square', whatsapp: 'story', 'in-store': 'screen',
};
export const formatFor = (c: Post['channel']) => CHANNEL_FORMAT[c];

export type PlanItem = { date: string; channel: Post['channel']; structure: string; title: string; why: string };
const MIX: Array<[structure: string, why: string]> = [
  ['how-to', 'Useful tips earn saves and trust.'], ['problem-solution', 'Speaks to people who need you now.'], ['faq', 'Removes a doubt that stops people buying.'],
  ['before-after', 'Proof people can see.'], ['offer', 'One clear reason to act.'], ['myth', 'Shows you know your trade.'], ['customer-story', 'Someone like them, in their own words.'], ['founder', 'People buy from people.'],
];
const TITLES: Record<string, string> = { 'problem-solution': '{pain}', faq: '{doubt}', 'before-after': 'Before and after: {service}', offer: '{offer}', 'customer-story': 'What a customer said about {service}', founder: 'Why we started {name}' };
/** A posting plan: mostly helpful videos, some proof, and an offer no more than about one post in four. */
export function draftPlan(brand: Brand, opts: { start: string; weeks: number; perWeek: number; channels: Post['channel'][] }): PlanItem[] {
  const trade = industry(brand.industry), { services, map } = values(brand, Brief.parse({})), out: PlanItem[] = [], start = new Date(`${opts.start}T00:00:00Z`);
  const n = opts.weeks * opts.perWeek;
  for (let k = 0; k < n; k++) {
    const day = new Date(start); day.setUTCDate(start.getUTCDate() + Math.floor((k * 7) / opts.perWeek));
    const month = day.getUTCMonth() + 1, season = trade.busy[month];
    const useSeason = !!season && k % 5 === 4;
    const [id, why] = useSeason ? ['seasonal', 'This is a busy time for your trade.'] as const : MIX[k % MIX.length]!;
    const idea = trade.ideas[Math.floor(k / 2) % trade.ideas.length]!;
    out.push({ date: day.toISOString().slice(0, 10), channel: opts.channels[k % opts.channels.length]!, structure: id, why,
      title: useSeason ? season : TITLES[id] ? clip(fill(TITLES[id], { ...map, service: services[k % services.length]! }), 160).replaceAll('*', '') : idea });
  }
  return out;
}
