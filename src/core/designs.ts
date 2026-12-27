import type { Graphic, GraphicId } from './graphics.ts';
import { faceItem, insertItem, type Lay, layItem } from './inserts.ts';
import type { Ad, Line, Shot } from './realads.ts';
import { type Template, TEMPLATES } from './talk.ts';

/**
 * The designs made for talking videos, on real footage. A design decides where the picture sits, what the paper and cards
 * look like and how the words move. The words stay on the scene as they were, so changing them, or the design, never
 * loses anything. Every design has one finished edit with our clips. Its business and its figures are made up.
 */

/** The middle of the face, or of what matters, in our clips: 0 is the top of the picture and 1 the bottom. */
const FACES: Record<string, number> = { board: 0.28, book: 0.6, buzz: 0.27, calm: 0.35, cheer: 0.3, desk: 0.3, dinner: 0.4, dogfield: 0.75, doubt: 0.22, garden: 0.35, home: 0.27, latenight: 0.36, lion: 0.62, papers: 0.2, rested: 0.42, salad: 0.38, savanna: 0.45, signal: 0.3, skyline: 0.45, solo: 0.33, stare: 0.4, stove: 0.62, strain: 0.4, sunrise: 0.35, tap: 0.42, team: 0.3, tired: 0.38, wait: 0.28, wine: 0.35, worry: 0.3 };
export const faceOfClip = (file: string) => FACES[file.replace(/\.mp4$/, '')];

type Staged = { role?: string; sub?: string; voice?: string; assets?: string[]; tone?: string; id: string; visual: string; headline: string; items?: string[]; seconds: number };
/** Dresses the scenes of a film cut from footage in one design. `faces` holds what is known about the pictures, by scene. */
export function designed<S extends Staged>(scenes: S[], tpl: Template, faces: Record<string, number | undefined> = {}): S[] {
  let turn = 0, close = false, shot = -1;
  return scenes.map((s) => {
    if (s.visual === 'words') return { ...s, items: [layItem('away', tpl.skin), insertItem('end')] };
    if (s.visual !== 'footage') return s;
    shot++; const items = s.items ?? [], card = items.find((x) => x.startsWith('card: ')), frame = !!card?.startsWith('card: window'), hook = !card && shot === 0 && !!s.headline, face = [faceItem(faces[s.id] ?? 0.36)];
    if (!card && !hook) { close = !close; return { ...s, items: [...items, layItem(tpl.rest, tpl.skin, close ? tpl.punch : 1), ...face] }; }
    let lay: Lay = tpl.lays[turn++ % tpl.lays.length]!;
    // The film opens on its picture, and a picture is never away for long.
    if ((lay === 'away' && (shot === 0 || s.seconds > 4)) || (lay === 'corner' && shot === 0)) lay = tpl.lays.find((l) => l !== 'away' && l !== 'corner') ?? 'over';
    // Alone on the picture a card sits low. When that is where the subject is, the picture moves down instead.
    if (frame && (lay === 'over' || lay === 'away')) lay = 'card'; if (lay === 'over' && (faces[s.id] ?? 0) > 0.55) lay = 'split';
    return { ...s, items: [...items, layItem(lay, tpl.skin), ...(hook ? [insertItem('hook')] : []), ...face] };
  });
}

