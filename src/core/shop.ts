import { LOOP_STYLES, LOOPS } from './loop.ts';
import { z } from 'zod';
import { mark, tidyFilm } from './ad.ts';
import { Costs } from './cost.ts';
import { tighten } from './styles.ts';
import library from './sectors.json' with { type: 'json' };
import { FORMATS } from './formats.ts';
import { Brand, Brief, Film, Scene, type VisualType } from './schema.ts';

/**
 * The customer site: a business picks a story, changes the words and the look, sees its own draft at once, and orders the finished film.
 * Everything here runs in the browser and on the server, so the draft a customer sees is the film we make.
 */
type Shot = [visual: VisualType, headline: string, items?: string[], sub?: string];
export type Story = { id: string; name: string; for: string; openings: [Shot, Shot, Shot]; problem: [headline: string, notes: string[]]; claim: string; premise: [headline: string, steps: string[]]; demos: Shot[]; doubt: [headline: string, answers: string[]]; what: string; action: string };
/** `{first}` becomes the first thing the business sells. LIST shows everything it sells. */
const LIST = '{list}';
/** How much of each customer clip the film uses. */
export const CLIP_SECONDS = 12;
export const STORIES: Story[] = [
  { id: 'local', name: 'Local service', for: 'Repairs, cleaning, landscaping, trades', what: 'Repairs, Installation, Maintenance, Emergency visits', action: 'Book a visit',
    openings: [['search', 'It broke at five. *Guests at seven.*', ['{first} near me']], ['booking', 'They said Tuesday. *Nobody came.*', ['Tuesday 10:00']], ['search', 'You looked it up. *Now get it fixed.*', ['how to fix it myself']]],
    problem: ['You should not have to *chase anyone.*', ['Call them again', 'Still no quote', 'Wait at home', 'Find another one']], claim: 'The whole job, *handled.*',
    premise: ['Ask, approve, *done.*', ['Ask | Tell us what is wrong', 'Approve | Agree the price first', 'Done | We tidy up before we go']],
    demos: [['chat', 'Get a *real answer.*', ['Can you come this week?', 'Yes. Pick a time that suits you.']], ['tiles', 'All of it, *one team.*', [LIST]], ['payment', 'Pay the *easy way.*', ['$120.00']]],
    doubt: ['Not sure what it needs? *Ask us first.*', ['Send a photo | We tell you what we see', 'Get a price | Decide in your own time']] },
  { id: 'food', name: 'Food and drink', for: 'Restaurants, cafés, bars, catering', what: 'Dinner, Weekend brunch, Takeout, Private events', action: 'Save a table',
    openings: [['booking', 'Six friends. *Nowhere booked.*', ['Friday 7:30']], ['search', 'Hungry, and *nobody is cooking.*', ['dinner near me']], ['phones', 'Dinner should look *this good.*']],
    problem: ['Same food. *Same few places.*', ['Leftovers again', 'Too far away', 'Closed Mondays', 'What do you want?']], claim: 'Dinner, *sorted.*',
    premise: ['Come in, sit down, *stay a while.*', ['Book | Or just come by', 'Order | Ask what is good today', 'Enjoy | We look after the rest']],
    demos: [['website', 'See *the menu.*'], ['chat', 'Save *your table.*', ['Table for four on Friday?', 'You are all set. See you then.']], ['payment', 'Order *and go.*', ['$24.00']]],
    doubt: ['Coming with a group? *Tell us.*', ['Events | Ask about the room', 'Diets | Tell us and we will help']] },
  { id: 'shop', name: 'Online shop', for: 'Products, makers, fashion, gifts', what: 'Bags, Wallets, Belts, Gift sets', action: 'Shop the range',
    openings: [['phones', 'The gift is due Friday. *Still no gift.*'], ['chat', 'Where did you *get that?*', ['Love it. Where is it from?', 'I will send you the link']], ['search', 'You keep *searching for it.*', ['{first} that last']]],
    problem: ['Endless tabs. *Nothing right.*', ['Wrong size', 'Sold out', 'Compare again', 'Ask a friend']], claim: 'Made to be *used every day.*',
    premise: ['Pick it. Pay. *Look out for it.*', ['Pick | See the full range', 'Pay | By card or phone', 'Relax | We keep you posted']],
    demos: [['website', 'Find *the one.*'], ['tiles', 'The whole range, *one shop.*', [LIST]], ['payment', 'Check out *in a tap.*', ['$48.00']]],
    doubt: ['Not sure yet? *Talk to us.*', ['Questions | Ask before you buy', 'Returns | See how they work']] },
  { id: 'app', name: 'App or software', for: 'Startups, tools, platforms', what: 'Shift planning, Time off, Team chat, Payroll export', action: 'Start a trial',
    openings: [['growth', 'Payroll is tonight. *Which sheet is right?*', ['Just you', 'A team', 'Two teams', 'A company']], ['chat', 'Which one is *the latest version?*', ['Is this the right file?', 'No, use the other one']], ['search', 'There has to be *a better way.*', ['{first} app']]],
    problem: ['Too many tools. *No clear answer.*', ['Reset password', 'Export again', 'Ask in the chat', 'Which list is right?']], claim: '{first}, *in one place.*',
    premise: ['Connect, set up, *get going.*', ['Connect | Bring in what you have', 'Set up | Choose how you work', 'Go | Invite your team']],
    demos: [['dashboard', 'See it *all at once.*', [LIST]], ['hub', 'Works with *what you use.*', ['Calendar', 'Email', 'Payments', 'Chat', 'Files', 'Reports']], ['phones', 'Take it *with you.*']],
    doubt: ['Worried about switching? *Start small.*', ['One team first | Add the rest when ready', 'Ask for help | We set it up with you']] },
  { id: 'care', name: 'Clinic, salon or studio', for: 'Dental, health, beauty, fitness', what: 'Checkups, Cleaning, Whitening, Urgent visits', action: 'Book online',
    openings: [['search', 'It started hurting. *The trip is Monday.*', ['{first} near me']], ['chat', 'Should I *get this checked?*', ['Is this something to worry about?', 'Come in and we will look']], ['phones', 'Make time *for you.*']],
    problem: ['Long waits. *Short answers.*', ['Call at nine', 'On hold again', 'Next month?', 'Find the form']], claim: 'Care that *takes its time.*',
    premise: ['Book, meet, *make a plan.*', ['Book | Pick a time online', 'Meet | Tell us what you need', 'Plan | Agree what happens next']],
    demos: [['booking', 'Pick a time *that works.*', ['Tuesday 10:00']], ['tiles', 'All under *one roof.*', [LIST]], ['website', 'Know *before you go.*']],
    doubt: ['Feeling nervous? *Tell us.*', ['Your pace | Stop any time', 'Your choice | Ask about every option']] },
  { id: 'company', name: 'Whole company', for: 'Agencies, suppliers, groups, enterprise', what: 'Planning, Supply, Installation, Maintenance, Reporting', action: 'Book a call',
    openings: [['growth', 'Four sites. One deadline. *Who has it?*', ['Start', 'Team', 'Locations', 'Group']], ['network', 'Every site does it *its own way.*', ['North', 'South', 'East', 'West']], ['chat', 'So who is *handling this?*', ['Was that not your team?', 'I thought it was yours']]],
    problem: ['Many suppliers. *Nobody in charge.*', ['Chase supplier', 'Three quotes', 'Who signed this?', 'Old contract']], claim: 'One partner for *the whole job.*',
    premise: ['We plan it, build it *and stay.*', ['Plan | Agree what good looks like', 'Build | One team, start to finish', 'Stay | We keep it running']],
    demos: [['tiles', 'Everything *in one place.*', [LIST]], ['dashboard', 'See *where it stands.*', ['On site | Today', 'On order | This week', 'Done | This month']], ['hub', 'Connect *what you have.*', ['Orders', 'Email', 'Payments', 'Stock', 'Teams', 'Reports']]],
    doubt: ['Too big to switch? *Go step by step.*', ['One site first | See how it works', 'Then the next | At your pace']] },
  { id: 'property', name: 'Real estate', for: 'Agents, brokers, lettings, property managers', what: 'Selling, Buying, Lettings, Management', action: 'Book a viewing',
    openings: [['search', 'Lease ends in a month. *Still no place.*', ['homes near me']], ['chat', 'Is it *still available?*', ['Is the two bed still there?', 'Yes. Want to see it this week?']], ['booking', 'Saturday viewing. *Are you in?*', ['Saturday 11:00']]],
    problem: ['Old listings. *No reply.*', ['Already taken', 'Call back later', 'Which street?', 'No photos']], claim: 'Your move, *looked after.*',
    premise: ['Talk, view, *move.*', ['Talk | Tell us what you need', 'View | See the right places', 'Move | We handle the steps']],
    demos: [['website', 'See *what is on.*'], ['booking', 'Pick a *viewing time.*', ['Saturday 11:00']], ['tiles', 'All of it, *one office.*', [LIST]]],
    doubt: ['Not ready to sell? *Ask anyway.*', ['A visit | See what it could fetch', 'No rush | Decide when you like']] },
  { id: 'auto', name: 'Auto shop', for: 'Repair, tires, detailing, body work', what: 'Oil service, Brakes, Tires, Diagnostics, Detailing', action: 'Book your car in',
    openings: [['search', 'Warning light on. *Long drive tomorrow.*', ['check engine light']], ['chat', 'What is *that noise?*', ['It squeals when I brake', 'Bring it in and we will look']], ['booking', 'Drop it off. *Get on with your day.*', ['Monday 8:00']]],
    problem: ['No price. *No update.*', ['Still waiting', 'Call again', 'What was done?', 'Extra charges']], claim: 'Your car, *explained.*',
    premise: ['Look, agree, *fix.*', ['Look | We find the cause', 'Agree | You see the price first', 'Fix | We say what we did']],
    demos: [['chat', 'Hear from us *first.*', ['Is it ready?', 'Ready at four. Here is what we did.']], ['tiles', 'One shop for *all of it.*', [LIST]], ['payment', 'Pay and *drive.*', ['$89.00']]],
    doubt: ['Not sure it is urgent? *Ask us.*', ['Describe it | Tell us what you hear', 'Check it | We say if it can wait']] },
  { id: 'event', name: 'Events and classes', for: 'Workshops, venues, planners, tutors', what: 'Workshops, Private bookings, Weekly classes, Gift passes', action: 'Save your place',
    openings: [['booking', 'Saturday is coming. *Nothing planned.*', ['Saturday 2:00']], ['chat', 'Are you *going?*', ['Are you going Saturday?', 'I just booked. Come with me.']], ['search', 'Looking for *something to do?*', ['things to do this weekend']]],
    problem: ['Good plans *fill up.*', ['Sold out', 'Missed the post', 'Which date?', 'No link']], claim: 'A date worth *keeping.*',
    premise: ['Pick, book, *turn up.*', ['Pick | Choose a date', 'Book | Save your place', 'Turn up | We have the rest']],
    demos: [['booking', 'Choose *your date.*', ['Saturday 2:00']], ['tiles', 'Something for *every week.*', [LIST]], ['payment', 'Book *in a tap.*', ['$35.00']]],
    doubt: ['Never done it before? *Good.*', ['Beginners | Start from zero', 'Questions | Ask before you book']] },
  { id: 'advice', name: 'Professional services', for: 'Accounting, law, insurance, consulting', what: 'Bookkeeping, Tax returns, Payroll, Advice', action: 'Book a consultation',
    openings: [['desk', 'A tax letter. *Reply date circled.*'], ['chat', 'Did anyone *file that?*', ['Did we send the return?', 'I thought you did']], ['search', 'A deadline is *coming.*', ['when is my return due']]],
    problem: ['Forms, dates, *guesswork.*', ['Which form?', 'Lost receipt', 'Due Friday', 'Ask a friend']], claim: 'One person who *knows your file.*',
    premise: ['Meet, sort, *stay ahead.*', ['Meet | Tell us where you are', 'Sort | We list what is needed', 'Stay ahead | We remind you in time']],
    demos: [['dashboard', 'See *what is due.*', [LIST]], ['chat', 'Ask a *plain question.*', ['Can I claim this?', 'Send it over and we will check.']], ['booking', 'Pick a time *to talk.*', ['Wednesday 3:00']]],
    doubt: ['Books in a mess? *Bring them.*', ['As they are | We start where you are', 'One list | You see what is missing']] },
  { id: 'build', name: 'Construction', for: 'Builders, remodelers, roofing, concrete', what: 'Kitchens, Bathrooms, Roofing, Additions', action: 'Request a quote',
    openings: [['search', 'Family arrives in June. *The kitchen is half done.*', ['remodel near me']], ['chat', 'When can you *start?*', ['Can you start this month?', 'Let us look first. Pick a day.']], ['desk', 'Three quotes. *None of them clear.*']],
    problem: ['Vague price. *Moving dates.*', ['No call back', 'What is included?', 'New date again', 'Extra costs']], claim: 'Built to the plan, *priced up front.*',
    premise: ['Visit, price, *build.*', ['Visit | We measure and listen', 'Price | You see every line', 'Build | Updates as we go']],
    demos: [['booking', 'Book a *site visit.*', ['Thursday 9:00']], ['dashboard', 'See the job *as it moves.*', ['Framing | This week', 'Wiring | Next', 'Finish | Booked']], ['tiles', 'One crew for *all of it.*', [LIST]]],
    doubt: ['Only one room? *That is fine.*', ['Small jobs | Tell us what you need', 'Not sure | We advise before you spend']] },
  { id: 'cleaning', name: 'Cleaning services', for: 'Homes, offices, move-outs, rentals', what: 'Home cleaning, Office cleaning, Move-out, Windows', action: 'Book a clean',
    openings: [['search', 'Guests Friday. *House not ready.*', ['cleaner near me']], ['chat', 'Did anyone *clean the office?*', ['Was the kitchen done?', 'I thought it was your turn']], ['booking', 'Get your *Saturday back.*', ['Friday 10:00']]],
    problem: ['Late, rushed, *or not at all.*', ['No show', 'Missed rooms', 'Who has the key?', 'Pay cash only']], claim: 'Clean rooms, *without the chasing.*',
    premise: ['Book, clean, *check.*', ['Book | Choose the day', 'Clean | We follow your list', 'Check | Tell us if we missed it']],
    demos: [['booking', 'Pick a *regular day.*', ['Friday 10:00']], ['chat', 'Change it *by message.*', ['Can we move to Monday?', 'Done. See you Monday.']], ['tiles', 'Home, office *and in between.*', [LIST]]],
    doubt: ['Particular about things? *Good.*', ['Your list | We work from it', 'Your products | Tell us what to use']] },
  { id: 'garden', name: 'Landscaping', for: 'Lawn care, gardens, trees, snow', what: 'Lawn care, Planting, Tree work, Cleanups', action: 'Get a yard quote',
    openings: [['search', 'Party on Sunday. *Grass up to the knee.*', ['lawn care near me']], ['chat', 'Are you coming *this week?*', ['Is it Tuesday or Wednesday?', 'Tuesday. We will text on the way.']], ['booking', 'Weekends are *not for mowing.*', ['Tuesday 8:00']]],
    problem: ['Skipped visits. *No word.*', ['Still overgrown', 'Which week?', 'Never replied', 'Surprise bill']], claim: 'A yard that *stays handled.*',
    premise: ['Walk it, plan it, *keep it.*', ['Walk | We see the yard', 'Plan | Agree what and how often', 'Keep | We show up and tell you']],
    demos: [['booking', 'Set a *visit day.*', ['Tuesday 8:00']], ['tiles', 'Every season, *one team.*', [LIST]], ['payment', 'Pay *from your phone.*', ['$60.00']]],
    doubt: ['Just a one-off? *Ask.*', ['Cleanup | A single visit is fine', 'Seasonal | Decide later']] },
  { id: 'fitness', name: 'Gyms and trainers', for: 'Gyms, coaches, yoga, pilates', what: 'Classes, Personal training, Small groups, Intro session', action: 'Book an intro',
    openings: [['booking', 'Third Monday *you said you would start.*', ['Monday 6:30']], ['chat', 'Are you still *going to the gym?*', ['Still going?', 'I need a class with a time on it']], ['search', 'You want to start. *Where?*', ['beginner classes near me']]],
    problem: ['Big plans. *No routine.*', ['Skip today', 'Too crowded', 'What do I do?', 'Cancel fee']], claim: 'A time, a coach, *a place to start.*',
    premise: ['Try, plan, *keep going.*', ['Try | Come to one session', 'Plan | Pick your days', 'Keep going | We notice when you miss']],
    demos: [['booking', 'Save your *class spot.*', ['Monday 6:30']], ['tiles', 'Find what *suits you.*', [LIST]], ['chat', 'Ask your *coach.*', ['My knee is sore. Still come?', 'Yes. We will change the moves.']]],
    doubt: ['Out of shape? *Start here.*', ['Your level | Every move has an easier one', 'No rush | Watch a class first']] },
  { id: 'salon', name: 'Salon and barber', for: 'Hair, nails, brows, barbers', what: 'Cuts, Color, Nails, Brows', action: 'Book a chair',
    openings: [['booking', 'Wedding Saturday. *Hair not booked.*', ['Saturday 9:30']], ['chat', 'Who does *your hair?*', ['Love the cut. Who did it?', 'I will send you the link']], ['search', 'Your usual place *is full.*', ['haircut today']]],
    problem: ['Call, wait, *try again.*', ['No answer', 'Booked out', 'Wrong color', 'Cash only']], claim: 'Your chair, *your time.*',
    premise: ['Pick, sit, *leave happy.*', ['Pick | Choose a person and time', 'Sit | Tell us what you want', 'Leave | Book the next one']],
    demos: [['booking', 'See *open times.*', ['Saturday 9:30']], ['website', 'Look at *our work.*'], ['payment', 'Tap *and go.*', ['$45.00']]],
    doubt: ['Not sure of the style? *Bring a photo.*', ['Show us | We say what will work', 'Ask | No charge to talk it over']] },
  { id: 'tutor', name: 'Tutoring and training', for: 'Tutors, music, language, driving', what: 'Math, Reading, Test prep, Languages', action: 'Book a trial lesson',
    openings: [['desk', 'Test on Friday. *Nobody is winning.*'], ['chat', 'Do you *get it yet?*', ['I still do not get fractions', 'Let us find someone who can show you']], ['search', 'The test is *getting close.*', ['tutor near me']]],
    problem: ['Stuck, and *getting quieter.*', ['Skip homework', 'Too embarrassed', 'Which tutor?', 'No progress note']], claim: 'One tutor who *learns how they learn.*',
    premise: ['Meet, practice, *report.*', ['Meet | Find the gap', 'Practice | A little each week', 'Report | You hear how it went']],
    demos: [['booking', 'Choose a *lesson time.*', ['Wednesday 4:00']], ['dashboard', 'Follow *the progress.*', ['Fractions | This week', 'Reading | Next', 'Practice | Sent']], ['tiles', 'Subjects we *teach.*', [LIST]]],
    doubt: ['Shy learner? *That is normal.*', ['First lesson | Getting to know them', 'Your choice | Sit in if you like']] },
  { id: 'hiring', name: 'Hiring', for: 'Any business that needs people', what: 'Full time, Part time, Weekends, Training given', action: 'Apply now',
    openings: [['search', 'Rent is due. *Still no reply.*', ['jobs near me']], ['chat', 'Are you *still hiring?*', ['Saw your sign. Still hiring?', 'Yes. Apply from your phone.']], ['growth', 'We are busy. *Join us.*', ['Now', 'Next month', 'This year', 'You']]],
    problem: ['Apply. Wait. *Hear nothing.*', ['Long form', 'No reply', 'Hours unclear', 'Pay not listed']], claim: 'Clear hours, *a real reply.*',
    premise: ['Apply, talk, *start.*', ['Apply | A few short questions', 'Talk | Meet the team', 'Start | We show you the work']],
    demos: [['phones', 'Apply *on your phone.*'], ['booking', 'Pick an *interview time.*', ['Friday 2:00']], ['tiles', 'Ways to *work with us.*', [LIST]]],
    doubt: ['No experience? *Ask anyway.*', ['Training | We teach the job', 'Questions | Ask before you apply']] },
  { id: 'cause', name: 'Nonprofit and community', for: 'Charities, clubs, churches, schools', what: 'Volunteering, Donations, Events, Programs', action: 'Join us',
    openings: [['chat', 'Saturday\'s food run. *Two people short.*', ['We are short two people Saturday', 'Count me in']], ['search', 'You want to help. *Where?*', ['volunteer near me']], ['booking', 'One morning. *Real help.*', ['Saturday 9:00']]],
    problem: ['Good intentions. *No next step.*', ['Who do I ask?', 'What time?', 'Is it still on?', 'Where does it go?']], claim: 'A simple way to *show up.*',
    premise: ['Choose, sign up, *turn up.*', ['Choose | Pick how to help', 'Sign up | A name and a time', 'Turn up | We show you the rest']],
    demos: [['booking', 'Pick a *shift.*', ['Saturday 9:00']], ['tiles', 'Many ways to *take part.*', [LIST]], ['payment', 'Give *in a tap.*', ['$25.00']]],
    doubt: ['Only an hour? *It counts.*', ['Any time | Tell us what you have', 'No money? | Time helps too']] },
  { id: 'stay', name: 'Hotels and rentals', for: 'Inns, guesthouses, holiday lets', what: 'Rooms, Weekend stays, Long stays, Group bookings', action: 'Check dates',
    openings: [['booking', 'Two days off. *Nowhere booked.*', ['Friday 3:00']], ['chat', 'Is it *as nice as the photos?*', ['Is parking included?', 'Yes. Here is how to find it.']], ['search', 'You need *a few days away.*', ['weekend stay near me']]],
    problem: ['Hidden fees. *Slow answers.*', ['Sold out', 'Extra charges', 'Late check-in?', 'No reply']], claim: 'Ask first, *arrive easy.*',
    premise: ['Choose, book, *arrive.*', ['Choose | See the rooms', 'Book | Direct with us', 'Arrive | We send the details']],
    demos: [['website', 'Look *around.*'], ['chat', 'Ask us *anything.*', ['Can we check in late?', 'Yes. We will send a door code.']], ['tiles', 'Stay *your way.*', [LIST]]],
    doubt: ['Traveling with a dog? *Ask.*', ['Pets | Tell us who is coming', 'Access | Ask about stairs and parking']] },
  { id: 'moving', name: 'Moving and hauling', for: 'Movers, delivery, junk removal', what: 'Local moves, Packing, Haul away, Deliveries', action: 'Get a moving price',
    openings: [['booking', 'Keys due Friday. *Boxes everywhere.*', ['Friday 8:00']], ['chat', 'Who has *a truck?*', ['Can you help me move?', 'My back says no. Try these people.']], ['search', 'Moving day is *close.*', ['movers near me']]],
    problem: ['No show. *New price.*', ['Running late', 'Extra fee', 'Broken lamp', 'No answer']], claim: 'A time and a price *before we lift.*',
    premise: ['List, price, *move.*', ['List | Tell us what goes', 'Price | Agree it first', 'Move | We check it off']],
    demos: [['booking', 'Pick your *moving day.*', ['Friday 8:00']], ['dashboard', 'Know *where things are.*', ['Loaded | 9:10', 'On the way | Now', 'Delivered | By noon']], ['tiles', 'We can also *take the rest.*', [LIST]]],
    doubt: ['Only a few things? *Still yes.*', ['Small moves | One item is fine', 'Fragile | Tell us ahead']] },
];
/** The job each kind of film does, in a business owner's words. */
export const JOBS: Record<string, string> = {
  local: 'Turning searches into quote requests',
  food: 'Filling quiet nights',
  shop: 'Bringing saved items back to checkout',
  app: 'Getting teams to start a trial',
  care: 'Booking appointments online',
  company: 'Winning a first call with a business buyer',
  property: 'Booking viewings',
  auto: 'Booking cars in',
  event: 'Selling places on a date',
  advice: 'Booking consultations before a deadline',
  build: 'Booking site visits',
  cleaning: 'Winning regular weekly clients',
  garden: 'Selling seasonal yard contracts',
  fitness: 'Getting people to a first class',
  salon: 'Filling open chairs',
  tutor: 'Booking trial lessons',
  hiring: 'Getting job applications',
  cause: 'Signing up volunteers',
  stay: 'Taking bookings direct',
  moving: 'Getting price requests',
};
/** A sector in the studio's library. The first twenty use a story above, the rest bring their own. */
export type Sector = { id: string; group: string; existing: boolean; story?: Story; business?: string; job: string; plan: { buyer: string; trigger: string; where: string[]; post: string[]; season: string; offer: string; measure: string; care: string } };
export const SECTORS = library as unknown as Sector[];
// The data file writes "LIST" where the company's own services go.
const EXTRA: Story[] = SECTORS.flatMap((s) => (s.story ? [JSON.parse(JSON.stringify(s.story).replaceAll('"LIST"', JSON.stringify(LIST))) as Story] : []));
export const story = (id: string) => STORIES.find((s) => s.id === id) ?? EXTRA.find((s) => s.id === id) ?? STORIES[0]!;

