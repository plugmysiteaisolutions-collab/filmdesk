import type { Brief, VisualType } from './schema.ts';

/** One step of a story. `weight` is its share of the running time. Lines use {tokens} filled from the brand and brief. */
export type Beat = {
  role: string; weight: number; purpose: string; visual: VisualType; tone: 'dark' | 'light' | 'bold';
  headline: string; sub?: string; items?: string[];
};
export type Structure = { id: string; name: string; use: string; goals: Brief['goal'][]; seconds: number; needs?: string; /** What the research says about it, with its source. */ evidence?: string; beats: Beat[] };
const b = (role: string, weight: number, purpose: string, visual: VisualType, tone: Beat['tone'], headline: string, sub = '', items: string[] = []): Beat =>
  ({ role, weight, purpose, visual, tone, headline, sub, items });

export const STRUCTURES: Structure[] = [
  { id: 'product-demo', name: 'Product demo', use: 'Your real screen with a cursor showing how it works.', goals: ['launch', 'leads', 'sales'], seconds: 16, needs: 'A screen recording or screenshot', beats: [
    b('Hook', 0.7, 'What they can now do.', 'words', 'bold', 'Watch *this*'),
    b('Demo', 2.6, 'Upload your screen and mark where to click.', 'demo', 'dark', 'See it *work*'),
    b('Action', 0.7, 'One next step.', 'logo', 'light', '{action}', '{name}')] },
  { id: 'founder-launch', name: 'Founder launch', use: 'You on camera, then the product. For a startup announcing itself.', goals: ['launch', 'leads', 'awareness'], seconds: 40, needs: 'Two short clips of you talking', beats: [
    b('Hook', 1, 'Say who it is for, to camera.', 'footage', 'dark', 'If you *{pain}*'),
    b('Problem', 0.8, 'The annoyance, in their words.', 'clutter', 'dark', 'The old way is *slow.*'),
    b('Product', 1.4, 'Show the real screen.', 'dashboard', 'light', 'So we built *{name}*', '', ['{services}']),
    b('Why me', 1, 'Back on camera: why you built it.', 'footage', 'dark', 'Why *I built it*'),
    b('Action', 0.7, 'One next step.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'teaser', name: 'Teaser', use: 'A very short announcement or waitlist post.', goals: ['launch', 'awareness'], seconds: 9, beats: [
    b('Hook', 1, 'Three words.', 'words', 'bold', '*Stop* doing this.'),
    b('Reveal', 1.2, 'Name it.', 'logo', 'dark', 'Meet *{name}*', '{benefit}'),
    b('Action', 0.8, 'One next step.', 'logo', 'light', '{action}', '{name}')] },
  { id: 'feature-drop', name: 'Feature drop', use: 'One new feature, shown working.', goals: ['launch', 'retention', 'leads'], seconds: 16, beats: [
    b('New', 0.8, 'Name the new thing.', 'words', 'bold', 'New: *{topic}*'),
    b('Shown', 1.6, 'The real screen.', 'dashboard', 'light', 'Here it *is*', '', ['{services}']),
    b('Why it helps', 1, 'Three short gains.', 'cards', 'dark', 'What *changes*', '', ['{services}']),
    b('Action', 0.7, 'One next step.', 'logo', 'light', '{action}', '{name}')] },
  { id: 'dev-tool', name: 'Developer tool', use: 'Problem, the tool, what it connects to.', goals: ['launch', 'leads', 'awareness'], seconds: 22, beats: [
    b('Hook', 1, 'The error or the chore.', 'words', 'dark', '{pain}'),
    b('Fix', 1.2, 'What you do now instead.', 'cards', 'dark', 'One *command.*', '', ['Install | {what}', 'Run | {benefit}']),
    b('Fits in', 1.2, 'What it connects to.', 'hub', 'dark', 'Works with *your stack*', '', ['API', 'CLI', 'Git', 'Cloud', 'Logs']),
    b('Action', 0.8, 'One next step.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'traction', name: 'Traction update', use: 'Share progress with numbers you can prove.', goals: ['awareness', 'hiring', 'leads'], seconds: 13, beats: [
    b('The number', 1.2, 'One number you can prove.', 'stat', 'dark', 'This *month*', '', ['{proof}']),
    b('How', 1.2, 'What got you there.', 'cards', 'light', 'What *worked*', '', ['{services}']),
    b('Next', 0.8, 'What comes next.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'marketing-ad', name: 'Marketing ad', use: 'The launch-ad order that agencies use: hype, credibility, bold claim, premise, problem, demo, objections, outro.', goals: ['launch', 'leads', 'awareness', 'sales'], seconds: 45, beats: [
    b('Hype', 1, 'A line that makes the right person stop.', 'growth', 'dark', 'Every big company *started small.*', '', ['First sale', 'Team', 'Locations', 'Enterprise']),
    b('Credibility', 0.9, 'One fact you can prove.', 'tiles', 'light', '{proof}', '', ['{services}']),
    b('Bold claim', 0.9, 'The promise, in one line.', 'logo', 'dark', '{benefit}', '{name}'),
    b('Premise', 1.2, 'How it works, in three steps.', 'cards', 'light', 'How it *works*', '', ['Tell us the goal | {action}', 'We set it up | {what}', 'You grow | {benefit}']),
    b('Problem', 0.9, 'What it is like without you.', 'clutter', 'dark', 'Without it, *everything piles up.*'),
    b('Demo', 1.4, 'The real thing at work. Upload a real screen.', 'dashboard', 'light', 'See it *working*', '', ['{services}']),
    b('Objections', 1, 'The biggest doubt, answered.', 'chat', 'dark', 'Got a *question?*', '', ['{doubt}', '{answer}']),
    b('Outro', 1, 'Name and one action.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'enterprise', name: 'For larger organizations', use: 'Speak to several decision makers about locations, systems and control.', goals: ['leads', 'sales'], seconds: 40, beats: [
    b('The situation', 1, 'What growth does to operations.', 'network', 'dark', 'More locations. *More ways of working.*', '', ['North', 'South', 'East', 'West']),
    b('The cost', 0.9, 'Why it matters to leadership.', 'clutter', 'dark', 'Nobody sees *the whole picture.*'),
    b('The approach', 1.2, 'How you fit around what they run.', 'hub', 'light', 'Connect *what you run*', '', ['CRM', 'Payments', 'Booking', 'Email', 'Reports']),
    b('The result', 1.2, 'One view for every team.', 'dashboard', 'dark', 'One view for *every team*', '', ['{services}']),
    b('The rollout', 1.1, 'A low-risk way to start.', 'cards', 'light', 'Start with *one team*', '', ['Plan | Agree the goal and the systems', 'Pilot | Prove it in one place', 'Roll out | Add teams when it works']),
    b('Next step', 0.9, 'One action.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'launch-story', name: 'Launch story', use: 'Introduce a business or a new product from start to finish.', goals: ['launch', 'awareness', 'leads'], seconds: 45, beats: [
    b('Hook', 1.1, 'A moment the customer has lived through.', 'search', 'dark', '{pain}', '', ['{search}']),
    b('Problem', 0.9, 'Why it keeps happening.', 'words', 'dark', 'And it *keeps happening.*'),
    b('Promise', 1.1, 'What changes with you, in one line.', 'tiles', 'dark', 'One place for *all of it.*', '', ['{services}']),
    b('How it works', 1.1, 'Three easy steps.', 'cards', 'light', 'How it *works*', '', ['Tell us what you need | {action}', 'We do the work | {what}', 'You get the result | {benefit}']),
    b('Proof', 0.9, 'A fact you can back up.', 'words', 'bold', '{proof}'),
    b('Answer the doubt', 0.9, 'Say the worry out loud and answer it.', 'chat', 'dark', 'Got a *question?*', '', ['{doubt}', '{answer}']),
    b('Ending', 1, 'Name and one action.', 'logo', 'light', '{name}', '{action}')] },
  { id: 'problem-solution', name: 'Problem, worse, fixed', use: 'Sell a fix for something that already annoys people.', goals: ['leads', 'sales', 'bookings'], seconds: 30, beats: [
    b('Problem', 1, 'Name the problem in their words.', 'search', 'dark', '{pain}', '', ['{search}']),
    b('Worse', 1, 'What it costs to leave it.', 'words', 'dark', 'Leave it and it *gets worse.*'),
    b('Fixed', 1.2, 'You, solving it.', 'cards', 'light', '{name} *fixes it.*', '', ['{services}']),
    b('Action', 1, 'One next step.', 'logo', 'bold', '{action}', '{offer}')] },
  { id: 'before-after', name: 'Before and after', use: 'Any work people can see: repairs, cleaning, beauty, landscaping.', goals: ['leads', 'bookings', 'sales'], seconds: 20, needs: 'A before photo and an after photo of real work', beats: [
    b('Before', 1, 'The starting point, honestly.', 'footage', 'dark', '*Before*'),
    b('The work', 1, 'What you did.', 'cards', 'light', 'What we *did*', '', ['{services}']),
    b('After', 1.4, 'The result, held long enough to enjoy.', 'footage', 'dark', '*After*'),
    b('Action', 0.9, 'How to get the same.', 'logo', 'bold', 'Want this? *{action}*', '{name}')] },
  { id: 'offer', name: 'Limited offer', use: 'Fill quiet days or push one deal.', goals: ['sales', 'bookings'], seconds: 15, beats: [
    b('Offer', 1.2, 'The deal in the first second.', 'offer', 'bold', 'This is for *{audience}*', '', ['{offer}', 'Ask for full terms']),
    b('What you get', 1, 'Exactly what is included.', 'cards', 'light', 'What you *get*', '', ['{services}']),
    b('Action', 0.9, 'How to claim it.', 'logo', 'dark', '{action}', '{name}, {location}')] },
  { id: 'demo', name: 'Show how it works', use: 'Apps, websites, products and services people do not understand yet.', goals: ['launch', 'leads', 'sales'], seconds: 30, beats: [
    b('Result first', 0.9, 'Show the end result.', 'website', 'light', '{benefit}'),
    b('Step by step', 1.6, 'The real thing in use.', 'phones', 'bold', 'Here is *how*'),
    b('Easy part', 1, 'What they do not have to worry about.', 'cards', 'dark', 'We handle the *hard part*', '', ['{services}']),
    b('Action', 0.9, 'Try it.', 'logo', 'light', '{action}', '{name}')] },
  { id: 'how-to', name: 'Quick tip', use: 'Teach one useful thing. Good for saves, shares and trust.', goals: ['awareness', 'retention'], seconds: 30, beats: [
    b('Promise', 0.8, 'What they will know in 30 seconds.', 'words', 'bold', '{topic}'),
    b('Steps', 2, 'Three things, in order.', 'cards', 'light', 'Do *this*', '', ['{services}']),
    b('Common mistake', 1, 'What to stop doing.', 'words', 'dark', 'Most people *skip this*'),
    b('Action', 0.8, 'Offer help.', 'logo', 'light', 'Need a hand? *{action}*', '{name}')] },
  { id: 'myth', name: 'Myth and truth', use: 'Correct something customers get wrong about your trade.', goals: ['awareness', 'leads'], seconds: 25, beats: [
    b('Myth', 1, 'The thing people believe.', 'words', 'dark', '"{doubt}"'),
    b('Truth', 1.2, 'What is actually true.', 'words', 'bold', '{answer}'),
    b('Why it matters', 1, 'What it means for them.', 'cards', 'light', 'What that means *for you*', '', ['{services}']),
    b('Action', 0.8, 'Ask us.', 'logo', 'light', 'Not sure? *{action}*', '{name}')] },
  { id: 'customer-story', name: 'Customer story', use: 'One real customer, told simply.', goals: ['leads', 'sales', 'bookings'], seconds: 30, needs: 'A real review, with the customer’s permission', beats: [
    b('The customer', 1, 'Who they are and what was wrong.', 'words', 'dark', '{pain}'),
    b('What changed', 1.1, 'What you did for them.', 'cards', 'light', 'What we *did*', '', ['{services}']),
    b('In their words', 1.4, 'The exact quote. Never edit or invent it.', 'review', 'bold', 'In their *words*', '', ['Paste the exact review here', 'Customer name']),
    b('Action', 0.9, 'You could be next.', 'logo', 'dark', '{action}', '{name}')] },
  { id: 'founder', name: 'Why we started', use: 'Build trust with the person behind the business.', goals: ['awareness', 'launch', 'hiring'], seconds: 45, needs: 'A photo or clip of the owner or team', beats: [
    b('Opening', 1, 'The moment it began.', 'footage', 'dark', 'Why we *started*'),
    b('What was wrong', 1, 'What you could not accept.', 'words', 'dark', '{pain}'),
    b('What we do', 1.2, 'How you do it differently.', 'tiles', 'light', 'What we *do*', '', ['{services}']),
    b('Promise', 1, 'What every customer can count on.', 'words', 'bold', '{benefit}'),
    b('Action', 0.9, 'Come and meet us.', 'logo', 'light', '{action}', '{name}, {location}')] },
  { id: 'faq', name: 'Questions answered', use: 'Clear up the doubts that stop people buying.', goals: ['leads', 'sales', 'bookings'], seconds: 30, beats: [
    b('Hook', 0.8, 'The question you hear most.', 'words', 'bold', 'You *asked.*'),
    b('Question', 1.5, 'Ask it and answer it plainly.', 'chat', 'dark', 'We *answer.*', '', ['{doubt}', '{answer}']),
    b('Details', 1.2, 'Price, time and what is included.', 'cards', 'light', 'Good to *know*', '', ['{services}']),
    b('Action', 0.8, 'Ask yours.', 'logo', 'light', 'Ask yours. *{action}*', '{name}')] },
  { id: 'compare', name: 'Compare the options', use: 'Help people choose, fairly, when they are shopping around.', goals: ['sales', 'leads'], seconds: 30, beats: [
    b('Hook', 0.8, 'The choice they face.', 'words', 'dark', 'Do it yourself, or *get help?*'),
    b('Option one', 1.1, 'The usual way, without mocking anyone.', 'clutter', 'dark', 'The *usual way*'),
    b('Option two', 1.3, 'Your way.', 'cards', 'light', 'The *{name}* way', '', ['{services}']),
    b('Action', 0.8, 'Decide with facts.', 'logo', 'bold', '{action}', '{offer}')] },
  { id: 'local-intro', name: 'Meet your local business', use: 'A first video for a new area or a new Google profile.', goals: ['awareness', 'leads', 'bookings'], seconds: 25, beats: [
    b('Hello', 1, 'Who you are and where.', 'logo', 'bold', 'Hello, *{location}*', 'We are {name}'),
    b('What we do', 1.3, 'Everything you offer at a glance.', 'tiles', 'dark', 'What we *do*', '', ['{services}']),
    b('Easy to reach', 1, 'How to book.', 'booking', 'light', 'Easy to *book*', '', ['Pick a time']),
    b('Action', 0.8, 'One next step.', 'logo', 'light', '{action}', '{name}')] },
  { id: 'seasonal', name: 'Season or holiday', use: 'Tie what you sell to a date people already care about.', goals: ['sales', 'bookings', 'retention'], seconds: 20, beats: [
    b('The moment', 1, 'What is coming up.', 'words', 'bold', '{topic}'),
    b('Get ready', 1.2, 'What to do before then.', 'cards', 'light', 'Get *ready*', '', ['{services}']),
    b('Book', 1, 'Why now.', 'booking', 'dark', 'Dates *fill up*', '', ['Pick a time']),
    b('Action', 0.8, 'One next step.', 'logo', 'light', '{action}', '{name}')] },
  { id: 'opening', name: 'Opening or event', use: 'A grand opening, sale day, class or open house.', goals: ['launch', 'awareness', 'sales'], seconds: 15, beats: [
    b('What', 1, 'The event in a few words.', 'words', 'bold', '{topic}'),
    b('When', 1, 'Date and time.', 'booking', 'light', 'Save the *date*', '', ['Add the date and time']),
    b('Where', 0.9, 'Place and what to expect.', 'logo', 'dark', 'See you *there*', '{name}, {location}')] },
  { id: 'list', name: 'Top list', use: '"Three signs you need…" Easy to watch and easy to save.', goals: ['awareness', 'leads'], seconds: 30, beats: [
    b('Hook', 0.8, 'The number and the payoff.', 'words', 'bold', '{topic}'),
    b('The list', 2.2, 'Short, specific, one line each.', 'cards', 'light', 'Look for *these*', '', ['{services}']),
    b('Action', 0.9, 'What to do if they spot one.', 'logo', 'dark', 'Seen one? *{action}*', '{name}')] },
  { id: 'hiring', name: 'We are hiring', use: 'Attract people to the team.', goals: ['hiring'], seconds: 25, beats: [
    b('Hook', 1, 'The job in plain words.', 'words', 'bold', 'We are *hiring*', '{name}, {location}'),
    b('The work', 1.2, 'What a good day looks like.', 'cards', 'light', 'The *work*', '', ['{services}']),
    b('Apply', 0.9, 'How to apply, in one step.', 'logo', 'dark', '{action}', '{name}')] },
  // Formats seen in launch posts on X. The numbers come from one agency's study of 1,075 launch videos (forkoff.xyz, October 2026). They show what tended to go together, not what causes views.
  { id: 'old-way', name: 'The old way is over', use: 'Name the thing people are tired of, say it is finished, then show what replaces it.', goals: ['launch', 'awareness', 'leads'], seconds: 60, evidence: 'The strongest opening in a study of 1,075 launch videos on X: a median of 1.80 views per follower, against 0.25 for a plain demo.', beats: [
    b('It is over', 1, 'Say what is finished, plainly.', 'words', 'dark', 'You can stop *doing it the old way.*'),
    b('The old way', 1, 'Show the mess people know.', 'clutter', 'dark', 'This was *never the job.*'),
    b('The new way', 1, 'One line, your name on it.', 'logo', 'bold', 'Now there is *{name}*', '{benefit}'),
    b('See it', 1.5, 'The real thing at work.', 'dashboard', 'light', 'One place, *already done*', '', ['{services}']),
    b('How it works', 1.2, 'Three steps.', 'cards', 'light', 'Three *steps*', '', ['Tell us what you need | {action}', 'We do the work | {what}', 'You get the result | {benefit}']),
    b('The doubt', 0.9, 'The first reply you will get, answered.', 'chat', 'dark', 'But *what about…*', '', ['{doubt}', '{answer}']),
    b('Action', 0.9, 'One next step.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'odd-number', name: 'The number nobody expects', use: 'Open with a true number that sounds wrong, then explain it.', goals: ['awareness', 'leads', 'launch'], seconds: 45, needs: 'A real number you can back up', evidence: 'Surprising data was the second strongest opening in the same study: 0.87 views per follower, from 38 videos.', beats: [
    b('The number', 1, 'Only a number you can prove.', 'stat', 'bold', 'This number is *real*', '', ['Your number']),
    b('What it means', 1, 'Say it in plain words.', 'words', 'dark', 'Here is *what it means*'),
    b('Why it happens', 1.2, 'Up to three reasons.', 'cards', 'light', 'Why it *happens*', '', ['First reason', 'Second reason', 'Third reason']),
    b('What to do', 1.1, 'Your answer to it.', 'tiles', 'dark', 'What we *do about it*', '', ['{services}']),
    b('Action', 0.8, 'One next step.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'pain-point', name: 'Say what everyone hates', use: 'Pile up the small annoyances of the job until people laugh, then fix them.', goals: ['leads', 'awareness', 'sales'], seconds: 45, evidence: 'Openings about a shared annoyance reached 0.52 views per follower, twice a plain demo, across 163 videos.', beats: [
    b('The annoyance', 1, 'The exact thing they mutter about.', 'search', 'dark', '{pain}', '', ['{search}']),
    b('And another', 0.9, 'Keep it short and specific.', 'desk', 'dark', 'Then *this* happens', '', ['Missed call', 'Any update?', 'Payment reminder']),
    b('And then', 0.8, 'The last straw.', 'clutter', 'dark', 'And it is *only Tuesday*'),
    b('Fixed', 1.3, 'All of it, handled.', 'tiles', 'light', '{name} *handles it*', '', ['{services}']),
    b('Action', 0.9, 'One next step.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'dare', name: 'Try to beat it', use: 'A real challenge with a real prize or promise. People watch to see if anyone wins.', goals: ['launch', 'awareness', 'sales'], seconds: 30, needs: 'A prize or promise you will really honor, with written rules', beats: [
    b('The dare', 1.1, 'The stake in one line.', 'words', 'bold', 'Prove us *wrong.*'),
    b('What you win', 1, 'Exactly what is on the table.', 'offer', 'dark', 'If you *do,*', '', ['{offer}', 'See the full rules']),
    b('The rules', 1.2, 'Three short rules.', 'cards', 'light', 'The *rules*', '', ['Who can enter', 'What counts', 'When it ends']),
    b('Action', 0.8, 'Where to enter.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'x-for-y', name: 'It is like this, for that', use: 'Explain something new by comparing it with something they already use.', goals: ['launch', 'awareness'], seconds: 45, beats: [
    b('The line', 1, 'Known thing, new place.', 'words', 'bold', 'Like *a full team,* for {audience}'),
    b('Result first', 1.2, 'What it looks like when it works.', 'website', 'light', '{benefit}'),
    b('Show it', 1.4, 'The parts people will use.', 'phones', 'dark', 'Here is *how*', '', ['{services}']),
    b('Why now', 0.9, 'One true reason.', 'words', 'dark', '{proof}'),
    b('Action', 0.8, 'One next step.', 'logo', 'bold', '{action}', '{name}')] },
  { id: 'pov', name: 'Point of view', use: 'A short joke from inside the customer’s day, for memes and reels.', goals: ['awareness', 'retention'], seconds: 12, beats: [
    b('The setup', 1, 'Start with "POV".', 'words', 'dark', 'POV: *it is 5 PM on a Friday*'),
    b('The turn', 1.2, 'What lands on them.', 'desk', 'dark', 'Then your *phone lights up*', '', ['Quick question', 'Are you still open?', 'Can you come today?']),
    b('The punchline', 1, 'Let the picture finish the joke.', 'words', 'bold', '{name} *already answered.*')] },
  { id: 'system-map', name: 'Show the whole system', use: 'Lay out every step of how you do something. People save these.', goals: ['awareness', 'leads', 'retention'], seconds: 45, evidence: 'Posts that laid out a whole process did 4.87 times the author’s usual likes in a study of 1,209 posts on X, though only 7 posts used it (ligosocial.com, 2026).', beats: [
    b('The promise', 0.8, 'What they will be able to copy.', 'words', 'bold', 'Our whole *process,* start to finish'),
    b('The map', 1.6, 'Everything, connected.', 'hub', 'light', 'It all *connects*', '', ['{services}']),
    b('The order', 1.5, 'What happens first.', 'cards', 'dark', 'In *this order*', '', ['First', 'Then', 'After that', 'Every week']),
    b('Keep it', 0.8, 'Ask them to save it.', 'logo', 'bold', 'Save this. *{action}*', '{name}')] },
];
export const structure = (id: string) => STRUCTURES.find((s) => s.id === id) ?? STRUCTURES[0]!;