const NAMES: Record<string, string> = { again: 'Typing it again', board: 'At the desk', book: 'On the phone', buzz: 'Asleep, phone in hand', calm: 'A quiet evening', cheer: 'Good news', close: 'Closing the laptop', desk: 'At work', dinner: 'Good company', dogfield: 'Out with the dog', doubt: 'A sore neck', forest: 'Above the clouds', garden: 'In the garden', hammock: 'In the hammock', home: 'Out in daylight', latenight: 'Reading late', lion: 'A lion', papers: 'Writing it down', racks: 'Blinking lights', rested: 'Sun on the face', salad: 'Lunch outside', savanna: 'The plain', screens: 'The work itself', signal: 'A message arrives', skyline: 'The city', solo: 'Alone at the desk', stare: 'At the window', stove: 'The kitchen starts', strain: 'A long day', sunrise: 'First light', tap: 'The tap', team: 'The team', tired: 'Still at it', wait: 'On hold', window: 'One light on', wine: 'A slow pour', worry: 'A hard call' };
type Beat = [clip: string, seconds: number, text: string, card?: [GraphicId, ...string[]]];
const EDITS: Record<string, [sample: string, end: string, ...Beat[]]> = {
  // Tech and SaaS
  'top-half': ['Relayboard', 'See how it *works*', ['tired', 2.5, 'Six tabs. *One answer.*'], ['screens', 3.5, '', ['points', 'Ask it for', 'The contract', 'The last invoice', 'Who said yes']], ['signal', 2.5, 'There it *is*'], ['team', 2.5, '', ['count', '1', 'place to look']]],
  'desk-note': ['Inkwell Notes', 'Read the *full guide*', ['desk', 2.5, 'Meetings end. *Notes do not.*'], ['again', 3.5, '', ['spec', 'After the call', 'Notes = Written', 'Tasks = Sent', 'You = Free']], ['cheer', 2.5, 'You just *read them*'], ['home', 2.5, '', ['window', 'Then go *outside*']]],
  'grid-paper': ['Plotline', 'Here is the *whole story*', ['board', 2.5, 'Plans change *by Tuesday*'], ['papers', 3.5, '', ['points', 'Move one date', 'The rest follows', 'Everyone sees it', 'Nobody asks']], ['team', 2.5, 'Same page. *Really.*'], ['calm', 2.5, '', ['count', '4', 'weeks on one page']]],
  'yellow-tape': ['Stubb', 'Try it *today*', ['strain', 2.5, 'Receipts *again?*'], ['book', 3, '', ['points', 'Now', 'Take a photo', 'Close the app']], ['rested', 2.5, 'That was *it*'], ['cheer', 2.5, '', ['window', 'Books *done*']]],
  'lamp-light': ['Quietly', 'Take a *closer look*', ['latenight', 2.5, 'Your phone *can wait*'], ['buzz', 3, '', ['count', '0', 'pings after six']], ['rested', 2.5, 'Sleep *first*'], ['screens', 3, '', ['points', 'It still catches', 'Real emergencies', 'Your family']]],
  'orange-serif': ['Marrowly', 'See it *for yourself*', ['worry', 2.5, 'Who is *owed what?*'], ['papers', 3.5, '', ['spec', 'This week', 'Sent = 12 invoices', 'Paid = 9', 'Chased = 3']], ['signal', 2.5, 'Paid *already*'], ['skyline', 2.5, '', ['window', 'Go *home*']]],
  'big-numbers': ['Tallyroom', 'Save this *for later*', ['doubt', 2.5, 'Count your *open tabs*'], ['screens', 3, '', ['count', '31', 'tabs, sample desk']], ['desk', 2.5, 'Now *close them*'], ['close', 3, '', ['count', '1', 'tab left']]],
  'blue-hook': ['Northlamp', 'Start *here*', ['window', 2.5, 'Something broke *at 3 AM*'], ['racks', 3.5, '', ['chat', 'Server down', 'Restarted it', 'Back to sleep']], ['buzz', 2.5, 'You slept *through it*'], ['cheer', 2.5, '', ['window', 'Read about it *at nine*']]],
  'pop-windows': ['Snapdesk', 'Open it *and try*', ['again', 2.5, 'You typed this *yesterday*'], ['screens', 3, '', ['prompt', 'Reply like last time', 'Drafted']], ['book', 2.5, 'Check it. *Send it.*'], ['team', 3, '', ['points', 'Works in', 'Email', 'Chat', 'Your help desk']]],
  'stat-cards': ['Pulseboard', 'See it *in action*', ['board', 2.5, 'One number *every morning*'], ['signal', 3, '', ['count', '14', 'orders to pack']], ['desk', 2.5, 'You know *where to look*'], ['team', 3, '', ['spec', 'Late today', 'Orders = 3', 'Reason = Rain']]],
  'window-desk': ['Fernbank', 'Come and *see*', ['solo', 2.5, 'Work should *feel calm*'], ['calm', 3, '', ['points', 'Today', 'One draft', 'One call', 'Lunch']], ['stare', 2.5, 'The rest *can wait*'], ['forest', 2.5, '', ['window', 'Breathe *out*']]],
  'pale-green': ['Pagewise', 'Which one *first?*', ['papers', 2.5, 'Three things to *stop writing*'], ['again', 3.5, '', ['points', 'Let it write', 'Status updates', 'Meeting recaps', 'Weekly reports']], ['cheer', 2.5, 'Keep the *good part*'], ['board', 2.5, '', ['window', 'Your *ideas*']]],
  'flash-cards': ['Ember Labs', 'Now *build it*', ['latenight', 2.5, 'You had *an idea*'], ['screens', 3, '', ['prompt', 'A page where people book me', 'Built. Take a look.']], ['skyline', 2.5, 'By *morning*'], ['signal', 2.5, '', ['count', '1', 'evening, start to finish']]],
  roundup: ['Toolbelt', 'Which one *do you use?*', ['team', 2.5, 'Too many *apps*'], ['close', 3, '', ['points', 'We kept', 'The calendar', 'The inbox', 'The coffee']], ['cheer', 2.5, 'Everyone *noticed*'], ['home', 2.5, '', ['count', '3', 'things left to open']]],
  'orange-punch': ['Loadstone', 'Do it *this week*', ['tired', 2.5, 'Stop *copy and paste*'], ['screens', 3, '', ['spec', 'It moves', 'From = Your form', 'To = Your list']], ['again', 2.5, 'Hands *off*'], ['rested', 2.5, '', ['window', 'It is *handled*']]],
  'app-tiles': ['Orbitly', 'Get the *link*', ['book', 2.5, 'One tap *for this*'], ['racks', 3, '', ['points', 'Lights', 'Off', 'Locked', 'Alarm on']], ['window', 2.5, 'The office *is asleep*'], ['skyline', 2.5, '', ['slot', 'Tomorrow', '7:00', 'All back on']]],
  'white-demo': ['Clearform', 'See the *demo*', ['signal', 2.5, 'Forms people *finish*'], ['book', 3, '', ['count', '2', 'questions, not twenty']], ['cheer', 2.5, 'Then they *book*'], ['desk', 3, '', ['slot', 'Thursday', '10:30', 'New booking']]],
  'agent-team': ['Crewless', 'Put it *to work*', ['strain', 2.5, 'The list *grew again*'], ['screens', 3.5, '', ['points', 'While you eat', 'Sort the inbox', 'Fix the sheet', 'Write the recap']], ['dinner', 2.5, 'You were *at dinner*'], ['board', 2.5, '', ['window', 'Check it *in the morning*']]],
  // Coaches and experts
  'story-line': ['Lantern Coaching', 'What is *your story?*', ['solo', 2.5, 'I was scared *to start*'], ['doubt', 3, '', ['count', '1', 'page a day']], ['garden', 2.5, 'That was *enough*'], ['sunrise', 2.5, '', ['window', 'Start *small*']]],
  'sticker-talk': ['Hey Juno', 'Tell me *yours*', ['cheer', 2.5, 'Say the *price first*'], ['book', 3.5, '', ['chat', 'How much is it?', 'Here is the price', 'Great, book me']], ['team', 2.5, 'No *awkward call*'], ['garden', 2.5, '', ['window', 'Try it *once*']]],
  'gold-archive': ['The Old Ledger', 'That’s *the story*', ['papers', 2.5, 'My first client *said no*'], ['calm', 2.5, 'So I *asked why*'], ['latenight', 3, '', ['points', 'They told me', 'Too long', 'Too vague', 'Too late']], ['cheer', 2.5, '', ['window', 'The second *said yes*']]],
  'red-bar': ['Straight Talk Studio', 'Start *today*', ['strain', 2.5, 'You are *not behind*'], ['board', 3.5, '', ['points', 'Do this today', 'Pick one thing', 'Finish it', 'Tell someone']], ['desk', 2.5, 'Then *stop*'], ['home', 2.5, '', ['window', 'Go for *a walk*']]],
  chapters: ['Second Draft', 'On to *the next one*', ['again', 2.5, 'Write it *badly first*'], ['board', 3, '', ['count', '20', 'minutes, no fixing']], ['papers', 2.5, 'Now *cut half*'], ['cheer', 2.5, '', ['window', 'That is *a draft*']]],
  'gold-serif': ['Alder & Wren', 'Let’s *talk*', ['wait', 2.5, 'Some calls *are hard*'], ['papers', 3.5, '', ['spec', 'Bring', 'The letter = Unopened is fine', 'Questions = All of them']], ['calm', 2.5, 'We read it *together*'], ['sunrise', 2.5, '', ['slot', 'Tuesday', '9:00', 'You are booked']]],
  'neon-lines': ['Afterhours Academy', 'See the *difference*', ['latenight', 2.5, 'Learn it *at night*'], ['screens', 3, '', ['points', 'Lesson one', 'Open the file', 'Break it', 'Fix it']], ['doubt', 2.5, 'Get *stuck*'], ['rested', 2.5, '', ['window', 'Then *get it*']]],
  // Creators and podcasts
  'glass-list': ['Slow Hours', 'Hear the *whole talk*', ['solo', 2.5, 'What do you do *all day?*'], ['calm', 3.5, '', ['points', 'My real day', 'Coffee', 'Doubt', 'One good hour']], ['stare', 2.5, 'That hour *counts*'], ['skyline', 3, '', ['wave', 'New episode', 'The one good hour']]],
  'red-caps': ['Loud Room', 'Hear the *rest*', ['doubt', 2.5, 'He quit *on air*'], ['wait', 2.5, 'Nobody *spoke*'], ['latenight', 3, '', ['wave', 'New episode', 'The longest pause']], ['stare', 2.5, '', ['window', 'Then he *laughed*']]],
  'pop-ups': ['Dial Tone', 'Press *play*', ['buzz', 2.5, 'Do not *call back*'], ['book', 3, '', ['chat', 'Who is this?', 'You called me', 'I did not']], ['worry', 2.5, 'It gets *stranger*'], ['window', 3, '', ['wave', 'Episode 4', 'Wrong number']]],
  'cut-paper': ['Snack Table', 'What *do you think?*', ['salad', 2.5, 'One sandwich *forever?*'], ['team', 3, '', ['points', 'We argued about', 'Bread', 'Sauce', 'Cutting it']], ['cheer', 2.5, 'Nobody *agreed*'], ['garden', 2.5, '', ['window', 'You *decide*']]],
  'cobalt-words': ['Field Trip', 'Watch the *full episode*', ['skyline', 2.5, 'We left *on Friday*'], ['savanna', 2.5, 'No *plan*'], ['lion', 3, '', ['count', '1', 'lion, very close']], ['sunrise', 2.5, '', ['window', 'We *stayed*']]],
  'yellow-hook': ['Big Small Things', 'Follow *for more*', ['tap', 2.5, 'You ignore *this sound*'], ['stare', 2.5, 'Every *night*'], ['wait', 3, '', ['points', 'It is telling you', 'Fix the tap', 'Or move']], ['rested', 2.5, '', ['window', 'Fix *the tap*']]],
  // Online shops
  'spec-sheet': ['Field Coffee', 'Find *yours*', ['rested', 2.5, 'Before *anyone talks*'], ['team', 3.5, '', ['spec', 'Morning roast', 'Taste = Cocoa, plum', 'Grind = Any', 'Ships = Friday']], ['garden', 2.5, 'Good *morning*'], ['cheer', 3, '', ['tag', '$18', 'a bag, sample price']]],
  'cozy-studio': ['Thread & Lark', 'Come and *look*', ['hammock', 2.5, 'Made for *doing nothing*'], ['rested', 3, '', ['points', 'It is', 'Soft', 'Washed', 'Big enough for two']], ['stare', 2.5, 'Look at *nothing*'], ['sunrise', 3, '', ['tag', '$64', 'a throw, sample price']]],
  report: ['Parcel & Pine', 'See what’s *new*', ['signal', 2.5, 'It is *on its way*'], ['book', 3.5, '', ['spec', 'Your order', 'Packed = Today', 'Sent = Tonight', 'Yours = Friday']], ['wait', 2.5, 'No need *to ask*'], ['garden', 2.5, '', ['window', 'It *came*']]],
  // Real estate
  'home-tour': ['Harbor Lettings', 'Come and *see it*', ['skyline', 2.5, 'Look at *that view*'], ['stare', 3, '', ['pin', 'Eighth floor', 'Two streets from the water']], ['rested', 2.5, 'Sun *all morning*'], ['sunrise', 3, '', ['tag', '$2,450', 'a month, sample price']]],
  'quiet-office': ['Stillwater Homes', 'Ask me *anything*', ['home', 2.5, 'You saw it *online*'], ['skyline', 3, '', ['count', '2', 'balconies, one for each mood']], ['stare', 2.5, 'Stand *here*'], ['forest', 3, '', ['spec', 'You get', 'Bedrooms = 3', 'Light = Morning', 'Noise = None']]],
  // Health and fitness
  countdown: ['Early Club', 'Which one *today?*', ['sunrise', 2.5, 'Up *before the sun*'], ['savanna', 3, '', ['count', '20', 'minutes, no equipment']], ['rested', 2.5, 'Breathe *out*'], ['garden', 3, '', ['points', 'Pick one', 'Walk', 'Stretch', 'Lift the dog']]],
  'word-pop': ['Openfloor Studio', 'Your *first class*', ['strain', 2.5, 'Your back *noticed*'], ['doubt', 3, '', ['points', 'Loosen', 'Neck', 'Shoulders', 'Hips']], ['rested', 2.5, 'There it *goes*'], ['cheer', 3, '', ['slot', 'Monday', '6:30', 'Mat saved']]],
  // Local business
  documentary: ['Marrow Lane', 'Save *a table*', ['stove', 2.5, 'It starts *at four*'], ['wine', 2.5, 'Nobody is *in a hurry*'], ['dinner', 3.5, '', ['spec', 'Tonight', 'First = Burnt leeks', 'Then = Slow lamb', 'Last = Honey tart']], ['salad', 2.5, '', ['window', 'Come *hungry*']]],
  salon: ['Rosewater Rooms', 'Take *an hour*', ['worry', 2.5, 'When did you *last sit?*'], ['rested', 3, '', ['count', '60', 'minutes, phone off']], ['hammock', 2.5, 'We will *hold your calls*'], ['cheer', 3, '', ['slot', 'Friday', '4:00', 'Your chair is saved']]],
  workshop: ['Oakline Repairs', 'Tell us what’s *broken*', ['tap', 2.5, 'You hear it *at night*'], ['book', 3.5, '', ['chat', 'The tap will not stop', 'Send a photo', 'Coming at four']], ['garden', 2.5, 'Listen. *Nothing.*'], ['rested', 2.5, '', ['window', 'Sleep *well*']]],
  'front-desk': ['Willow Clinic', 'Book a *first visit*', ['doubt', 2.5, 'You keep *putting it off*'], ['book', 3, '', ['slot', 'Thursday', '10:30', 'You are booked']], ['garden', 2.5, 'That was *easy*'], ['cheer', 3, '', ['points', 'Bring', 'Your card', 'Your questions']]],
};
/** One finished edit for every design, in the order of the designs. */
export const DESIGNS: Ad[] = TEMPLATES.flatMap((tpl) => {
  const [sample = '', end = '', ...beats] = (EDITS[tpl.id] ?? []) as [string, string, ...Beat[]]; if (!beats.length) return [];
  const shots: Shot[] = beats.map(([clip, seconds]) => ({ id: `${tpl.id}-${clip}`, file: `${clip}.mp4`, name: NAMES[clip] ?? 'A quiet moment', seconds }));
  const lines: Line[] = beats.map(([, , text, card]) => ({ text: card?.[0] === 'window' ? card[1] ?? '' : text, small: '', ...(card ? { card: { kind: card[0], words: card[0] === 'window' ? [''] : card.slice(1) } as Graphic } : {}) }));
  return [{ id: `design-${tpl.id}`, name: tpl.name, use: tpl.about, design: tpl.id, sample, turn: shots[0]!.id, shots, ...(tpl.music ? { mood: tpl.music } : {}), scripts: [
    { id: 'ready', name: 'Ready to edit', use: 'Every caption and card is a sample. Change them to what is true for you.', tale: 'launch-story', lines, end: { text: end, small: '' } },
    { id: 'own', name: 'Captions only', use: 'The same edit without the cards. Write every line yourself.', tale: 'launch-story', lines: beats.map(() => ({ text: '', small: '' })), end: { text: '{action}', small: '' } },
  ] }];
});