type Colors = Brand['colors'];
export const THEMES: Array<{ id: string; name: string; colors: Colors }> = ([
  ['cobalt', 'Cobalt', '#10131f', '#f4f6fb', '#1d3fbb', '#ffcf33'], ['forest', 'Forest', '#0f1f17', '#f4f7f2', '#14523a', '#ffb84d'], ['crimson', 'Crimson', '#1d1013', '#faf5f4', '#9c1c31', '#ffc58f'], ['plum', 'Plum', '#1a1024', '#f7f4fa', '#4a2478', '#ff9d6e'],
  ['ocean', 'Ocean', '#08202a', '#f1f7f8', '#0b5566', '#7be0c3'], ['graphite', 'Graphite', '#15171a', '#f5f5f4', '#2b2f36', '#ff6a45'], ['berry', 'Berry', '#1f0f1a', '#fbf4f7', '#86205c', '#ffc94a'], ['sky', 'Sky', '#0c1c33', '#f3f7fc', '#16529a', '#9be15d'],
] as const).map(([id, name, ink, paper, primary, accent]) => ({ id, name, colors: { ink, paper, primary, accent } }));

const line = (n: number) => z.string().trim().max(n);
/** Everything a customer chooses. The film is always made from this, never sent in by the browser. */
export const Make = z.object({
  story: z.enum([...STORIES, ...EXTRA].map((s) => s.id) as [string, ...string[]]).default('local'), opening: z.number().int().min(0).max(2).default(0), length: z.enum(['full', 'short', 'loop']).default('full'),
  name: line(60).min(1, 'Add your business name'), what: line(300).default(''), website: z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Write the website like https://example.com' })]).default(''),
  facts: z.array(line(120)).max(5).default([]), claim: line(80).default(''), action: line(60).default(''), closing: line(80).default(''),
  colors: Brand.shape.colors, font: Brand.shape.font, formats: z.array(z.enum(FORMATS.map((f) => f.id) as [string, ...string[]])).min(1, 'Pick at least one shape').max(6).default(['reel']),
  /** The customer's own words, by scene. */
  edits: z.record(z.string().max(12), z.object({ headline: line(100), sub: line(100) })).default({}), logo: z.string().max(80).default(''), picture: z.string().max(80).default(''),
  /** The customer's own video clips, added on their order page. Only the server fills this in. */
  clips: z.array(z.object({ id: z.string().max(80), seconds: z.number().min(1).max(60) })).max(3).default([]),
});
export type Make = z.infer<typeof Make>;

