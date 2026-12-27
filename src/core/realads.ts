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

export const SHOTS: Shot[] = [
  { id: 'tap', file: 'tap.mp4', name: 'A dripping tap', seconds: 3, sound: 'drip' },
  { id: 'worry', file: 'worry.mp4', name: 'A worried call', seconds: 2.5, sound: 'ringing' },
  { id: 'stove', file: 'stove.mp4', name: 'The stove is on', seconds: 2.5 },
  { id: 'wait', file: 'wait.mp4', name: 'Still on the phone', seconds: 2.5, sound: 'ringing' },
  { id: 'book', file: 'book.mp4', name: 'Booking on a phone', seconds: 3, sound: 'booked' },
  { id: 'wine', file: 'wine.mp4', name: 'Wine is poured', seconds: 2.5, sound: 'pouring' },
  { id: 'dinner', file: 'dinner.mp4', name: 'Smiles at dinner', seconds: 3 },
];
/** The shot where the trouble ends. The music holds back until here. */
export const TURN = 'book';
export const END_SECONDS = 3.5;

const l = (text: string, small = ''): Line => ({ text, small });
export const SCRIPTS: Script[] = [
  { id: 'clock', name: 'Against the clock', use: 'One evening, one deadline. The time on screen does the worrying.', tale: 'problem-solution', lines: [l('The sink *gives up.*', '5:12 PM'), l('First plumber. *Voicemail.*', '5:19 PM'), l('Dinner is *already on.*', '5:24 PM'), l('Second plumber. *Voicemail.*', '5:26 PM'), l('Third one. *Book now.*', '5:31 PM'), l('*Fixed.*', '5:56 PM'), l('They *never knew.*', '6:00 PM')], end: l('Be the one *they can book.*', '{name}') },
  { id: 'old-way', name: 'The old way is over', use: 'Name what people are tired of, then say it is finished.', tale: 'old-way', lines: [l('You can stop *calling around.*'), l('Nobody *picks up.*'), l('Life *does not wait.*'), l('Nobody *calls back.*'), l('Now you *just book.*'), l('And it *gets done.*'), l('')], end: l('{action}', '{name}') },
  { id: 'pain-point', name: 'Say what everyone hates', use: 'Small annoyances, one after another, until someone fixes them.', tale: 'pain-point', lines: [l('The drip you *pretend not to hear.*'), l('The call you *keep putting off.*'), l('The dinner *already on.*'), l('Voicemail. *Again.*'), l('Or you could *just book.*'), l('*Handled.*'), l('Go and *sit down.*')], end: l('{action}', '{name}') },
  { id: 'pov', name: 'Point of view', use: 'A joke from inside the customer’s evening. Made to be sent to a friend.', tale: 'pov', lines: [l('Guests in *one hour*', 'POV'), l('Voicemail. *Again.*', 'POV'), l('Dinner is *already on*', 'POV'), l('Pretending it is *all fine*', 'POV'), l('Someone lets you *book*', 'POV'), l('It is *fixed*', 'POV'), l('Nobody *noticed*', 'POV')], end: l('{action}', '{name}') },
  { id: 'x-for-y', name: 'It is like this, for that', use: 'Explain yourself with something people already do.', tale: 'x-for-y', lines: [l('You can book *a table.*'), l('A haircut. *A flight.*'), l('A seat *at the movies.*'), l('So why *not this?*'), l('Now *you can.*'), l('Booked. *Done.*'), l('')], end: l('{action}', '{name}') },
  { id: 'own', name: 'Your own words', use: 'The film with nothing on it. Write every line yourself.', tale: 'problem-solution', lines: SHOTS.map(() => l('')), end: l('{action}', '{name}') },
];
export const script = (id: string) => SCRIPTS.find((s) => s.id === id) ?? SCRIPTS[0]!;

/** The type a real footage ad can wear. */
export const LETTERING: { id: StyleId; name: string }[] = [{ id: 'cinema', name: 'Film serif' }, { id: 'cinema-clean', name: 'Clean' }, { id: 'cinema-poster', name: 'Poster' }, { id: 'captions', name: 'Social captions' }];

const NOTE = 'Dramatization';
/** The end line as this business would say it. */
export function endLine(s: Script, brand: Pick<Brand, 'name' | 'action'>): Line {
  const fill = (t: string) => t.replace('{action}', brand.action || 'Book *yours today.*').replace('{name}', brand.name);
  return { text: fill(s.end.text).slice(0, 140), small: `${fill(s.end.small)}`.slice(0, 120) };
}
/** Builds the film. `clips` gives the stored file for each shot. */
export function realAd(ask: { script: string; lines: Line[]; end: Line; style: StyleId; clips: Record<string, string> }, brand: Pick<Brand, 'name'>): Film {
  const s = script(ask.script), turn = SHOTS.findIndex((x) => x.id === TURN);
  const scenes = SHOTS.map((x, i) => ({ id: `real-${x.id}`, role: x.name, headline: ask.lines[i]?.text ?? '', sub: ask.lines[i]?.small ?? '', visual: 'footage', assets: ask.clips[x.id] ? [ask.clips[x.id]!] : [], items: x.sound ? [`sound: ${x.sound}`] : [], seconds: x.seconds, tone: i < turn ? 'dark' : 'light' }));
  return Film.parse({
    title: `${brand.name}: ${s.name}`.slice(0, 120), style: ask.style, ownColors: true, workflow: 'real-footage',
    brief: Brief.parse({ structure: s.tale, formats: ['reel'], seconds: Math.round(SHOTS.reduce((n, x) => n + x.seconds, END_SECONDS)) }),
    // The people in the clips are actors, so the last card says so.
    scenes: [...scenes, { id: 'real-end', role: 'Ending', headline: ask.end.text, sub: [ask.end.small.trim(), NOTE].filter(Boolean).join('. '), visual: 'words', seconds: END_SECONDS, tone: 'dark' }],
  });
}
