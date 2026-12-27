import type { Graphic, GraphicId } from './graphics.ts';
import type { MoodId } from './presets.ts';
import type { Ad, Line, Shot } from './realads.ts';
import type { StyleId } from './styles.ts';

/**
 * One finished edit for each kind of business: our clips, moving graphics, lettering, color and music that fit together.
 * Every word is a sample to replace. Prices, times and addresses in them are made up, and the page says so.
 */
export type Look = { style: StyleId; accent: string; /** The frame color in our own example. People get their brand's. */ frame: string; /** The preset in `presets.ts` it belongs to. */ niche: string; group: string; /** Who the finished example is for. The business is invented. */ sample: string; /** The graphics, in a few words. */ shows: string };
type Beat = [file: string, name: string, seconds: number, text: string, card?: [GraphicId, ...string[]] | null, more?: { sound?: string; pics?: string[] }];
function niche(id: string, name: string, use: string, look: Omit<Look, 'shows'> & { shows: string }, mood: MoodId, end: string, beats: Beat[]): Ad {
  const key = (file: string) => `${id}-${file}`, shots: Shot[] = beats.map(([file, called, seconds, , , more]) => ({ id: key(file), file: `${file}.mp4`, name: called, seconds, ...(more?.sound ? { sound: more.sound } : {}) }));
  const lines: Line[] = beats.map(([, , , text, card, more]) => ({ text, small: '', ...(card ? { card: { kind: card[0], words: card.slice(1) } as Graphic, ...(more?.pics ? { pics: more.pics.map(key) } : {}) } : {}) }));
  return { id: `for-${id}`, name, use, look, turn: shots[0]!.id, shots, ...(mood ? { mood } : {}), scripts: [
    { id: 'ready', name: 'Ready to edit', use: 'Every caption and graphic is a sample. Change them to what is true for you.', tale: 'launch-story', lines, end: { text: end, small: '{name}' } },
    { id: 'own', name: 'Captions only', use: 'The same edit without the graphics. Write every line yourself.', tale: 'launch-story', lines: beats.map(() => ({ text: '', small: '' })), end: { text: '{action}', small: '{name}' } },
  ] };
}
const T = 'Startups and tech', H = 'Homes and cars', C = 'Care and advice', F = 'Food, shops and leisure';