export const services = (m: Make) => (m.what || story(m.story).what).split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
export function makeBrand(m: Make): Brand {
  return Brand.parse({ name: m.name, website: m.website, what: services(m).join(', '), action: m.action || story(m.story).action, tagline: m.closing, proof: m.facts.filter(Boolean), colors: m.colors, font: m.font, logo: m.logo, screens: { site: m.picture, app: m.picture, note: '' } });
}
/** The film, in the same eight parts as the launch films we make by hand. */
export function makeFilm(m: Make, opening = m.opening): Film {
  const s = story(m.story), list = services(m), first = list[0] ?? s.name, action = m.action || s.action, scenes: Scene[] = [];
  const fill = (x: string) => x.replace('{first}', first), items = (x: string[] = [], visual: string) => x.flatMap((i) => (i === LIST ? (visual === 'dashboard' ? list.slice(0, 3).map((l) => `${l} | In one view`) : list) : [fill(i)]));
  const add = (id: string, role: string, visual: VisualType, headline: string, seconds: number, sub = '', its: string[] = []) => {
    // A wall needs four tiles. With fewer services they become cards, and one service alone becomes the words.
    if (visual === 'tiles' && its.length < 4) { visual = its.length > 1 ? 'cards' : 'logo'; }
    const mine = m.edits[id], h = mine?.headline || headline, small = mine ? mine.sub : sub, before = scenes.at(-1)?.tone;
    scenes.push(Scene.parse({ id, role, visual, headline: h, sub: small, items: its, seconds, tone: before === 'dark' ? 'light' : 'dark', assets: m.picture && (visual === 'website' || visual === 'dashboard') ? [m.picture] : [], voice: '' }));
  };
  // Orders saved before customers could upload have no list of clips.
  const clips = () => (m.clips ?? []).forEach((c, i) => { add(`clip${i}`, 'Your video', 'footage', '', Math.min(CLIP_SECONDS, Math.round(c.seconds * 10) / 10)); scenes.at(-1)!.assets = [c.id]; });
  const open = s.openings[opening] ?? s.openings[0], fact = m.facts.find(Boolean), short = m.length === 'short', demos = s.demos.filter((d) => d[0] !== open[0]);
  const done = () => {
    const film = Film.parse({ title: m.name, scenes, brief: Brief.parse({ structure: 'marketing-ad', goal: 'launch', seconds: Math.round(scenes.reduce((n, x) => n + x.seconds, 0)), formats: m.formats, topic: m.name, action, notes: s.what }), hooks: s.openings.map((o) => fill(o[1])), caption: '', ...(m.length === 'loop' ? { style: LOOP_STYLES[Math.max(0, STORIES.indexOf(s)) % LOOP_STYLES.length] } : {}) });
    return tidyFilm(film, makeBrand(m)).film;
  };
  if (m.length === 'loop') {
    // Stories without hand-written loop lines use their own opening, question, problem, claim and doubt in the same order.
    const [stakes, question, fake, turn, rehook] = LOOPS[s.id] ?? [s.openings[0][1], s.openings[1][1], s.problem[0], s.claim, s.doubt[0]];
    add('stakes', 'Stakes', open[0], fill(stakes), 4, 'A made-up story', items(open[2], open[0]));
    clips();
    add('question', 'Big question', 'words', fill(question), 3.5);
    add('fake', 'Head fake', 'words', fill(fake), 2.5);
    add('turn', 'Head fake', demos[0]![0], m.claim ? mark(m.claim) : fill(turn), 4, '', items(demos[0]![2], demos[0]![0]));
    add('rehook', 'Re-hook', 'words', fill(rehook), 3);
    if (demos[1]) add('payoff', 'Re-hook', demos[1][0], demos[1][1], 4, demos[1][3] ?? '', items(demos[1][2], demos[1][0]));
    add('end', 'Outro', 'logo', m.closing ? mark(m.closing) : mark(`${action}.`), 4, [m.name, host(m.website)].filter(Boolean).join(', ')); scenes.at(-1)!.tone = 'bold';
    return done();
  }
  add(`open${opening}`, 'Hype', open[0], fill(open[1]), 4, '', items(open[2], open[0]));
  clips();
  if (fact && !short) add('proof', 'Credibility', 'logo', mark(fact), 4.5);
  add('claim', 'Bold claim', fact && !short ? 'phones' : 'logo', m.claim ? mark(m.claim) : fill(s.claim), 4, m.name);
  if (!short) { add('how', 'Premise', 'cards', s.premise[0], 5, '', s.premise[1]); add('problem', 'Problem', 'clutter', s.problem[0], 4, '', s.problem[1]); }
  for (const [k, d] of (short ? demos.slice(0, 2) : demos).entries()) add(`demo${k}${d[0]}`, 'Demo', d[0], d[1], d[0] === 'dashboard' ? 5 : 4, d[3] ?? '', items(d[2], d[0]));
  if (!short) add('doubt', 'Objections', 'cards', s.doubt[0], 4.5, '', s.doubt[1]);
  add('end', 'Outro', 'logo', m.closing ? mark(m.closing) : mark(`${action}.`), 4.5, m.closing ? [action, host(m.website)].filter(Boolean).join(' at ') : [m.name, host(m.website)].filter(Boolean).join(', ')); scenes.at(-1)!.tone = 'bold';
  return done();
}
/** What still needs a look before money is spent, in plain words. */
export const makeChecks = (m: Make) => tidyFilm(makeFilm(m), makeBrand(m)).left;

