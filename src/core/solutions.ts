/**
 * What the company sells, as data. Names, prices and delivery times follow plugmysite.com as of 25 December 2026.
 * Change this file when the price list changes. A price of null means it is agreed with the customer first.
 */
export const AREAS = {
  found: { name: 'Get found', about: 'Customers can find you and understand what you do.' },
  seen: { name: 'Get seen', about: 'You show up where your customers spend time.' },
  win: { name: 'Win customers', about: 'Every inquiry gets an answer and a next step.' },
  paid: { name: 'Get paid', about: 'Paying you is easy, in person and online.' },
  run: { name: 'Run the business', about: 'Jobs, people, stock and money are in one place.' },
  grow: { name: 'Keep and grow', about: 'Customers come back, and decisions use real numbers.' },
} as const;
export type Area = keyof typeof AREAS;
export const SIZES = {
  starting: { name: 'Just starting', about: 'Before or just after the first sale.' },
  small: { name: 'Small business', about: 'Up to about 10 people, one location.' },
  growing: { name: 'Growing company', about: 'More staff, more tools, more to coordinate.' },
  multi: { name: 'Multi-location', about: 'Several sites that need to work the same way.' },
  enterprise: { name: 'Enterprise', about: 'Departments, existing systems and formal buying steps.' },
} as const;
export type Size = keyof typeof SIZES;
const ALL = Object.keys(SIZES) as Size[], SOME = ALL.slice(1), BIG = ALL.slice(2);

export type Solution = { id: string; name: string; area: Area; what: string; outcome: string; once: number | null; monthly: number | null; free?: boolean; days: number | null; sizes: Size[]; needs?: string };
const s = (id: string, area: Area, name: string, what: string, outcome: string, price: { once?: number; monthly?: number; free?: boolean }, days: number | null, sizes = ALL, needs?: string): Solution =>
  ({ id, name, area, what, outcome, once: price.once ?? null, monthly: price.monthly ?? null, ...(price.free ? { free: true } : {}), days, sizes, ...(needs ? { needs } : {}) });

export const SOLUTIONS: Solution[] = [
  s('website', 'found', 'Business website', 'A website designed and built for the business, with hosting and upkeep available.', 'People can see what you do and take the next step.', {}, null),
  s('visibility', 'found', 'Google Visibility Booster', 'Fixes slow pages, tells Google what the business does, and reports each month.', 'Fewer things stop your site from showing up in search.', { once: 411 }, 3),
  s('ai-search', 'found', 'AI Search', 'Site search that understands meaning and typos.', 'Visitors find the right page or product faster.', { once: 617 }, 3, SOME),
  s('sales-pages', 'found', 'AI-assisted sales pages', 'Landing pages drafted with AI and finished by the team.', 'Each offer gets its own clear page.', {}, null),

  s('social-setup', 'seen', 'Social account setup', 'Instagram, Facebook and Google Business profiles set up and connected to the site.', 'Your profiles look right and lead somewhere.', {}, null),
  s('content', 'seen', 'Content Studio', '21 ready-to-post pieces a month: captions, blogs and emails, with a monthly strategy call.', 'You post regularly without writing it yourself.', { monthly: 299 }, null),
  s('films', 'seen', 'Marketing films', 'Launch films, offers, tips and customer stories, made in this platform.', 'People understand what you do in seconds.', {}, null),
  s('social-sales', 'seen', 'Social to sales', 'Booking, payment and shop links followers can use.', 'Interest on social turns into bookings and orders.', {}, null),

  s('concierge', 'win', 'AI Concierge', 'An assistant trained on the business that answers questions, books meetings and captures leads.', 'Inquiries get an answer day and night.', { once: 617 }, 3),
  s('booking', 'win', 'Smart Booking', 'Self-service scheduling with calendar sync and reminders.', 'Customers book without calling.', { once: 308 }, 2),
  s('forms', 'win', 'Smart Forms', 'Step-by-step forms with uploads, sent straight to the CRM.', 'You get the details you need the first time.', { once: 308 }, 2),
  s('quotes', 'win', 'Quote Generator', 'Customers set up what they need and get a branded quote, with a deposit option.', 'Quotes go out while the customer is still interested.', { once: 514 }, 3),
  s('qualifier', 'win', 'AI Lead Qualifier', 'Asks qualifying questions, scores leads and alerts sales.', 'Your team calls the right people first.', { once: 617 }, 3, BIG),
  s('crm', 'win', 'CRM Autopilot', 'Sends every lead, click and sale to the CRM, with follow-up sequences.', 'No lead is forgotten.', { once: 926 }, 4, SOME),
  s('live-chat', 'win', 'Live chat', 'AI answers common questions and hands over to a person when needed.', 'Customers get help without waiting in a queue.', { once: 411 }, 2, SOME),
  s('funnels', 'win', 'Sales funnels', 'Page, checkout and follow-up built as one path.', 'Fewer people drop out before buying.', {}, null),

  s('payments', 'paid', 'Payments setup', 'Card payments online and in store with the suggested partner. Standard processing fees apply.', 'You can take cards everywhere you sell.', { free: true }, null),
  s('checkout', 'paid', 'Online Checkout', 'Cards, Apple Pay, Google Pay and bank payments on the website.', 'Customers pay on your site.', { free: true }, 2),
  s('pos', 'paid', 'Point of sale', 'Register, inventory, barcodes and receipts.', 'Counter and online sales use one register.', {}, null),
  s('invoices', 'paid', 'Invoice Portal', 'Branded invoices with one-click pay, reminders and accounting export.', 'Less time spent asking to be paid.', { once: 514 }, 2),
  s('subscriptions', 'paid', 'Subscription Billing', 'Plans, trials, failed-payment recovery and a customer portal.', 'Repeat income collects itself.', { once: 823 }, 3),
  s('bnpl', 'paid', 'Buy Now, Pay Later', 'Klarna, Affirm and Afterpay at checkout. Approval depends on each provider.', 'Bigger purchases are easier to say yes to.', { once: 308 }, 1, ALL, 'checkout'),

  s('dashboard', 'run', 'Industry dashboard', 'Jobs, customers, invoices and reports, shaped for one of 18 industries.', 'The day runs from one screen.', { monthly: 5.99 }, null),
  s('growth-plan', 'run', 'Growth plan', 'Every dashboard, one custom feature a month, maintenance and hosting for up to 3 users.', 'Your site and tools keep improving.', { monthly: 49 }, null, ['small', 'growing']),
  s('pro-plan', 'run', 'Pro plan', 'Everything in Growth, three custom features a month and priority support for up to 10 users.', 'Bigger changes ship faster.', { monthly: 149 }, null, ['growing', 'multi']),
  s('inventory', 'run', 'Inventory Sync', 'Live stock across the site, online stores and the register.', 'You stop selling what you do not have.', { once: 926 }, 4, SOME),
  s('automation', 'run', 'Workflow Automation', 'Connects the tools a business uses, so one action starts the next.', 'Staff stop copying data between systems.', { once: 926 }, 4, SOME),
  s('knowledge', 'run', 'Knowledge Base', 'A searchable help center with suggested articles.', 'Customers and staff find answers themselves.', { once: 617 }, 3, BIG),
  s('integrations', 'run', 'Integrations', 'Zapier and API connections to the systems already in place.', 'New tools fit around what you already run.', {}, null, SOME),
  s('custom', 'run', 'Custom software', 'Features and internal tools designed around how the organization works.', 'The software follows your process.', {}, null, BIG),

  s('email', 'grow', 'Email Marketing', 'Sign-up forms, newsletters and automatic sequences.', 'Past customers hear from you again.', { once: 617 }, 3),
  s('sms', 'grow', 'SMS Notifications', 'Two-way texts for orders, reminders and offers.', 'Reminders get read.', { once: 411 }, 2),
  s('referrals', 'grow', 'Referral Program', 'Rewards, share links and automatic payouts.', 'Happy customers bring new ones.', { once: 617 }, 4),
  s('members', 'grow', 'Member Portal', 'Accounts, roles, paid tiers and private pages.', 'Your best customers get a reason to stay.', { once: 1544 }, 5),
  s('gated', 'grow', 'Gated Content', 'Articles, videos and downloads behind an email, payment or membership.', 'Your knowledge becomes a source of leads or income.', { once: 617 }, 3),
  s('kpi', 'grow', 'KPI Dashboard', 'Revenue, conversions and sources from every system in one view.', 'Leaders see the same numbers.', { once: 823 }, 3, SOME),
  s('ab-tests', 'grow', 'A/B Testing', 'Tests headlines, prices and layouts, and rolls out the winner.', 'Changes are based on evidence.', { once: 617 }, 3, BIG),
];
export const solution = (id: string) => SOLUTIONS.find((x) => x.id === id);