export const NICHES: Ad[] = [
  niche('software', 'Software and AI', 'Software, apps and AI tools.', { style: 'captions-glow', accent: '#c4a5ff', frame: '#1d1440', niche: 'ai', group: T, sample: 'Shiftnote', shows: 'Typed request, checklist' }, 'pulse', 'Try it on *your own work*', [
    ['tired', 'Still at it', 2.5, 'This used to take *all day*'],
    ['screens', 'The work itself', 3.5, '', ['prompt', 'Turn my notes into a client update', 'Done. Ready to check.'], { sound: 'typing' }],
    ['signal', 'Good news', 2.5, 'Read it. *Send it.*', ['window', 'One sentence in']],
    ['team', 'The team', 3, '', ['points', 'It also handles', 'Meeting notes', 'Follow-ups', 'Weekly reports']],
    ['home', 'Out in daylight', 2.5, 'Then *go home.*'],
  ]),
  niche('coach', 'Coaches and experts', 'Coaches, consultants, trainers and teachers.', { style: 'captions-serif', accent: '#ffd98a', frame: '#143a2c', niche: 'professional', group: C, sample: 'Lantern Coaching', shows: 'Numbers, color frame' }, 'warm', 'Bring me *one problem*', [
    ['cheer', 'Someone who loves this', 2.5, 'Three things I tell *every client*'],
    ['board', 'On paper', 2.5, '', ['count', '1', 'Write it down first']],
    ['papers', 'A short list', 2.5, '', ['count', '2', 'Pick one thing for today']],
    ['close', 'Laptops close', 2.5, '', ['count', '3', 'Stop when it is done']],
    ['team', 'People talking', 3, 'Small steps, *every week*', ['window', 'That is the whole plan']],
  ]),
  niche('podcast', 'Podcasts and creators', 'Podcasts, channels and newsletters.', { style: 'captions-bold', accent: '#ffe14d', frame: '#111111', niche: 'creator', group: T, sample: 'The Long Way Round', shows: 'Sound wave, color frame' }, 'pulse', 'Hear the *whole thing*', [
    ['latenight', 'Late at the desk', 2.5, 'Nobody warns you *about this*'],
    ['solo', 'One person, one idea', 3, '', ['wave', 'New episode', 'What working alone does to you']],
    ['doubt', 'A hard night', 2.5, 'You stop *asking for help*'],
    ['cheer', 'The good part', 3, 'Then someone *asks you*', ['window', 'So we talked about it']],
  ]),
  niche('shop', 'Online shops', 'Coffee, food, clothing and anything you ship.', { style: 'captions-marker', accent: '#ffb86b', frame: '#4a2413', niche: 'shop-online', group: T, sample: 'Tallow Coffee', shows: 'Details, price tag' }, 'jaunty', 'Find *your roast*', [
    ['sunrise', 'First light', 2, 'Your morning *deserves better*'],
    ['rested', 'The first cup', 3, 'Slow down *for this one*', ['window', 'Meet the morning roast']],
    ['again', 'Ordering', 3, '', ['spec', 'Morning roast', 'Taste = Cocoa, orange', 'Grind = You choose', 'Bag = 340 g']],
    ['team', 'Mugs at work', 3, '', ['tag', '$18', 'a bag, sample price']],
    ['signal', 'On the way', 2.5, '', ['chat', 'Your coffee is on its way', 'Already waiting by the door']],
  ]),
  niche('homes', 'Homes and rentals', 'Agents, lettings and holiday homes.', { style: 'captions-serif', accent: '#f0d39a', frame: '#1c2b3a', niche: 'real-estate', group: H, sample: 'Harbor Lettings', shows: 'Map pin, price tag, details' }, 'warm', 'Come and *see it*', [
    ['skyline', 'The city', 3, '', ['pin', 'Eighth floor', 'Two streets from the water']],
    ['rested', 'Morning light', 3, 'Wake up *slowly*', ['window', 'East-facing windows']],
    ['hammock', 'The balcony', 3, '', ['spec', 'What you get', 'Bedrooms = 2', 'Light = All morning', 'Balcony = Yes']],
    ['sunrise', 'From the balcony', 3, '', ['tag', '$2,450', 'a month, sample price']],
  ]),
  niche('food', 'Restaurants and cafés', 'Restaurants, cafés, bars and caterers.', { style: 'captions-serif', accent: '#ffb37a', frame: '#4b1220', niche: 'restaurant', group: F, sample: 'Marrow Lane', shows: 'Photo prints, menu card' }, 'jaunty', 'Save *a table*', [
    ['stove', 'The kitchen starts', 2, 'It starts *at four*', null, { sound: 'sizzle' }],
    ['wine', 'A slow pour', 3, 'Nobody is *in a hurry*', ['window', 'Friday, the good table'], { sound: 'pouring' }],
    ['dinner', 'Good company', 3, '', ['spec', 'Tonight', 'First = Charred leeks', 'Then = Slow lamb', 'Last = Burnt honey']],
    ['salad', 'Lunch outside', 3, '', ['photos', 'come hungry'], { pics: ['dinner', 'wine', 'salad'] }],
  ]),
  niche('trades', 'Plumbing and home repair', 'Plumbers, electricians, heating and handy people.', { style: 'captions-tag', accent: '#ffc933', frame: '#12324a', niche: 'hvac', group: H, sample: 'Oakline Repairs', shows: 'Messages, checklist' }, 'warm', 'Tell us what’s *broken*', [
    ['tap', 'A dripping tap', 2.5, 'You hear it *at night*', null, { sound: 'drip' }],
    ['book', 'Asking for help', 3.5, '', ['chat', 'Hi, my kitchen tap won’t stop dripping', 'Send a photo. We can come at 4.', 'You are a lifesaver']],
    ['stove', 'The job', 3.5, '', ['points', 'What we did', 'Found the leak', 'Changed the washer', 'Tested it twice']],
    ['calm', 'Quiet again', 2.5, 'Hear that? *Nothing.*', ['window', 'Fixed']],
  ]),
  niche('garden', 'Gardens and outdoors', 'Landscaping, lawn care and garden design.', { style: 'captions-tag', accent: '#b5e36b', frame: '#1d3a1c', niche: 'landscaping', group: H, sample: 'Greenfold Gardens', shows: 'Photo prints, checklist' }, 'jaunty', 'Send us *a photo*', [
    ['garden', 'Hello from the garden', 3, 'Your yard *misses you*', ['window', 'hello from the garden']],
    ['dogfield', 'Room to run', 2.5, 'Someone *approves*'],
    ['forest', 'All green', 3.5, '', ['points', 'This month', 'Cut back the hedges', 'Feed the lawn', 'Plant for summer']],
    ['hammock', 'Feet up', 3.5, '', ['photos', 'now sit in it'], { pics: ['garden', 'dogfield', 'hammock'] }],
  ]),
  niche('clinic', 'Clinics and wellness', 'Clinics, therapists, dentists and studios.', { style: 'captions-clean', accent: '#9ff0e0', frame: '#0f4a4a', niche: 'health', group: C, sample: 'Fernhall Practice', shows: 'Appointment, checklist' }, 'calm', 'Book a *first visit*', [
    ['doubt', 'It hurts again', 2.5, 'You have been *putting it off*'],
    ['book', 'Two taps', 3.5, '', ['slot', 'Thursday', '10:30', 'You are booked'], { sound: 'booked' }],
    ['forest', 'Breathe', 3.5, '', ['points', 'Your first visit', 'We listen first', 'You ask anything', 'You leave with a plan']],
    ['rested', 'A better morning', 3, 'And *breathe*', ['window', 'That was the hard part']],
  ]),
  niche('advice', 'Law, tax and finance', 'Law firms, accountants and advisers.', { style: 'captions-serif', accent: '#e3d6bd', frame: '#22262f', niche: 'legal', group: C, sample: 'Northgate Advisers', shows: 'Details, numbers' }, 'calm', 'Know *where you stand*', [
    ['worry', 'A hard call', 2.5, 'That letter is *still unopened*'],
    ['papers', 'Paperwork', 3.5, '', ['spec', 'Bring these', 'The letter = Even unopened', 'Dates = Any you know', 'Questions = All of them']],
    ['desk', 'Someone reads it', 2.5, '', ['count', '1', 'meeting to see where you stand']],
    ['home', 'Lighter', 3, 'Walk out *with a plan*', ['window', 'Now you know']],
  ]),
  niche('security', 'IT and security', 'IT support, cloud and security teams.', { style: 'captions-code', accent: '#5cf598', frame: '#07140d', niche: 'security', group: T, sample: 'Redline IT', shows: 'Messages, typed request' }, 'pulse', 'Talk to an *engineer*', [
    ['window', 'One light on', 2.5, 'It is always *3 AM*'],
    ['racks', 'Blinking lights', 3.5, '', ['chat', 'Backup failed. Trying again.', 'On it. Nobody else needs to wake up.'], { sound: 'buzz' }],
    ['screens', 'Finding it', 3.5, '', ['prompt', 'restore last good copy', 'Restored and checked'], { sound: 'typing' }],
    ['sunrise', 'Morning', 3, 'Nobody *noticed*', ['window', 'A boring morning']],
  ]),
  niche('travel', 'Travel and events', 'Tours, stays, guides and events.', { style: 'captions-marker', accent: '#8fe8ff', frame: '#0c3b52', niche: 'travel', group: F, sample: 'Twodoor Trips', shows: 'Map pins, photo prints' }, 'warm', 'Come *with us*', [
    ['skyline', 'Leaving the city', 2.5, 'Leave *this*', ['window', 'bye for now']],
    ['savanna', 'Open country', 3, '', ['pin', 'Day one', 'Golden hour on the plain']],
    ['lion', 'Someone lives here', 3, 'He was *here first*'],
    ['forest', 'Above the trees', 3, '', ['pin', 'Day four', 'Above the clouds by breakfast']],
    ['hammock', 'Nothing planned', 3.5, '', ['photos', 'day seven: nothing'], { pics: ['savanna', 'lion', 'forest'] }],
  ]),
];
