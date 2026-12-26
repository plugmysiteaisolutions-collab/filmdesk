import { type Brand, Brief, Film, Scene, type VisualType } from './schema.ts';
import { checkFilm } from './checks.ts';
import { FORMATS } from './formats.ts';
import { INDUSTRIES } from './industries.ts';
import { AREAS, type Area, type Size, solution, SOLUTIONS } from './solutions.ts';

/** What a film needs to know about the campaign it belongs to. */
export type AdAsk = { name: string; size: Size; solutions: string[]; offer: string; action: string; caption: string; length: 'full' | 'short'; formats: string[]; turn: number };

const plain = (s: string) => s.replaceAll('*', '');
/** Marks the end of a line, where the meaning usually lands. */
export const mark = (s: string) => { const w = plain(s).trim().split(/\s+/), n = Math.max(1, Math.floor(w.length / 2)); return w.length < 2 ? s : `${w.slice(0, -n).join(' ')} *${w.slice(-n).join(' ')}*`; };

type Line = [visual: VisualType, headline: string, items?: string[]];
/** The first line decides who keeps watching, so each area has its own, and repeat runs move to the next one. */
const HYPE: Record<Area, Line[]> = {
  found: [['search', 'Someone is looking for *what you sell.*', ['who can help near me']], ['website', 'Your website is *the first meeting.*']],
  seen: [['phones', 'They check your page *before they call.*'], ['search', 'They looked you up *before they called.*', ['is this company any good']]],
  win: [['chat', 'A customer just asked. *Who answers?*', ['Are you free this week?', 'Is anyone there?']], ['booking', 'They wanted Tuesday. *Nobody picked up.*', ['Tuesday 10:00']]],
  paid: [['payment', 'Every big company started with *one sale.*', ['$24.00']], ['chat', 'Invoice sent. *Still waiting.*', ['Did you get our invoice?', 'I will check and get back to you']]],
  run: [['growth', 'Growth should not mean *more chaos.*', ['First sale', 'Team', 'Locations', 'Enterprise']], ['booking', 'Two jobs. *Same time slot.*', ['Tuesday 10:00']]],
  grow: [['growth', 'Growth starts with *customers you have.*', ['First sale', 'Repeat', 'Referral', 'Regular']], ['phones', 'When did they last *hear from you?*']],
};
const DEMO: Record<Area, Line> = {
  found: ['website', 'Get *found.*'], seen: ['phones', 'Get *seen.*'], win: ['chat', 'Win *the customer.*', ['Can you help my business this week?', 'Yes. Pick a time and we will call you.']], paid: ['payment', 'Get *paid.*', ['$24.00']],
  run: ['dashboard', 'Run *the business.*', ['Payments | Online and in store', 'Customers | Every lead followed up', 'Reports | One set of numbers']], grow: ['growth', 'Then grow *what works.*', ['First sale', 'Team', 'Locations', 'Enterprise']],
};
const PROBLEM: Record<Size, string> = { starting: 'Right now it is *all on you.*', small: 'Today it takes *a vendor for everything.*', growing: 'More work. *More tools to juggle.*', multi: 'Every location does it *its own way.*', enterprise: 'Every team has *its own system.*' };
const NOTES: Record<Size, string[]> = { starting: ['Get a website', 'Card reader??', 'Open accounts', 'Find customers'], small: ['Call web designer', 'Card reader??', 'Email platform', 'Booking app login', 'Who has the list?'], growing: ['New hire logins', 'Which list is right?', 'Export again', 'Fix the website', 'Chase invoice'], multi: ['North uses paper', 'South has an app', 'Two price lists', 'Who has the report?'], enterprise: ['Merge the reports', 'Old system login', 'Ask IT again', 'Which number is right?'] };

