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