export const Package = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,30}$/), name: line(40).min(1, 'Name the package'), price: z.number().min(0).max(1e6), /** The price is a starting point, and a person sends the real one. */ from: z.boolean().default(false), about: line(200).default(''),
  look: z.enum(['motion', 'immersive']).default('immersive'), quality: z.enum(['final', '4k']).default('4k'), full: z.boolean().default(true), shapes: z.number().int().min(1).max(6).default(1), openings: z.number().int().min(1).max(3).default(1), /** What it takes from a monthly plan. 0 means it always needs a quote. */ credits: z.number().int().min(0).max(500).default(0), rounds: z.number().int().min(0).max(10).default(1), days: z.number().int().min(1).max(60).default(3), extras: z.array(line(100)).max(8).default([]),
  /** How many finished ads from the collection we fit to the business. 0 is a film from a story. */ ads: z.number().int().min(0).max(5).default(0), /** Days in the studio that come with it. */ studio: z.number().int().min(0).max(3660).default(0),
});
export type Package = z.infer<typeof Package>;
export const Plan = z.object({ id: z.string().regex(/^[a-z0-9-]{1,30}$/), name: line(40).min(1, 'Name the plan'), price: z.number().min(0).max(1e6), /** The price depends on what they need. */ quote: z.boolean().default(false), credits: z.number().int().min(0).max(5000).default(0), about: line(200).default('') });
export type Plan = z.infer<typeof Plan>;
export const PLANS: Plan[] = [
  { id: 'basic', name: 'Basic', price: 149, quote: false, credits: 2, about: 'Two Short films every month.' },
  { id: 'plus', name: 'Plus', price: 449, quote: false, credits: 7, about: 'One Launch film and three Shorts every month, or seven Shorts.' },
  { id: 'custom', name: 'Custom', price: 900, quote: true, credits: 16, about: 'For agencies and larger teams. Tell us what you need and we price it.' },
];
export const Shop = z.object({
  on: z.boolean().default(false), name: line(40).min(1, 'Name the site').default('GetFilmdesk'), email: z.union([z.literal(''), z.email()]).default(''), /** Where customers pay, such as a Stripe or Square payment link. */ payUrl: z.union([z.literal(''), z.url({ protocol: /^https$/, error: 'Use a payment link that starts with https://' })]).default(''),
  /** Added for each shape beyond what the package includes. */ extraShape: z.number().min(0).max(1e5).default(90), extraOpening: z.number().min(0).max(1e5).default(120),
  costs: Costs.default(() => Costs.parse({})), plans: z.array(Plan).max(5).default(() => PLANS),
  packages: z.array(Package).min(1, 'Keep at least one package').max(6).default(() => PACKAGES),
});
export type Shop = z.infer<typeof Shop>;
export const PACKAGES: Package[] = [
  { id: 'ad', name: 'One video', price: 49, from: false, about: 'One video from our collection, made for your business.', look: 'motion', quality: 'final', full: false, shapes: 1, openings: 1, credits: 0, rounds: 1, days: 2, extras: [], ads: 1, studio: 14 },
  { id: 'short', name: 'Business pack', price: 149, from: false, about: 'Two videos designed for your business, and every template and slide design we have, to make as many more as you like.', look: 'motion', quality: 'final', full: false, shapes: 1, openings: 1, credits: 1, rounds: 1, days: 2, extras: ['Upgrade to a bigger film within three months, and your $149 counts toward it'], ads: 2, studio: 90 },
  { id: 'launch', name: 'Launch', price: 499, from: false, about: 'The full story in 3D.', look: 'immersive', quality: '4k', full: true, shapes: 1, openings: 1, credits: 4, rounds: 2, days: 4, extras: [], ads: 0, studio: 0 },
  { id: 'campaign', name: 'Campaign', price: 1250, from: false, about: 'One story for every place you post, with two openings to test.', look: 'immersive', quality: '4k', full: true, shapes: 3, openings: 2, credits: 12, rounds: 3, days: 7, extras: [], ads: 0, studio: 0 },
  { id: 'custom', name: 'Custom', price: 3000, from: true, about: 'We write it with you and build your own product in 3D.', look: 'immersive', quality: '4k', full: true, shapes: 3, openings: 3, credits: 0, rounds: 4, days: 14, extras: ['A planning call', 'Your product built in 3D', 'Voiceover on request'], ads: 0, studio: 0 },
];
/** How long the studio stays open, in words. */
export const studioTime = (days: number) => (days % 365 === 0 ? (days === 365 ? 'One year' : `${days / 365} years`) : days === 14 ? 'Two weeks' : days === 90 ? 'Three months' : `${days} days`);
/** What people call it in a sentence. */
export const called = (p: Pick<Package, 'name' | 'ads'>) => (p.ads ? p.name : `${p.name} film`);
/** What a customer gets. Pass the shapes and openings they ordered when they differ from the package. */
export function includes(p: Package, shapes = p.shapes, openings = p.openings): string[] {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  if (p.ads) return [n(p.ads, 'video from our collection', 'videos from our collection'), 'Your name, words, pictures and colors', 'Designed and checked by a person', n(p.rounds, 'round of changes', 'rounds of changes'), ...(p.studio ? [`${studioTime(p.studio)} in the studio, with every template, slide design, effect and caption style`, 'As many videos and slides as you like in that time'] : []), 'No GetFilmdesk mark', ...p.extras];
  return [p.full ? 'About 40 seconds, the full story' : 'About 20 seconds', p.look === 'immersive' ? '3D with a moving camera' : 'Animated design, no 3D', p.quality === '4k' ? '4K' : 'Full HD', n(shapes, 'size to post', 'sizes to post'), n(openings, 'first line', 'first lines to test'), n(p.rounds, 'round of changes', 'rounds of changes'), 'Original music, no license fees', ...p.extras];
}
/** The most complete package a budget covers, and the next one up. */
export function forBudget(shop: Pick<Shop, 'packages'>, budget: number) {
  const list = [...shop.packages].sort((a, b) => a.price - b.price), fits = list.filter((p) => p.price <= budget), pick = fits.at(-1) ?? list[0]!;
  return { pick, covered: fits.length > 0, short: Math.max(0, pick.price - budget), next: list[list.indexOf(pick) + 1] ?? null };
}
/** The price for what the customer chose. The server works this out again, so a browser cannot change it. */
export function quote(shop: Pick<Shop, 'extraShape' | 'extraOpening'>, p: Package, shapes: number, openings: number) {
  const lines = [{ text: p.name, amount: p.price }], s = Math.max(0, shapes - p.shapes), o = Math.max(0, openings - p.openings);
  if (s) lines.push({ text: `${s} more ${s === 1 ? 'shape' : 'shapes'}`, amount: s * shop.extraShape }); if (o) lines.push({ text: `${o} more ${o === 1 ? 'opening' : 'openings'}`, amount: o * shop.extraOpening * Math.max(1, shapes) });
  return { lines, total: lines.reduce((n, l) => n + l.amount, 0), from: p.from };
}