/** Writes the launch ad: hype, credibility, bold claim, premise, problem, demo, objections, outro. Each area the campaign covers gets its own demo scene. */
export function adFilm(brand: Brand, ask: AdAsk): Film {
  const picked = ask.solutions.map(solution).filter((x) => !!x), first = picked[0]!, areas = [...new Set(picked.map((s) => s.area))].slice(0, 4), scenes: Scene[] = [], big = !['starting', 'small'].includes(ask.size), short = ask.length === 'short';
  const shot = (v: string) => (v === 'website' && brand.screens.site ? [brand.screens.site] : v === 'dashboard' && brand.screens.app ? [brand.screens.app] : []);
  const add = (role: string, visual: string, headline: string, seconds: number, sub = '', items: string[] = []) => { const last = scenes.at(-1)?.tone; scenes.push(Scene.parse({ id: `s${scenes.length + 1}`, role, visual, headline, sub, items, seconds, tone: last === 'dark' ? 'light' : 'dark', assets: shot(visual), voice: [plain(headline), sub].filter(Boolean).join(' ') })); };
  const all = [...HYPE[first.area], ...areas.slice(1).flatMap((a) => HYPE[a]), ...(areas.includes('paid') ? [] : [HYPE.paid[0]!])], shown = new Set<string>(areas.map((a) => DEMO[a][0])), fresh = all.filter((x) => !shown.has(x[0]));
  // An opening that uses the same picture as a demo later on would feel like a repeat.
  const openings = fresh.length ? fresh : all, open = openings[ask.turn % openings.length]!;
  const site = brand.website ? new URL(brand.website).hostname.replace(/^www\./, '') : '', action = ask.action || brand.action || 'Get in touch', fact = brand.proof[0] ?? '', own = brand.proof.find((p) => /\b(own|keep) your\b/i.test(p)) ?? '';

  add('Hype', open[0], open[1], 4, '', open[2]);
  if (fact && !short) {
    const trades = /industr/i.test(fact), names = trades ? INDUSTRIES.filter((i) => i.id !== 'other').map((i) => i.name.split(/ and |,/)[0]!) : [...picked, ...SOLUTIONS.filter((s) => s.sizes.includes(ask.size) && !picked.includes(s))].slice(0, 12).map((s) => s.name);
    add('Credibility', 'tiles', fact.length <= 40 ? `${fact}. *One partner.*` : mark(fact), 4.5, '', names);
  }
  add('Bold claim', 'logo', mark(first.outcome), 4, brand.name);
  if (!short) add('Premise', 'cards', 'We plan it, build it and *run it with you.*', 5, '', ['Choose | Tell us where the business needs to go', 'Set up | We build it around how you work', 'Go live | We stay to maintain and improve it']);
  add('Problem', 'clutter', PROBLEM[ask.size], 4, '', NOTES[ask.size]);
  for (const a of areas) {
    // The same picture twice in a row of demos looks like a mistake, so a repeat becomes cards.
    const [visual, headline, items] = DEMO[a], mine = picked.filter((s) => s.area === a), names = mine.map((s) => s.name), sub = visual === 'dashboard' && brand.screens.app && brand.screens.note ? brand.screens.note : names.slice(0, 3).join(', ').slice(0, 70);
    if (visual === open[0] && visual !== 'website' && mine.length > 1) add('Demo', 'cards', headline, 4.5, '', mine.slice(0, 3).map((s) => `${s.name} | ${s.outcome.replace(/\.$/, '')}`)); else add('Demo', visual, headline, visual === 'dashboard' ? 5 : 4, sub, items);
  }
  if (!short) {
    if (big) add('Objections', 'hub', 'Already have systems? *We connect to them.*', 4.5, '', ['CRM', 'Email', 'Payments', 'Booking', 'Inventory', 'Reports']);
    else add('Objections', 'cards', 'Not ready for all of it? *Start with one.*', 5, '', ['Pick one | Each part works on its own', 'See it work | Change direction at any point', 'Add the next | Only when you need it']);
    if (['multi', 'enterprise'].includes(ask.size)) add('Objections', 'network', 'Many locations? *One way of working.*', 4, own, ['North', 'South', 'East', 'West', 'Online']);
  }
  add('Outro', 'logo', brand.tagline || mark(`${action}.`), 4.5, [brand.tagline ? action : '', site].filter(Boolean).join(brand.tagline ? ' at ' : '')); scenes.at(-1)!.tone = 'bold';
  const seconds = Math.round(scenes.reduce((n, s) => n + s.seconds, 0));
  return Film.parse({ title: ask.name, scenes, brief: Brief.parse({ structure: 'marketing-ad', goal: 'leads', seconds, formats: ask.formats, topic: ask.name, offer: ask.offer, action }), hooks: all.filter((x) => x !== open).map((x) => x[1]).slice(0, 5), caption: ask.caption });
}

/** Fixes what has one right answer: reading time, stray stars, scenes missing their content, and length. Returns what it changed in plain words. */
export function tidyFilm(film: Film, brand: Brand): { film: Film; changed: string[]; left: string[] } {
  const words = (s: string) => plain(s).split(/\s+/).filter(Boolean).length, need = (s: Scene) => Math.ceil(Math.max(0.6 + (words(s.headline) + words(s.sub)) / 3.2, words(s.voice) / 2.6 - 0.3, 1.5) * 2) / 2; let longer = 0, swapped = 0, dropped = 0;
  let scenes = film.scenes.flatMap((s): Scene[] => {
    const n = { ...s }; if ((n.headline.split('*').length - 1) % 2) n.headline = plain(n.headline);
    if (n.visual === 'review' && (!n.items[0] || /paste the exact/i.test(n.items[0]))) { dropped++; return []; }
    if (n.visual === 'cards' && n.items.length > 4) n.items = n.items.slice(0, 4);
    if (((n.visual === 'footage' || n.visual === 'demo') && !n.assets.length) || (n.visual === 'cards' && n.items.length < 2) || (['payment', 'offer', 'stat', 'booking'].includes(n.visual) && !n.items[0])) { n.visual = 'words'; swapped++; }
    if (n.visual === 'tiles' && n.items.length < 4) { n.visual = n.items.length >= 2 ? 'cards' : 'words'; swapped++; }
    if (need(n) > n.seconds) { n.seconds = Math.min(20, need(n)); longer++; } return [n];
  });
  if (!scenes.length) scenes = film.scenes;
  // Too long for a chosen place: take time from scenes that have some to spare.
  const max = Math.min(...film.brief.formats.map((id) => FORMATS.find((f) => f.id === id)?.seconds[1] ?? 90)), total = () => scenes.reduce((n, s) => n + s.seconds, 0), before = total(); let moved = true;
  while (total() > max && moved) { moved = false; for (const s of scenes) if (total() > max && s.seconds - 0.5 >= Math.max(2.5, need(s))) { s.seconds -= 0.5; moved = true; } }
  const out = Film.parse({ ...film, scenes }), n = (k: number) => `${k} ${k === 1 ? 'scene' : 'scenes'}`;
  return { film: out, changed: [longer ? `Gave ${n(longer)} more reading time` : '', swapped ? `Changed the picture in ${n(swapped)} with missing content` : '', dropped ? `Removed ${n(dropped)} that needed a real review` : '', total() < before ? `Shortened the film to ${total()} seconds` : ''].filter(Boolean), left: checkFilm(out, brand).filter((c) => c.level === 'fix').map((c) => { const at = out.scenes.findIndex((s) => s.id === c.scene); return `${at >= 0 ? `Scene ${at + 1}: ` : ''}${c.text}`; }) };
}
export const areasOf = (ids: string[]) => [...new Set(ids.map(solution).filter((x) => !!x).map((s) => AREAS[s.area].name))];
