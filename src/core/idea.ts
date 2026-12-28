import { LIBRARY, type Row } from './length.ts';
import { place } from './pitch.ts';
import { type Line, lineSaid } from './realads.ts';
import type { Brand } from './schema.ts';

/**
 * One sentence and what the business already told us, turned into a whole ad: what each shot says, what it shows, and one of our own
 * filmed clips that fits until an AI clip or the customer's own replaces it. Nothing is claimed that was not typed.
 */
export type Beat = { key: string; part: string; /** The words on screen. */ text: string; /** What the camera sees, as the video model is told. */ see: string; /** One of our clips. */ file: string; seconds: number };
export type Idea = { title: string; subject: string; beats: Beat[]; end: Line };
type Who = Pick<Brand, 'name' | 'what' | 'audience' | 'offer' | 'action' | 'website' | 'location'>;

/** What our clips show, in the words people use. */
const SHOWS: Record<string, string> = {
  again: 'typing laptop work late', board: 'plan drawing whiteboard team idea', book: 'booking phone app', buzz: 'phone night alert call', calm: 'relief done screen', cheer: 'happy laugh customer win laptop', close: 'laptop done finished day', desk: 'office work computer desk', dinner: 'dinner food restaurant friends table party guests',
  dogfield: 'dog pet run field vet grooming', doubt: 'worry problem stress think', forest: 'forest nature trees outdoor', garden: 'garden plants landscaping lawn flowers', go: 'press start launch button', hammock: 'relax holiday rest vacation', home: 'street walk outside sun', latenight: 'night late work tired', lion: 'lion animal wild', papers: 'paper bills invoice tax accounting bookkeeping',
  racks: 'server cloud security hosting', rested: 'morning coffee rest woman calm', salad: 'food salad cooking healthy kitchen restaurant cafe', savanna: 'nature travel wild', screens: 'screens code software developer engineer', signal: 'phone message app social mobile', skyline: 'city building real estate town', solo: 'one person work founder startup', stare: 'portrait face person', stove: 'kitchen cooking stove chef restaurant bakery baking bread cake pizza catering', strain: 'tired eyes headache clinic health',
  sunrise: 'sunrise morning travel sea', tap: 'tap water plumbing plumber leak plumbing bathroom repair', team: 'team people office meeting staff', tired: 'tired stress end of day', wait: 'phone waiting call', window: 'window night office light', wine: 'wine drink bar restaurant dinner', worry: 'worried call problem',
};
/** Three ways to tell it. */
export const TELLS = [['ask', 'Ask them'], ['meet', 'Introduce yourself'], ['pov', 'Point of view']] as const;
export type Tell = (typeof TELLS)[number][0];
const words = (s: string) => s.toLowerCase().match(/[a-z]{3,}/g) ?? [], stem = (w: string) => w.replace(/(ings?|ers?|es|s)$/, '');
/** Our clip that fits these words best, leaving out the ones already used. */
export function clipFor(about: string, used: string[], otherwise: string[]): string {
  const want = new Set(words(about).map(stem)), have = LIBRARY.map((s) => s.file).filter((f) => f && !used.includes(f)), score = (f: string) => words(SHOWS[f.replace('.mp4', '')] ?? '').reduce((n, w) => n + (want.has(stem(w)) ? 1 : 0), 0);
  const [best] = have.map((f) => ({ f, n: score(f) })).sort((a, b) => b.n - a.n); return best?.n ? best.f : otherwise.map((x) => `${x}.mp4`).find((f) => have.includes(f)) ?? have[0]!;
}
const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), clean = (s: string) => s.replaceAll('*', '').replace(/\s+/g, ' ').trim().replace(/[.!?,;:]+$/, ''), short = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, ''));
/** "Make me a 20 second video about our spring tune-ups" is about "our spring tune-ups". */
export function subjectOf(prompt: string): string {
  const first = clean(prompt.split(/(?<=[.!?])\s|\n/)[0] ?? ''), t = first.replace(/^(please\s+)?(can you\s+|could you\s+|i want\s+|i need\s+|we need\s+)?(make|create|generate|build|write|give|show|film|produce)?\s*(me|us)?\s*(an?|the|some)?\s*((\d+|short|quick|funny|nice|cool|new|vertical|instagram|tiktok|facebook|youtube|promo|launch)[\s-]*(seconds?|secs?|s)?\s+)*(video|ad|advert|commercial|film|reel|clip|promo)?\s*(ad|video)?\s*(for|about|on|of|showing|that shows|promoting|to promote|to sell)?\s+/i, '');
  return clean((t.length > 2 ? t : first).replace(/^(our|my|the|a|an)\s+/i, ''));
}
export function draftIdea(prompt: string, b: Who, tell: Tell = 'ask'): Idea {
  const subject = subjectOf(prompt) || clean(b.what.split(/[,.]/)[0] ?? '') || 'what you sell', name = clean(b.name) || 'Your business', offer = clean(b.offer), who = clean(b.audience), where = clean(b.location), at = where && !subject.toLowerCase().includes(where.toLowerCase()) ? ` in ${where}` : '', about = `${prompt} ${b.what}`, key = short(subject, 60), used: string[] = [];
  // Other things they said become captions word for word. They know their facts, and we do not.
  const more = prompt.split(/(?<=[.!?])\s+|\n+/).slice(1).map(clean).filter((x) => x.length > 3 && x.length <= 90).slice(0, 2);
  const beat = (part: string, text: string, see: string, otherwise: string[], match = about): Beat => { const file = clipFor(match, used, otherwise); used.push(file); return { key: `i${used.length}`, part, text, see: `${see}. Realistic footage, natural light, shallow depth of field, no on-screen text, no logos.`, file, seconds: Math.min(4, Math.max(2.5, Math.ceil((0.6 + text.split(/\s+/).length / 3.2) * 2) / 2)) }; };
  const said = { ask: [`*${up(key)}?*`, 'You *found it*', `This is *${name}*`], meet: [`Meet *${name}*`, `*${up(key)}*`, who ? `Made for *${short(who, 40)}*` : `Right here${at || ' for you'}`], pov: [`POV: you need *${key}*`, 'And you *find us*', `*${name}.* That is it.`] }[tell];
  const beats = [
    beat('Opening', said[0]!, `Close shot of ${who || 'a customer'} noticing ${subject}, a small honest reaction, slow push in`, ['stare', 'cheer'], who || 'person'),
    beat('What it is', said[1]!, `Extreme close-up of ${subject}${at}, fine texture and detail, one slow natural movement`, ['signal', 'board']),
    ...more.map((t) => beat('Your point', up(t), `${up(t)}, shown and not told, with ${subject}${at}`, ['team', 'desk'], `${t} ${subject}`)),
    beat('Who does it', said[2]!, `A skilled worker from a small business at work on ${subject}${at}, hands and tools clearly visible, gentle handheld movement`, ['team', 'solo'], b.what || about),
    beat('Your offer', offer ? `*${up(short(offer, 60))}*` : 'See it *for yourself*', `A customer enjoying ${subject}, relaxed and pleased, warm evening light, smooth slow orbit`, ['cheer', 'home'], 'happy customer relax'),
  ];
  return { title: up(short(subject, 80)), subject, beats, end: { text: clean(b.action) ? `*${up(short(clean(b.action), 60))}*` : 'Get in touch *today*', small: b.website ? `${name}, ${place(b.website)}`.slice(0, 120) : name } };
}
/** The same shots as the ad editor uses them. */
export const rowsOfIdea = (i: Idea): Row[] => i.beats.map((b, pos) => { const shot = LIBRARY.find((s) => s.file === b.file)!, line: Line = { text: b.text, small: '' }; return { key: `${b.key}-${shot.id}`, shot, seconds: b.seconds, line, say: lineSaid(line), pos }; });
/** What the AI writer is asked for: one caption for each shot. */
export const slotsOf = (i: Idea) => i.beats.map((b) => ({ label: b.part, max: 60, sample: b.text }));
