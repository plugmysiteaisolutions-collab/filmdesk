import { z } from 'zod';
import { RunAsk } from './autopilot.ts';
import { type Brand, Film, type Scene, VisualType } from './schema.ts';

/** Stands in for a company's own picture, so a blueprint works in any workspace. */
const SITE = 'screen:site', APP = 'screen:app';
export const Blueprint = z.object({
  kind: z.literal('plug-studio-blueprint').default('plug-studio-blueprint'), edition: z.literal(1).default(1),
  name: z.string().trim().min(1, 'Give the blueprint a name').max(120), about: z.string().trim().max(400).default(''),
  film: Film, ask: RunAsk.omit({ name: true, start: true, blueprint: true }),
});
export type Blueprint = z.infer<typeof Blueprint>;

/** Keeps the script, pictures and settings. Uploaded files stay behind: a blueprint can be shared, a file may be private. */
export function toBlueprint(name: string, about: string, film: Film, ask: Blueprint['ask'], brand: Brand): Blueprint {
  const pin = (id: string) => (id === brand.screens.site ? SITE : id === brand.screens.app ? APP : '');
  return Blueprint.parse({ name, about, ask, film: { ...film, status: 'draft', scenes: film.scenes.map((s) => ({ ...s, assets: s.assets.map(pin).filter(Boolean), photo: s.photo ? pin(s.photo) || undefined : undefined })) } });
}
/** The film again, with this company's own pictures. */
export function fromBlueprint(b: Blueprint, brand: Brand, name: string, formats: string[]): Film {
  const own = (id: string) => (id === SITE ? brand.screens.site : id === APP ? brand.screens.app : '');
  return Film.parse({ ...b.film, title: name, status: 'draft', brief: { ...b.film.brief, formats }, scenes: b.film.scenes.map((s) => ({ ...s, photo: s.photo ? own(s.photo) || undefined : undefined, assets: s.assets.map(own).filter(Boolean) })) });
}

const s = (role: string, visual: Scene['visual'], tone: Scene['tone'], seconds: number, headline: string, sub = '', items: string[] = [], assets: string[] = []) => ({ role, visual: VisualType.parse(visual), tone, seconds, headline, sub, items, assets, voice: [headline.replaceAll('*', ''), sub].filter(Boolean).join(' ') });
/** The company film approved on 25 December 2026. New films are judged against this one. */
export const EVERY_SIZE: Blueprint = Blueprint.parse({
  name: 'Business solutions for every size', about: 'The whole company in 52 seconds, from a first sale to enterprise. The approved PlugMySite film.',
  ask: { size: 'small', solutions: ['website', 'concierge', 'payments', 'dashboard'] },
  film: { title: 'Business solutions for every size', brief: { structure: 'marketing-ad', goal: 'leads', seconds: 52, formats: ['reel'], topic: 'Business solutions for every size', action: 'Book a call' }, caption: 'Every big company started with one sale.\n\nWebsites, payments, software, marketing and AI, from one partner. We plan it, build it and run it with you.\n\nBook a call at plugmysite.com', hooks: ['Today it takes *a vendor for everything.*', 'Many locations? *One way of working.*'],
    scenes: [
      s('Hype', 'payment', 'dark', 4, 'Every big company started with *one sale.*', '', ['$24.00']),
      s('Credibility', 'tiles', 'light', 4.5, '18 industry dashboards. *One partner.*', '', ['HVAC', 'Real estate', 'Construction', 'Auto repair', 'Landscaping', 'Cleaning', 'Dental', 'Consulting', 'Excavation', 'HR', 'Accounting', 'Healthcare', 'Legal', 'Restaurants', 'Beauty', 'Education', 'Retail', 'Finance']),
      s('Bold claim', 'logo', 'dark', 4, 'Business solutions for *every size.*', 'From first sale to enterprise'),
      s('Premise', 'cards', 'light', 5, 'We plan it, build it and *run it with you.*', '', ['Choose | Tell us where the business needs to go', 'Set up | We build it around how you work', 'Go live | We stay to maintain and improve it']),
      s('Problem', 'clutter', 'dark', 4, 'Today it takes *a vendor for everything.*', '', ['Call web designer', 'Card reader??', 'Email platform', 'Booking app login', 'Who has the list?', 'Hire marketing']),
      s('Demo', 'website', 'light', 3.5, 'Get *found.*', 'Websites, search and social', [], [SITE]),
      s('Demo', 'chat', 'dark', 3.5, 'Win *the customer.*', 'AI answers, booking and quotes', ['Can you help my business this week?', 'Yes. Pick a time and we will call you.']),
      s('Demo', 'dashboard', 'light', 5, 'Run *the business.*', 'Real product, shown with sample data', ['Payments | Online and in store', 'Customers | Every lead followed up', 'Reports | One set of numbers'], [APP]),
      s('Demo', 'growth', 'dark', 4.5, 'Then grow *what works.*', '', ['First sale', 'Team', 'Locations', 'Enterprise']),
      s('Objections', 'hub', 'light', 4.5, 'Already have systems? *We connect to them.*', '', ['CRM', 'Email', 'Payments', 'Booking', 'Inventory', 'Reports']),
      s('Objections', 'network', 'dark', 4.5, 'Many locations? *One way of working.*', 'You own your data and accounts', ['North', 'South', 'East', 'West', 'Online']),
      s('Outro', 'logo', 'bold', 4.5, 'Plug in *your business.*', 'Book a call at plugmysite.com'),
    ].map((x, i) => ({ id: `s${i + 1}`, ...x })) },
});
