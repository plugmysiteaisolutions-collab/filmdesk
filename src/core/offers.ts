/**
 * What PlugMySite sells today, read from plugmysite.com/services and /pricing on 28 December 2026. Only what those pages list is here.
 * Prices show only where the site gives one. Change this file when the site changes.
 */
export type Offer = { id: string; name: string; what: string; path: string; /** A month, in dollars. */ monthly?: number; has?: string[] };
export const PLANS: Offer[] = [
  { id: 'counter', name: 'Plug Counter', what: 'For one counter.', path: '/start-trial?plan=dashboard', monthly: 5.99, has: ['Point of sale', 'Card payments', 'One industry dashboard'] },
  { id: 'crew', name: 'Plug Crew', what: 'For a small team.', path: '/start-trial?plan=all', monthly: 49, has: ['Up to 3 users', 'Up to 3 dashboards', 'Hosting', 'AI reports and tax tools'] },
  { id: 'growth', name: 'Plug Growth', what: 'For a growing business.', path: '/start-trial?plan=enterprise', monthly: 149, has: ['Up to 10 users', 'Every industry dashboard', '3 build requests a month'] },
];
export const BUILDS: (Offer & { need: string })[] = [
  { id: 'ai_concierge', need: 'Answer people', name: 'AI concierge', what: 'Answers questions on your website and collects leads.', path: '/services/ai_concierge' },
  { id: 'live_chat', need: 'Answer people', name: 'Live chat', what: 'Chat with visitors, and hand over to a person.', path: '/services/live_chat' },
  { id: 'ai_lead_qualifier', need: 'Answer people', name: 'AI lead qualifier', what: 'Sends you the serious inquiries first.', path: '/services/ai_lead_qualifier' },
  { id: 'smart_forms', need: 'Answer people', name: 'Smart forms', what: 'Forms in steps, with file uploads.', path: '/services/smart_forms' },
  { id: 'seo_booster', need: 'Get found', name: 'Google visibility booster', what: 'Fixes what holds your pages back in search.', path: '/services/seo_booster' },
  { id: 'seo_blog_engine', need: 'Get found', name: 'SEO blog engine', what: 'Articles written and published for you.', path: '/services/seo_blog_engine' },
  { id: 'email_marketing', need: 'Bring them back', name: 'Email marketing', what: 'Sign-up forms and follow-up emails.', path: '/services/email_marketing' },
  { id: 'sms_notifications', need: 'Bring them back', name: 'Text messages', what: 'Order updates and reminders by text.', path: '/services/sms_notifications' },
  { id: 'subscription_billing', need: 'Bring them back', name: 'Subscription billing', what: 'Monthly or yearly plans for your customers.', path: '/services/subscription_billing' },
  { id: 'kpi_dashboard', need: 'Run it', name: 'KPI dashboard', what: 'Revenue and conversions on one screen.', path: '/services/kpi_dashboard' },
  { id: 'knowledge_base', need: 'Run it', name: 'Knowledge base', what: 'A help center people can search.', path: '/services/knowledge_base' },
];
export const TRADES: [string, string][] = [['HVAC', 'hvac'], ['Auto repair', 'autorepair'], ['Landscaping', 'landscaping'], ['Cleaning', 'cleaning'], ['Construction', 'construction'], ['Excavation', 'excavation'], ['Real estate', 'realestate'], ['Restaurants', 'restaurants'], ['Beauty and wellness', 'beauty'], ['Retail', 'retail'], ['Healthcare', 'healthcare'], ['Dental', 'dental'], ['Legal', 'legal'], ['Consulting', 'consulting'], ['Accounting', 'accounting'], ['Financial services', 'finserv'], ['HR', 'hr'], ['Education', 'education']];
/** A page on plugmysite.com, marked so its visitor counter knows the person came from here. */
export const orderLink = (path: string, what: string) => { const u = new URL(path, 'https://plugmysite.com'); u.searchParams.set('utm_source', 'filmdesk'); u.searchParams.set('utm_medium', 'studio'); u.searchParams.set('utm_campaign', what); return u.href; };
