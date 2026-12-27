import { Brief, Film, type Brand } from './schema.ts';
import type { StyleId } from './styles.ts';

/**
 * Real footage ads: a finished edit of filmed clips that anyone can put their own captions on.
 * The clips come from Coverr, whose license lets a video editor offer them to its users (https://coverr.co/license).
 * They are cropped, graded, silent and already cut to length. The film's sound is made from its timing, like every other film.
 */
export type Shot = { id: string; file: string; name: string; seconds: number; /** Made with the music, see `filmScore`. */ sound?: string };
export type Line = { text: string; /** Small words above the line, such as the time on the clock. */ small: string };
/** `tale` is the story type it belongs to, so the evidence and the checks stay in one place. */
export type Script = { id: string; name: string; use: string; tale: string; lines: Line[]; end: Line };

const l = (text: string, small = ''): Line => ({ text, small }), blank = (n: number) => Array.from({ length: n }, () => l(''));
const ask = l('{action}', '{name}'), pov = (...t: string[]) => t.map((x) => l(x, 'POV'));
const own: Script = { id: 'own', name: 'Your own words', use: 'The film with nothing on it. Write every line yourself.', tale: 'problem-solution', lines: blank(7), end: ask };
/** One finished edit. `turn` is the shot where the trouble ends: the music holds back until there. */
export type Ad = { id: string; name: string; use: string; turn: string; shots: Shot[]; scripts: Script[] };
export const END_SECONDS = 3.5;

