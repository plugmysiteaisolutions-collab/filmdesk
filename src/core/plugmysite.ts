import type { Brand } from './schema.ts';

/** The company's own profile, taken from plugmysite.com on 26 December 2026, after its new look. `npm run workspace -- add PlugMySite` starts with it. */
export const PLUGMYSITE: Partial<Brand> & Pick<Brand, 'name'> = {
  name: 'PlugMySite', website: 'https://plugmysite.com', location: 'San Francisco, serving the United States', industry: 'professional',
  what: 'Payments, Websites, Business software, Marketing, AI assistants, Automation, Online booking, Integrations',
  audience: 'any business, from first sale to enterprise', voice: 'Plain, confident and helpful. Speak to owners and to leadership teams.',
  offer: 'Free payments setup and a 14-day free trial for new customers', action: 'Book a call', tagline: 'Plug in *your business.*',
  proof: ['18 industry dashboards', 'Plans from $5.99 a month', '14-day free trial for new customers', 'Free payments setup, standard processing fees apply', 'Most add-ons go live in 2 to 5 days', 'You own your data and accounts', 'Based in San Francisco, serving businesses across the United States'],
  colors: { ink: '#171821', paper: '#ffffff', primary: '#e42c0c', accent: '#ff5a3d' },
  avoid: 'Do not promise search rankings, approval for payments, or income.',
};

/** PlugMySite's own films, each told as a story loop: stakes, a big question, a head fake, a re-hook. The people in them are made up. */
const beat = (id: string, role: string, visual: string, tone: string, headline: string, seconds: number, items: string[] = [], sub = '') => ({ id, role, visual, tone, headline, seconds, items, sub });
const story = (title: string, scenes: ReturnType<typeof beat>[], caption: string) => ({ title, style: 'studio', brief: { structure: 'problem-solution', goal: 'launch', seconds: 25, formats: ['reel'], topic: 'PlugMySite', action: 'Book a call' }, scenes, caption: `${caption} plugmysite.com` });
export const PLUGMYSITE_STORIES = [
  story('Who gets the job?', [
    beat('stakes', 'Stakes', 'chat', 'dark', 'Her sink is leaking. *Guests at six.*', 3.5, ['Can anyone come today?', 'No reply yet'], 'A made-up story'),
    beat('question', 'Big question', 'search', 'light', 'Three plumbers. *Who gets the job?*', 3.5, ['plumber near me today']),
    beat('fake', 'Head fake', 'offer', 'dark', 'The cheapest one? *No.*', 3, ['$49', 'Next opening: Monday', 'The cheapest quote']),
    beat('turn', 'Head fake', 'booking', 'light', 'The one she could *book right now.*', 4, ['Today 3:00', 'Book a repair']),
    beat('rehook', 'Re-hook', 'desk', 'dark', 'Booked. But *did he get paid?*', 3.5),
    beat('paid', 'Re-hook', 'payment', 'light', 'Paid *before he left.*', 3.5, ['$180.00']),
    beat('end', 'Outro', 'logo', 'bold', 'Plug in *your business.*', 4, [], 'plugmysite.com'),
  ], 'Who gets the job? Usually whoever can be booked right now. PlugMySite gives your business online booking and payments.'),
  story('Table for six', [
    beat('stakes', 'Stakes', 'chat', 'dark', 'Six friends. *No table.*', 3.5, ['Table for six tonight?', 'No reply yet'], 'A made-up story'),
    beat('question', 'Big question', 'search', 'light', 'Three places. *Who gets them?*', 3.5, ['dinner for six tonight']),
    beat('fake', 'Head fake', 'offer', 'dark', 'The famous one? *Full.*', 3, ['Full', 'Try next month', 'The famous place']),
    beat('turn', 'Head fake', 'booking', 'light', 'The one that *answers first.*', 4, ['Tonight 7:30', 'Book a table']),
    beat('paid', 'Re-hook', 'payment', 'dark', 'Dinner done. *Paid at the table.*', 3.5, ['$214.00']),
    beat('again', 'Re-hook', 'phones', 'light', 'Then they *tell their friends.*', 3.5),
    beat('end', 'Outro', 'logo', 'bold', 'Plug in *your restaurant.*', 4, [], 'plugmysite.com'),
  ], 'Six friends will not wait for a reply. PlugMySite gives your restaurant booking, payments and posts in one place.'),
  story('Due by Friday', [
    beat('stakes', 'Stakes', 'chat', 'dark', 'The gift is due Friday. *Still nothing.*', 3.5, ['Can it be here by Friday?', 'No reply yet'], 'A made-up story'),
    beat('question', 'Big question', 'search', 'light', 'Who can have it *ready in time?*', 3.5, ['gift shop near me']),
    beat('fake', 'Head fake', 'offer', 'dark', 'The big store? *Too late.*', 3, ['Next week', 'Earliest delivery', 'The big store']),
    beat('turn', 'Head fake', 'booking', 'light', 'The shop that *has it ready.*', 4, ['Thursday 5:00', 'Pick up in store']),
    beat('paid', 'Re-hook', 'payment', 'dark', 'Paid *in one tap.*', 3.5, ['$38.00']),
    beat('again', 'Re-hook', 'phones', 'light', 'Next time, *she comes to you first.*', 3.5),
    beat('end', 'Outro', 'logo', 'bold', 'Plug in *your shop.*', 4, [], 'plugmysite.com'),
  ], 'The shop that has it ready makes the sale. PlugMySite gives your shop booking, payments and posts in one place.'),
  story('Nobody owns it', [
    beat('stakes', 'Stakes', 'network', 'dark', 'Four sites. One deadline. *Nobody owns it.*', 4, ['North', 'South', 'East', 'West'], 'A made-up story'),
    beat('question', 'Big question', 'clutter', 'light', 'Four suppliers. *Who do you call?*', 3.5, ['Web agency', 'Card processor', 'CRM support', 'IT vendor']),
    beat('fake', 'Head fake', 'offer', 'dark', 'A fifth supplier? *No.*', 3, ['Quote', 'Ready in six weeks', 'Supplier no. 5']),
    beat('turn', 'Head fake', 'hub', 'light', 'One partner for *the whole job.*', 4, ['Website', 'Payments', 'Booking', 'CRM', 'Reports', 'Support']),
    beat('again', 'Re-hook', 'growth', 'dark', 'Fixed. *Now open the next one.*', 4, ['First site', 'Two', 'Four', 'Next']),
    beat('end', 'Outro', 'logo', 'bold', 'Plug in *your company.*', 4, [], 'Book a call at plugmysite.com'),
  ], 'Four suppliers and nobody to call. PlugMySite plans it, builds it and runs it with you.'),
];