/** Questions for a first conversation. A "no" points at the solutions that close the gap, strongest first. */
export const QUESTIONS: { id: string; area: Area; ask: string; fixes: string[]; sizes?: Size[] }[] = [
  { id: 'site', area: 'found', ask: 'Do you have a website you are happy with?', fixes: ['website'] },
  { id: 'google', area: 'found', ask: 'Do customers find you when they search for what you sell?', fixes: ['visibility'] },
  { id: 'profiles', area: 'seen', ask: 'Are your Google and social profiles complete and linked to your site?', fixes: ['social-setup', 'social-sales'] },
  { id: 'posting', area: 'seen', ask: 'Do you publish something useful every week?', fixes: ['content', 'films'] },
  { id: 'answer', area: 'win', ask: 'Does every inquiry get an answer within minutes, even after hours?', fixes: ['concierge', 'live-chat'] },
  { id: 'book', area: 'win', ask: 'Can customers book or ask for a quote online?', fixes: ['booking', 'quotes'] },
  { id: 'follow', area: 'win', ask: 'Is every lead tracked and followed up?', fixes: ['crm', 'forms', 'qualifier'] },
  { id: 'cards', area: 'paid', ask: 'Can customers pay by card online and in person?', fixes: ['payments', 'checkout', 'pos'] },
  { id: 'invoices', area: 'paid', ask: 'Are most invoices paid on time without chasing?', fixes: ['invoices'] },
  { id: 'oneplace', area: 'run', ask: 'Are jobs, customers and money in one place?', fixes: ['dashboard', 'growth-plan'] },
  { id: 'retype', area: 'run', ask: 'Do your tools share data without anyone retyping it?', fixes: ['automation', 'integrations', 'inventory'], sizes: SOME },
  { id: 'fit', area: 'run', ask: 'Does your software fit how your teams really work?', fixes: ['custom', 'integrations', 'knowledge'], sizes: BIG },
  { id: 'repeat', area: 'grow', ask: 'Do past customers hear from you regularly?', fixes: ['email', 'sms', 'referrals'] },
  { id: 'numbers', area: 'grow', ask: 'Do you know which marketing brings in sales?', fixes: ['kpi'], sizes: SOME },
];