export const ADS: Ad[] = [
  { id: 'home', name: 'Guests at six', use: 'Plumbers, cleaners, electricians and anyone people call in a hurry.', turn: 'book', shots: [
    { id: 'tap', file: 'tap.mp4', name: 'A dripping tap', seconds: 3, sound: 'drip' },
    { id: 'worry', file: 'worry.mp4', name: 'A worried call', seconds: 2.5, sound: 'ringing' },
    { id: 'stove', file: 'stove.mp4', name: 'The stove is on', seconds: 2.5 },
    { id: 'wait', file: 'wait.mp4', name: 'Still on the phone', seconds: 2.5, sound: 'ringing' },
    { id: 'book', file: 'book.mp4', name: 'Booking on a phone', seconds: 3, sound: 'booked' },
    { id: 'wine', file: 'wine.mp4', name: 'Wine is poured', seconds: 2.5, sound: 'pouring' },
    { id: 'dinner', file: 'dinner.mp4', name: 'Smiles at dinner', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Against the clock', use: 'One evening, one deadline. The time on screen does the worrying.', tale: 'problem-solution', lines: [l('The sink *gives up.*', '5:12 PM'), l('First plumber. *Voicemail.*', '5:19 PM'), l('Dinner is *already on.*', '5:24 PM'), l('Second plumber. *Voicemail.*', '5:26 PM'), l('Third one. *Book now.*', '5:31 PM'), l('*Fixed.*', '5:56 PM'), l('They *never knew.*', '6:00 PM')], end: l('Be the one *they can book.*', '{name}') },
    { id: 'old-way', name: 'The old way is over', use: 'Name what people are tired of, then say it is finished.', tale: 'old-way', lines: [l('You can stop *calling around.*'), l('Nobody *picks up.*'), l('Life *does not wait.*'), l('Nobody *calls back.*'), l('Now you *just book.*'), l('And it *gets done.*'), l('')], end: l('{action}', '{name}') },
    { id: 'pain-point', name: 'Say what everyone hates', use: 'Small annoyances, one after another, until someone fixes them.', tale: 'pain-point', lines: [l('The drip you *pretend not to hear.*'), l('The call you *keep putting off.*'), l('The dinner *already on.*'), l('Voicemail. *Again.*'), l('Or you could *just book.*'), l('*Handled.*'), l('Go and *sit down.*')], end: l('{action}', '{name}') },
    { id: 'pov', name: 'Point of view', use: 'A joke from inside the customer’s evening. Made to be sent to a friend.', tale: 'pov', lines: [l('Guests in *one hour*', 'POV'), l('Voicemail. *Again.*', 'POV'), l('Dinner is *already on*', 'POV'), l('Pretending it is *all fine*', 'POV'), l('Someone lets you *book*', 'POV'), l('It is *fixed*', 'POV'), l('Nobody *noticed*', 'POV')], end: l('{action}', '{name}') },
    { id: 'x-for-y', name: 'It is like this, for that', use: 'Explain yourself with something people already do.', tale: 'x-for-y', lines: [l('You can book *a table.*'), l('A haircut. *A flight.*'), l('A seat *at the movies.*'), l('So why *not this?*'), l('Now *you can.*'), l('Booked. *Done.*'), l('')], end: l('{action}', '{name}') },
    own,
  ] },
  { id: 'table', name: 'Forty chairs', use: 'Restaurants, cafes, bars and food trucks.', turn: 'choose', shots: [
    { id: 'empty', file: 'empty.mp4', name: 'An empty room', seconds: 3 },
    { id: 'ready', file: 'ready.mp4', name: 'Ready and waiting', seconds: 2.5 },
    { id: 'street', file: 'street.mp4', name: 'Outside, looking', seconds: 2.5 },
    { id: 'choose', file: 'choose.mp4', name: 'Choosing on a phone', seconds: 3, sound: 'booked' },
    { id: 'fire', file: 'fire.mp4', name: 'The kitchen wakes up', seconds: 2.5, sound: 'sizzle' },
    { id: 'plates', file: 'plates.mp4', name: 'Plates go out', seconds: 2.5 },
    { id: 'full', file: 'full.mp4', name: 'A full table', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Against the clock', use: 'One slow Friday that turns around. The time on screen tells the story.', tale: 'problem-solution', lines: [l('Forty chairs. *Three people.*', '7:00 PM'), l('The food *is ready.*', '7:20 PM'), l('They walked *right past.*', '7:31 PM'), l('Then someone *found us.*', '7:40 PM'), l('And told *a friend.*', '8:05 PM'), l('Who told *a table.*', '8:30 PM'), l('*Good luck* getting in.', '9:00 PM')], end: ask },
    { id: 'old-way', name: 'The old way is over', use: 'An invitation. Tell people what they can stop putting off.', tale: 'old-way', lines: [l('You can stop saying *next week.*'), l('The table *is ready.*'), l('You are *already outside.*'), l('Pick *a time.*'), l('We *light the stove.*'), l('You *sit down.*'), l('Stay *a while.*')], end: ask },
    { id: 'pov', name: 'Point of view', use: 'A joke from inside the customer’s evening. Made to be sent to a friend.', tale: 'pov', lines: pov('You said *I am not hungry*', 'The waiter *knows*', 'You read *the menu twice*', 'You *booked anyway*', 'They *heard you*', 'That one *is yours*', 'You are *not sharing*'), end: ask },
    own,
  ] },
  { id: 'shop', name: 'The last order', use: 'Shops, makers, online stores and gift sellers.', turn: 'order', shots: [
    { id: 'door', file: 'door.mp4', name: 'The shop is open', seconds: 3, sound: 'bell' },
    { id: 'alone', file: 'alone.mp4', name: 'Nobody comes in', seconds: 2.5 },
    { id: 'late', file: 'late.mp4', name: 'Late at the laptop', seconds: 2.5, sound: 'typing' },
    { id: 'order', file: 'order.mp4', name: 'An order comes in', seconds: 3, sound: 'booked' },
    { id: 'pack', file: 'pack.mp4', name: 'Packed by hand', seconds: 2.5, sound: 'tape' },
    { id: 'parcel', file: 'parcel.mp4', name: 'Out the door', seconds: 2.5 },
    { id: 'unbox', file: 'unbox.mp4', name: 'The box is opened', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Against the clock', use: 'A quiet day, a late night and one order that makes it worth it.', tale: 'problem-solution', lines: [l('Open *since nine.*', '5:40 PM'), l('Nobody *came in.*', '5:52 PM'), l('Still *at it.*', '11:08 PM'), l('*One order.*', '11:26 PM'), l('Packed *by hand.*', '8:02 AM'), l('Out *the door.*', '8:30 AM'), l('*Worth it.*', '2:15 PM')], end: ask },
    { id: 'old-way', name: 'The old way is over', use: 'Name what people are tired of when they shop, then offer the opposite.', tale: 'old-way', lines: [l('You can stop *scrolling page nine.*'), l('Somebody *already chose.*'), l('Somebody *stayed up for it.*'), l('You *pick one.*'), l('We *pack it.*'), l('It goes *out the door.*'), l('*That feeling.*')], end: ask },
    { id: 'pov', name: 'Point of view', use: 'A joke every small shop owner knows. Made to be shared by other owners.', tale: 'pov', lines: pov('You *own a small shop*', 'Moving *the same shelf again*', 'Checking orders *at midnight*', 'It *made the sound*', 'Wrapping it *like glass*', 'Goodbye, *little box*', 'They *love it*'), end: ask },
    own,
  ] },
  { id: 'office', name: 'The light still on', use: 'Accountants, agencies, software, consultants and any service for businesses.', turn: 'close', shots: [
    { id: 'window', file: 'window.mp4', name: 'One light on', seconds: 3 },
    { id: 'desk', file: 'desk.mp4', name: 'Still at the desk', seconds: 2.5, sound: 'typing' },
    { id: 'papers', file: 'papers.mp4', name: 'Too much paper', seconds: 2.5 },
    { id: 'tired', file: 'tired.mp4', name: 'Enough for one day', seconds: 2.5 },
    { id: 'close', file: 'close.mp4', name: 'Done', seconds: 3, sound: 'booked' },
    { id: 'team', file: 'team.mp4', name: 'The team again', seconds: 2.5 },
    { id: 'home', file: 'home.mp4', name: 'Out in daylight', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Against the clock', use: 'One late night at work, then the day it stops happening.', tale: 'problem-solution', lines: [l('One light *still on.*', '9:04 PM'), l('Report *almost done.*', '9:20 PM'), l('Almost done *since Tuesday.*', '9:41 PM'), l('Something *has to change.*', '10:15 PM'), l('*Something did.*', '4:55 PM'), l('Same team. *Less chasing.*', '5:10 PM'), l('Out *by six.*', '5:48 PM')], end: ask },
    { id: 'old-way', name: 'The old way is over', use: 'Four things people can stop doing, then three they get back.', tale: 'old-way', lines: [l('You can stop *staying late.*'), l('Stop *copying and pasting.*'), l('Stop *looking for the file.*'), l('Stop *asking who has it.*'), l('Close *the laptop.*'), l('Talk to *each other.*'), l('*Go home.*')], end: ask },
    { id: 'pain-point', name: 'Say what everyone hates', use: 'Small office annoyances, one after another, until someone takes them away.', tale: 'pain-point', lines: [l('The quick task *from 4 PM.*'), l('The spreadsheet called *final v9.*'), l('The form *nobody can find.*'), l('The coffee *from this morning.*'), l('Or *hand it to us.*'), l('Get *your people back.*'), l('*See you tomorrow.*')], end: ask },
    own,
  ] },
];
export const adOf = (id: string) => ADS.find((a) => a.id === id) ?? ADS[0]!;
export const scriptOf = (ad: Ad, id: string) => ad.scripts.find((s) => s.id === id) ?? ad.scripts[0]!;

/** The type a real footage ad can wear. */
export const LETTERING: { id: StyleId; name: string }[] = [{ id: 'cinema', name: 'Film serif' }, { id: 'cinema-clean', name: 'Clean' }, { id: 'cinema-poster', name: 'Poster' }, { id: 'captions', name: 'Social captions' }];

const NOTE = 'Dramatization';
/** The end line as this business would say it. */
export function endLine(s: Script, brand: Pick<Brand, 'name' | 'action'>): Line {
  const fill = (t: string) => t.replace('{action}', brand.action || 'Book *yours today.*').replace('{name}', brand.name);
  return { text: fill(s.end.text).slice(0, 140), small: `${fill(s.end.small)}`.slice(0, 120) };
}
/** Builds the film. `clips` gives the stored file for each shot. */
export function realAd(ask: { ad: string; script: string; lines: Line[]; end: Line; style: StyleId; clips: Record<string, string> }, brand: Pick<Brand, 'name'>): Film {
  const ad = adOf(ask.ad), s = scriptOf(ad, ask.script), turn = ad.shots.findIndex((x) => x.id === ad.turn);
  const scenes = ad.shots.map((x, i) => ({ id: `real-${x.id}`, role: x.name, headline: ask.lines[i]?.text ?? '', sub: ask.lines[i]?.small ?? '', visual: 'footage', assets: ask.clips[x.id] ? [ask.clips[x.id]!] : [], items: x.sound ? [`sound: ${x.sound}`] : [], seconds: x.seconds, tone: i < turn ? 'dark' : 'light' }));
  return Film.parse({
    title: `${brand.name}: ${ad.name}`.slice(0, 120), style: ask.style, ownColors: true, workflow: 'real-footage',
    brief: Brief.parse({ structure: s.tale, formats: ['reel'], seconds: Math.round(ad.shots.reduce((n, x) => n + x.seconds, END_SECONDS)) }),
    // The people in the clips are actors, so the last card says so.
    scenes: [...scenes, { id: 'real-end', role: 'Ending', headline: ask.end.text, sub: [ask.end.small.trim(), NOTE].filter(Boolean).join('. '), visual: 'words', seconds: END_SECONDS, tone: 'dark' }],
  });
}