/** Credits for an order. More shapes or openings than the package includes take more. 0 means it needs a quote. */
export function creditsFor(p: Package, shapes: number, openings: number) { return p.credits ? Math.ceil((p.credits * Math.max(p.shapes * p.openings, shapes * openings)) / (p.shapes * p.openings)) : 0; }
export const JoinAsk = z.object({ plan: z.string(), name: line(80).min(1, 'Add your name'), business: line(80).default(''), email: z.email('Add an email so we can reply'), need: line(1000).default('') });
export type Join = z.infer<typeof JoinAsk>;
export type Member = Join & { code: string; status: 'asked' | 'on' | 'off'; price: number; credits: number; created: string };

/** Why each part of the film is there, in plain words. */
export const WHY: Record<string, string> = { Hype: 'A moment they know, so they stop scrolling.', Credibility: 'One fact you can prove.', 'Bold claim': 'Your promise, in one line.', Premise: 'How it works, in three steps.', Problem: 'What their day is like without you.', Demo: 'What you do, shown at work.', Objections: 'The doubt they would not say out loud.', Outro: 'Your name and one thing to do.' };
/** The same scene-by-scene story, told about your own company. */
export type Version = { opening?: number; length?: 'full' | 'short' | 'loop'; /** Each scene only as long as it takes to read. */ quick?: boolean; /** Their own words, put on whichever design they pick. */ name?: string; claim?: string; closing?: string };
export function storyFilm(storyId: string, b: Brand, v: Version = {}): Film {
  const cut = (x: string | undefined, n: number) => (x ?? '').slice(0, n);
  const film = makeFilm(Make.parse({ story: storyId, opening: v.opening ?? 0, length: v.length ?? 'full', name: cut(v.name || b.name, 60), claim: cut(v.claim, 80), what: cut(b.what, 300), website: /^https?:/.test(b.website) ? b.website : '', colors: b.colors, font: b.font, action: cut(b.action, 60), closing: cut(v.closing || b.tagline, 80), facts: b.proof.slice(0, 5).map((x) => cut(x, 120)), logo: b.logo, picture: b.screens.site }));
  return v.quick ? { ...film, scenes: tighten(film.scenes) } : film;
}

