import { CONCEPTS } from './concepts.ts';
import { Brief, Film, type Brand } from './schema.ts';
import { MARK } from './cuts.ts';
import { cardLine, type Graphic } from './graphics.ts';
import { designed, DESIGNS, faceOfClip } from './designs.ts';
import { type Look, NICHES } from './niches.ts';
import type { StyleId } from './styles.ts';
import { CLIP, speedFor } from './pace.ts';
import { templateOf } from './talk.ts';
import { type TrickId, trickItem, trickOf, withTrick } from './tricks.ts';
import { PAUSE } from './voice.ts';
import { WAYS } from './ways.ts';

/**
 * Real footage ads: a finished edit of filmed clips that anyone can put their own captions on.
 * The clips come from Coverr, whose license lets a video editor offer them to its users (https://coverr.co/license).
 * They are cropped, graded, silent and already cut to length. The film's sound is made from its timing, like every other film.
 */
export type Shot = { id: string; file: string; name: string; seconds: number; /** Made with the music, see `filmScore`. */ sound?: string; /** `stop` holds the music while this shot plays. */ music?: string };
export type Line = { text: string; /** Small words above the line, such as the time on the clock. */ small: string; /** A moving graphic on this shot. */ card?: Graphic; /** How the shot is filmed or edited, see `tricks.ts`. */ trick?: TrickId; /** Shots whose pictures the graphic shows. */ pics?: string[] };
/** `tale` is the story type it belongs to, so the evidence and the checks stay in one place. */
export type Script = { id: string; name: string; use: string; tale: string; lines: Line[]; end: Line; /** What the narrator says over each shot, when it should not just read the captions. */ say?: string[] };

const l = (text: string, small = ''): Line => ({ text, small }), blank = (n: number) => Array.from({ length: n }, () => l(''));
const ask = l('{action}', '{name}'), pov = (...t: string[]) => t.map((x) => l(x, 'POV'));
const own: Script = { id: 'own', name: 'Your own words', use: 'The film with nothing on it. Write every line yourself.', tale: 'problem-solution', lines: blank(7), end: ask };
/** One finished edit. `turn` is the shot where the trouble ends: the music holds back until there. */
export type Ad = { id: string; name: string; use: string; turn: string; shots: Shot[]; scripts: Script[]; /** The voice the script was written for. */ narrator?: string; /** The kind of music, when it is not the usual quiet piano. */ mood?: 'nature' | 'jaunty' | 'crime' | 'calm' | 'trailer' | 'pulse' | 'warm'; /** The lettering this ad starts with, when it is not the usual film serif. */ wear?: StyleId; /** Set on the edits made for one kind of business. */ look?: Look; /** Set on the edits that show one filming or editing trick. */ way?: { style: StyleId; accent: string; group: string }; /** Set on the edits made for one of the designs in `talk.ts`, with the invented business in them. */ design?: string; sample?: string };
export const END_SECONDS = 3.5;

