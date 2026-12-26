import type { Brand } from './schema.ts';

/** The company's own profile, taken from plugmysite.com on 25 December 2026. `npm run workspace -- add PlugMySite` starts with it. */
export const PLUGMYSITE: Partial<Brand> & Pick<Brand, 'name'> = {
  name: 'PlugMySite', website: 'https://plugmysite.com', location: 'San Francisco, serving the United States', industry: 'professional',
  what: 'Payments, Websites, Business software, Marketing, AI assistants, Automation, Online booking, Integrations',
  audience: 'any business, from first sale to enterprise', voice: 'Plain, confident and helpful. Speak to owners and to leadership teams.',
  offer: 'Free payments setup and a 14-day free trial for new customers', action: 'Book a call', tagline: 'Plug in *your business.*',
  proof: ['18 industry dashboards', 'Plans from $5.99 a month', '14-day free trial for new customers', 'Free payments setup, standard processing fees apply', 'Most add-ons go live in 2 to 5 days', 'You own your data and accounts', 'Based in San Francisco, serving businesses across the United States'],
  avoid: 'Do not promise search rankings, approval for payments, or income.',
};

/** PlugMySite's own film, told as two story loops: stakes, a big question, a head fake, a re-hook. The people in it are made up. */
const beat = (id: string, role: string, visual: string, headline: string, seconds: number, items: string[] = [], sub = '') => ({ id, role, visual, headline, seconds, items, sub, tone: 'dark' });
export const PLUGMYSITE_LOOP = {
  title: 'Who gets the job?', style: 'loop', brief: { structure: 'problem-solution', goal: 'launch', seconds: 25, formats: ['reel'], topic: 'PlugMySite', action: 'Book a call' },
  scenes: [
    beat('stakes', 'Stakes', 'chat', 'Her sink is leaking. *Guests at six.*', 3.5, ['Can anyone come today?', 'No reply yet'], 'A made-up story'),
    beat('question', 'Big question', 'search', 'Three plumbers. *Who gets the job?*', 3.5, ['plumber near me today']),
    beat('fake', 'Head fake', 'words', 'The cheapest one? *No.*', 2.5),
    beat('turn', 'Head fake', 'booking', 'The one she could *book right now.*', 4, ['Today 3:00']),
    beat('rehook', 'Re-hook', 'words', 'Booked. But *did he get paid?*', 3),
    beat('paid', 'Re-hook', 'payment', 'Paid *before he left.*', 3.5, ['$180.00']),
    beat('end', 'Outro', 'logo', 'Plug in *your business.*', 4, [], 'plugmysite.com'),
  ],
  hooks: ['Her sink is leaking. *Guests at six.*', 'He missed one call. *She booked someone else.*', 'Two shops, same street. *One is full.*'],
  caption: 'Who gets the job? Usually whoever can be booked right now. PlugMySite gives your business online booking and payments. plugmysite.com',
};