/** One finished example for each story. They all carry "Your Brand", so any business can see itself in them. */
export const DEMOS: Array<{ id: string; note: string; make: Make }> = ([
  ['oakline', 'Home repair', { story: 'local', what: 'Plumbing, Electrical, Drywall, Painting, Doors, Tiling' }, 'cobalt', 'montserrat'],
  ['marrowlane', 'Neighborhood restaurant', { story: 'food', what: 'Dinner, Weekend brunch, Takeout, Private events' }, 'crimson', 'outfit'],
  ['tallow', 'Leather goods shop', { story: 'shop', what: 'Bags, Wallets, Belts, Card holders, Gift sets' }, 'graphite', 'anton'],
  ['shiftnote', 'Staff planning app', { story: 'app', what: 'Shift planning, Time off, Team chat, Payroll export' }, 'plum', 'inter'],
  ['brightrow', 'Dental practice', { story: 'care', what: 'Checkups, Cleaning, Whitening, Urgent visits' }, 'ocean', 'outfit'],
  ['northgate', 'Building supply group', { story: 'company', what: 'Planning, Supply, Installation, Maintenance, Reporting' }, 'forest', 'montserrat'],
  ['keystone', 'Real estate office', { story: 'property', what: 'Selling, Buying, Lettings, Management' }, 'sky', 'sora'],
  ['redline', 'Auto repair shop', { story: 'auto', what: 'Oil service, Brakes, Tires, Diagnostics, Detailing' }, 'graphite', 'space'],
  ['fernhall', 'Workshop venue', { story: 'event', what: 'Workshops, Private bookings, Weekly classes, Gift passes' }, 'berry', 'bricolage'],
  ['harbor', 'Accounting practice', { story: 'advice', what: 'Bookkeeping, Tax returns, Payroll, Advice' }, 'ocean', 'instrument'],
  ['ridgeline', 'Remodeling contractor', { story: 'build', what: 'Kitchens, Bathrooms, Roofing, Additions' }, 'forest', 'montserrat'],
  ['brightside', 'Cleaning company', { story: 'cleaning', what: 'Home cleaning, Office cleaning, Move-out, Windows' }, 'sky', 'outfit'],
  ['greenfold', 'Landscaping crew', { story: 'garden', what: 'Lawn care, Planting, Tree work, Cleanups' }, 'forest', 'bricolage'],
  ['northside', 'Training gym', { story: 'fitness', what: 'Classes, Personal training, Small groups, Intro session' }, 'graphite', 'anton'],
  ['coppercomb', 'Hair salon', { story: 'salon', what: 'Cuts, Color, Nails, Brows' }, 'berry', 'instrument'],
  ['lantern', 'Tutoring service', { story: 'tutor', what: 'Math, Reading, Test prep, Languages' }, 'plum', 'sora'],
  ['juniper', 'Grocer that is hiring', { story: 'hiring', what: 'Full time, Part time, Weekends, Training given' }, 'cobalt', 'space'],
  ['openhouse', 'Community group', { story: 'cause', what: 'Volunteering, Donations, Events, Programs' }, 'ocean', 'montserrat'],
  ['pinecrest', 'Guesthouse', { story: 'stay', what: 'Rooms, Weekend stays, Long stays, Group bookings' }, 'crimson', 'instrument'],
  ['twodoor', 'Moving company', { story: 'moving', what: 'Local moves, Packing, Haul away, Deliveries' }, 'graphite', 'outfit'],
] as const).map(([id, note, m, theme, font]) => ({ id, note, make: Make.parse({ ...m, name: 'Your Brand', website: 'https://yourbrand.example', font, colors: THEMES.find((t) => t.id === theme)!.colors }) }));