export const ADS: Ad[] = [
  ...NICHES, ...DESIGNS, ...WAYS, ...CONCEPTS,
  { id: 'launch', name: 'Day one', use: 'Startups, apps and founders with something to launch.', turn: 'go', shots: [
    { id: 'solo', file: 'solo.mp4', name: 'One person, one desk', seconds: 3, sound: 'typing' },
    { id: 'board', file: 'board.mp4', name: 'Drawing the plan', seconds: 2.5 },
    { id: 'doubt', file: 'doubt.mp4', name: 'A bad day', seconds: 2.5 },
    { id: 'again', file: 'again.mp4', name: 'Back to work', seconds: 2.5, sound: 'typing' },
    { id: 'go', file: 'go.mp4', name: 'Pressing go', seconds: 3, sound: 'booked' },
    { id: 'signal', file: 'signal.mp4', name: 'Good news', seconds: 2.5 },
    { id: 'cheer', file: 'cheer.mp4', name: 'A real laugh', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Day by day', use: 'From the first idea to launch day. The day count tells the story.', tale: 'problem-solution', lines: [l('One idea. *One desk.*', 'DAY 1'), l('Drawn. *Crossed out.*', 'DAY 40'), l('Nobody *wanted it.*', 'DAY 118'), l('*Again.*', 'DAY 119'), l('*Launch.*', 'DAY 300'), l('Somebody *said yes.*'), l('{name} *is live.*')], end: ask, say: ['It starts with one idea.', 'Then you throw it out.', 'Some days, nobody wants it.', 'You build it anyway.', 'And then, one day, you launch.', 'Somebody says yes.', 'Say hello to {name}.'] },
    { id: 'old-way', name: 'The old way is over', use: 'Call time on the thing you replace, then give your name.', tale: 'old-way', lines: [l('The old way *is over.*'), l('The nine tabs. *Over.*'), l('The waiting. *Over.*'), l('The busywork. *Over.*'), l('This is *{name}.*'), l('Made for *people like you.*'), l('*Come on in.*')], end: ask },
    { id: 'x-for-y', name: 'It is like this, for that', use: 'Explain a new product with things people already use.', tale: 'x-for-y', lines: [l('Music got *one app.*'), l('Taxis got *one tap.*'), l('Your work got *nine tabs.*'), l('*Until today.*'), l('This is *{name}.*'), l('It *just clicks.*'), l('*Come on in.*')], end: ask },
    { id: 'pov', name: 'Point of view', use: 'A joke every founder knows. Made to be sent to another founder.', tale: 'pov', lines: pov('You *quit your job*', 'The plan *made sense*', 'Mom asks *how it goes*', 'It is *2 AM again*', 'You *press the button*', 'A stranger *signs up*', 'The group chat *goes wild*'), end: ask },
    own,
  ] },
  { id: 'outage', name: 'Three in the morning', use: 'Developer tools, security, cloud, AI and IT services.', turn: 'calm', shots: [
    { id: 'buzz', file: 'buzz.mp4', name: 'The phone wakes up', seconds: 3, sound: 'buzz' },
    { id: 'screens', file: 'screens.mp4', name: 'Screens in the dark', seconds: 2.5, sound: 'typing' },
    { id: 'racks', file: 'racks.mp4', name: 'Blinking lights', seconds: 2.5 },
    { id: 'strain', file: 'strain.mp4', name: 'Tired eyes', seconds: 2.5 },
    { id: 'calm', file: 'calm.mp4', name: 'Fixed', seconds: 3, sound: 'booked' },
    { id: 'sunrise', file: 'sunrise.mp4', name: 'Morning', seconds: 2.5 },
    { id: 'rested', file: 'rested.mp4', name: 'A normal day', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Against the clock', use: 'One alert, one night. The time on screen does the worrying.', tale: 'problem-solution', lines: [l('Something *is down.*', '3:07 AM'), l('Nobody *knows what.*', '3:09 AM'), l('Everything *looks fine.*', '3:31 AM'), l('It is *not fine.*', '3:32 AM'), l('*Found it.*', '3:40 AM'), l('Back *before breakfast.*', '6:45 AM'), l('Nobody *noticed.*', '9:00 AM')], end: ask, say: ['It is three in the morning.', 'And something is down.', 'Everything looks fine.', 'It is not fine.', 'Then somebody finds it.', 'Back before breakfast.', 'And nobody ever knew.'] },
    { id: 'old-way', name: 'The old way is over', use: 'Call time on the thing you replace, then give your name.', tale: 'old-way', lines: [l('The 3 AM call *is over.*'), l('The guessing. *Over.*'), l('The forty dashboards. *Over.*'), l('The cold coffee. *Over.*'), l('This is *{name}.*'), l('*Sleep in.*'), l('See you *at nine.*')], end: ask },
    { id: 'pov', name: 'Point of view', use: 'A joke every engineer knows. Made to be sent to the team chat.', tale: 'pov', lines: pov('You are *on call*', 'It worked *on your machine*', 'Turn it *off and on*', 'It was *DNS*', 'It is *fixed*', 'You *saw the sunrise*', 'Nobody *will ever know*'), end: ask },
    own,
  ] },
  { id: 'office', name: 'The light still on', use: 'Business software, agencies, accountants and consultants.', turn: 'close', shots: [
    { id: 'window', file: 'window.mp4', name: 'One light on', seconds: 3 },
    { id: 'desk', file: 'desk.mp4', name: 'Still at the desk', seconds: 2.5, sound: 'typing' },
    { id: 'papers', file: 'papers.mp4', name: 'One more reminder', seconds: 2.5 },
    { id: 'tired', file: 'tired.mp4', name: 'Enough for one day', seconds: 2.5 },
    { id: 'close', file: 'close.mp4', name: 'Done', seconds: 3, sound: 'booked' },
    { id: 'team', file: 'team.mp4', name: 'The team again', seconds: 2.5 },
    { id: 'home', file: 'home.mp4', name: 'Out in daylight', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Against the clock', use: 'One late night at work, then the day it stops happening.', tale: 'problem-solution', lines: [l('One light *still on.*', '9:04 PM'), l('Report *almost done.*', '9:20 PM'), l('Almost done *since Tuesday.*', '9:41 PM'), l('Something *has to change.*', '10:15 PM'), l('*Something did.*', '4:55 PM'), l('Same team. *Less chasing.*', '5:10 PM'), l('Out *by six.*', '5:48 PM')], end: ask, say: ['One light is still on.', 'One report, almost done.', 'Almost done since Tuesday.', 'Something has to change.', 'So something did.', 'Same team. Less chasing.', 'And everybody goes home.'] },
    { id: 'old-way', name: 'The old way is over', use: 'Four things people can stop doing, then three they get back.', tale: 'old-way', lines: [l('You can stop *staying late.*'), l('Stop *copying and pasting.*'), l('Stop *looking for the file.*'), l('Stop *asking who has it.*'), l('Close *the laptop.*'), l('Talk to *each other.*'), l('*Go home.*')], end: ask },
    { id: 'pain-point', name: 'Say what everyone hates', use: 'Small office annoyances, one after another, until someone takes them away.', tale: 'pain-point', lines: [l('The quick task *from 4 PM.*'), l('The spreadsheet called *final v9.*'), l('The reminder *about the reminder.*'), l('The coffee *from this morning.*'), l('Or *hand it to us.*'), l('Get *your people back.*'), l('*See you tomorrow.*')], end: ask },
    own,
  ] },
  { id: 'home', name: 'Guests at six', use: 'Plumbers, cleaners, electricians and anyone people call in a hurry.', turn: 'book', shots: [
    { id: 'tap', file: 'tap.mp4', name: 'A dripping tap', seconds: 3, sound: 'drip' },
    { id: 'worry', file: 'worry.mp4', name: 'A worried call', seconds: 2.5, sound: 'ringing' },
    { id: 'stove', file: 'stove.mp4', name: 'The stove is on', seconds: 2.5 },
    { id: 'wait', file: 'wait.mp4', name: 'Still on the phone', seconds: 2.5, sound: 'ringing' },
    { id: 'book', file: 'book.mp4', name: 'Booking on a phone', seconds: 3, sound: 'booked' },
    { id: 'wine', file: 'wine.mp4', name: 'Wine is poured', seconds: 2.5, sound: 'pouring' },
    { id: 'dinner', file: 'dinner.mp4', name: 'Smiles at dinner', seconds: 3 },
  ], scripts: [
    { id: 'clock', name: 'Against the clock', use: 'One evening, one deadline. The time on screen does the worrying.', tale: 'problem-solution', lines: [l('The sink *gives up.*', '5:12 PM'), l('First plumber. *Voicemail.*', '5:19 PM'), l('Dinner is *already on.*', '5:24 PM'), l('Second plumber. *Voicemail.*', '5:26 PM'), l('Third one. *Book now.*', '5:31 PM'), l('*Fixed.*', '5:56 PM'), l('They *never knew.*', '6:00 PM')], end: l('Be the one *they can book.*', '{name}'), say: ['The sink gave up at five.', 'The first plumber never answered.', 'Dinner was already on.', 'Neither did the second one.', 'The third one let her book.', 'Fixed, with time to spare.', 'And the guests never knew.'] },
    { id: 'old-way', name: 'The old way is over', use: 'Name what people are tired of, then say it is finished.', tale: 'old-way', lines: [l('You can stop *calling around.*'), l('Nobody *picks up.*'), l('Life *does not wait.*'), l('Nobody *calls back.*'), l('Now you *just book.*'), l('And it *gets done.*'), l('')], end: l('{action}', '{name}') },
    { id: 'pain-point', name: 'Say what everyone hates', use: 'Small annoyances, one after another, until someone fixes them.', tale: 'pain-point', lines: [l('The drip you *pretend not to hear.*'), l('The call you *keep putting off.*'), l('The dinner *already on.*'), l('Voicemail. *Again.*'), l('Or you could *just book.*'), l('*Handled.*'), l('Go and *sit down.*')], end: l('{action}', '{name}') },
    { id: 'pov', name: 'Point of view', use: 'A joke from inside the customer’s evening. Made to be sent to a friend.', tale: 'pov', lines: [l('Guests in *one hour*', 'POV'), l('Voicemail. *Again.*', 'POV'), l('Dinner is *already on*', 'POV'), l('Pretending it is *all fine*', 'POV'), l('Someone lets you *book*', 'POV'), l('It is *fixed*', 'POV'), l('Nobody *noticed*', 'POV')], end: l('{action}', '{name}') },
    { id: 'x-for-y', name: 'It is like this, for that', use: 'Explain yourself with something people already do.', tale: 'x-for-y', lines: [l('You can book *a table.*'), l('A haircut. *A flight.*'), l('A seat *at the movies.*'), l('So why *not this?*'), l('Now *you can.*'), l('Booked. *Done.*'), l('')], end: l('{action}', '{name}') },
    own,
  ] },
];
export const adOf = (id: string) => ADS.find((a) => a.id === id) ?? CONCEPTS[0]!;
export const scriptOf = (ad: Ad, id: string) => ad.scripts.find((s) => s.id === id) ?? ad.scripts[0]!;

/** The type a real footage ad can wear. */
export const LETTERING: { id: StyleId; name: string }[] = [{ id: 'cinema', name: 'Film serif' }, { id: 'cinema-clean', name: 'Clean' }, { id: 'cinema-poster', name: 'Poster' }, { id: 'cinema-wide', name: 'Film subtitles' }, { id: 'captions', name: 'Social captions' }];

/** The captions with this business in them. */
export const linesFor = (s: Script, brand: Pick<Brand, 'name'>): Line[] => s.lines.map((x) => ({ ...x, text: x.text.replace('{name}', brand.name) }));
const spoken = (text: string) => { const t = text.replaceAll('*', '').trim(); return !t ? PAUSE : /[.!?]$/.test(t) ? t : `${t}.`; };
/** What the voice says over each shot and the last card. A shot without words stays quiet. */
export const sayFor = (s: Script, lines: Line[], end: Line, brand: Pick<Brand, 'name'>): string[] => [...lines.map((x, i) => s.say?.[i]?.replace('{name}', brand.name) ?? spoken(x.text)), lastSaid(end)];
export const lineSaid = (x: Line) => spoken(x.text);
export const lastSaid = (end: Line) => [end.text, end.small.replace(/,\s*\S+\.\S+$/, '')].map((x, i) => (i && /[/@]/.test(x) ? '' : x)).map(spoken).filter((x) => x !== PAUSE).join(' ') || PAUSE;
/** The address people can type after the ad, without the parts nobody types. */
const hostOf = (site: string) => { try { return new URL(site).hostname.replace(/^www\./, ''); } catch { return ''; } };
/** The end line as this business would say it, with where to find them. */
export function endLine(s: Script, brand: Pick<Brand, 'name' | 'action'> & Partial<Pick<Brand, 'website'>>): Line {
  const fill = (t: string) => t.replace('{action}', brand.action || 'Book *yours today.*').replace('{name}', brand.name);
  const site = s.end.small === '{name}' ? hostOf(brand.website ?? '') : '';
  return { text: fill(s.end.text).slice(0, 140), small: `${fill(s.end.small)}${site && `, ${site}`}`.slice(0, 120) };
}
/** The customer's own screen, shown right after the turn. Startups sell a product people have to see. */
export type Product = { asset: string; text: string; say?: string };
/** Builds the film. `clips` gives the stored file for each shot. */
const timed = (x: { seconds: number; from: number }, run: number) => { const speed = speedFor(x.seconds, x.from, run); return { ...(x.from ? { from: x.from } : {}), ...(speed ? { speed } : {}) }; };
export function realAd(ask: { ad: string; script: string; lines: Line[]; end: Line; style: StyleId; /** The color of the key words. Left out, it is the brand's. */ accent?: string; clips: Record<string, string>; product?: Product | undefined; /** One line for each shot, then the last card. */ say?: string[]; narrator?: string; /** Shots that show the customer's own picture or video. They lose the sound made for the clip they replace. */ own?: string[]; /** A design from `talk.ts` for the cards and the space around the picture. */ design?: string; /** The shots in the order and length someone chose, see `length.ts`. `lines`, `say`, `clips` and `own` go by its keys. Left out, it is the edit as it was made. */ cuts?: { key: string; shot: Shot; seconds: number; from?: number }[]; /** How long the customer's own videos are. Pictures are left out. */ runs?: Record<string, number> }, brand: Pick<Brand, 'name'>): Film {
  const ad = adOf(ask.ad), s = scriptOf(ad, ask.script), tpl = templateOf(ask.design ?? ''), shots = ask.cuts ? ask.cuts.map((c) => ({ ...c.shot, id: c.key, seconds: c.seconds, from: c.from ?? 0, was: c.shot.id })) : ad.shots.map((x) => ({ ...x, from: 0, was: x.id })), named = shots.findIndex((x) => x.was === ad.turn), turn = named < 0 ? Math.floor((shots.length - 1) / 2) : named;
  // A longer last line stays up long enough to read.
  const last = Math.max(END_SECONDS, Math.ceil((`${ask.end.text} ${ask.end.small}`.split(/\s+/).filter(Boolean).length / 2.7) * 2) / 2);
  const scenes = shots.map((x, i) => !x.file && !ask.own?.includes(x.id) ? { id: `real-${x.id}`, role: x.name, headline: ask.lines[i]?.text ?? '', sub: ask.lines[i]?.small ?? '', voice: ask.say?.[i] || PAUSE, visual: 'words', assets: [], items: ad.mood && !i ? [`music: ${ad.mood}`] : [], seconds: x.seconds, tone: i < turn ? 'dark' : 'light' } : ({ id: `real-${x.id}`, ...timed(x, ask.own?.includes(x.id) ? ask.runs?.[x.id] ?? 0 : CLIP), role: x.name, headline: ask.lines[i]?.text ?? '', sub: ask.lines[i]?.small ?? '', voice: ask.say?.[i] || PAUSE, visual: 'footage', assets: ask.clips[x.id] ?? ask.clips[x.was] ? [(ask.clips[x.id] ?? ask.clips[x.was])!, ...(ask.lines[i]?.card?.kind === 'photos' ? (ask.lines[i]!.pics ?? []).flatMap((p) => ask.clips[p] ?? []) : [])] : [], items: [...(x.sound && !ask.own?.includes(x.id) ? [`sound: ${x.sound}`] : []), ...(ad.mood && !i ? [`music: ${ad.mood}`] : []), ...(x.music ? [`music: ${x.music}`] : []), ...(ask.lines[i]?.card?.words.some(Boolean) || (tpl && ask.lines[i]?.card?.kind === 'window') ? [cardLine(ask.lines[i]!.card!)] : []), ...(ask.lines[i]?.trick ? [trickItem(ask.lines[i]!.trick!), ...(ask.own?.includes(x.id) || !faceOfClip(x.file) ? [] : [`face: ${faceOfClip(x.file)}`])] : [])], seconds: x.seconds, tone: i < turn ? 'dark' : 'light' }));
  const shown = ask.product ? [{ id: 'real-product', role: 'Your product', headline: ask.product.text, voice: ask.product.say || spoken(ask.product.text), visual: 'demo', assets: [ask.product.asset], seconds: 4, tone: 'light' }] : [];
  const faces = Object.fromEntries(shots.map((x) => [`real-${x.id}`, ask.own?.includes(x.id) ? undefined : faceOfClip(x.file)])), dressed = (all: Parameters<typeof designed>[0]) => (tpl ? designed(all, tpl, faces) : all).map((x) => { const id = trickOf(x.items ?? []); return id ? { ...x, items: withTrick(x.items!, id) } : x; });
  return Film.parse({
    title: `${brand.name}: ${ad.name}`.slice(0, 120), style: ask.style, accent: ask.accent ?? '', ownColors: true, workflow: 'real-footage', narrator: ask.narrator ?? '',
    brief: Brief.parse({ structure: s.tale, formats: ['reel'], seconds: Math.min(180, Math.max(6, Math.round(shots.reduce((n, x) => n + x.seconds, last + (ask.product ? 4 : 0))))) }),
    scenes: dressed([...scenes.slice(0, turn + 1), ...shown, ...scenes.slice(turn + 1), { id: 'real-end', role: 'Ending', headline: ask.end.text, sub: ask.end.small.trim(), voice: ask.say?.[shots.length] || PAUSE, visual: 'words', items: [MARK], seconds: last, tone: 'dark' }]),
  });
}