export const ORDER_STEPS = { draft: 'Storyboard', review: 'Your OK', approved: 'Payment', making: 'Making it', check: 'Final check', done: 'Delivered' } as const;
export type OrderStatus = keyof typeof ORDER_STEPS | 'closed';
export const OrderAsk = z.object({ make: Make, package: z.string(), openings: z.number().int().min(1).max(3).default(1), /** The finished ads they picked. */ ads: z.array(z.string().max(60)).max(5).default([]), budget: z.number().min(0).max(1e6).default(0), contact: z.object({ name: line(80).min(1, 'Add your name'), email: z.email('Add an email so we can reply'), phone: line(40).default('') }), notes: line(1000).default(''), /** A member's private code. Their order then uses credits. */ member: z.string().max(40).default(''), useCredits: z.boolean().default(true), /** The customer confirms the lines are true. */ honest: z.literal(true, { error: 'Please confirm that the lines are true for your business' }) });
export type OrderAsk = z.infer<typeof OrderAsk>;
export type Order = OrderAsk & { code: string; status: OrderStatus; price: number; credits: number; quoted: boolean; created: string; boardId: string; boardOf: string; videoIds: string[]; requests: Array<{ at: string; text: string }>; approvedBy: string; approvedAt: string; paidAt: string; note: string };
