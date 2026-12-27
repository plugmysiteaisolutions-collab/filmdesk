import type { LengthId } from './moments.ts';
import type { StyleId } from './styles.ts';

/**
 * One look for each kind of business: the captions, the color of the key words, the music, how long a clip runs and what
 * its last card asks for. Someone picks what they do, and everything else is set. All of it can still be changed.
 */
export const LOOKS: { id: StyleId; name: string }[] = [
  { id: 'captions-bold', name: 'Bold' }, { id: 'captions-marker', name: 'Highlighter' }, { id: 'captions-box', name: 'Boxed' }, { id: 'captions-clean', name: 'Clean' },
  { id: 'captions-serif', name: 'Magazine' }, { id: 'captions-code', name: 'Terminal' }, { id: 'captions-glow', name: 'Glow' }, { id: 'captions-tag', name: 'Label tape' },
  { id: 'captions-sing', name: 'Word lights up' }, { id: 'captions-chase', name: 'Moving box' },
];
export const MOODS = [{ id: 'pulse', name: 'Electronic' }, { id: 'warm', name: 'Warm piano' }, { id: 'jaunty', name: 'Cheerful' }, { id: 'calm', name: 'Calm' }, { id: '', name: 'No music' }] as const;
export type MoodId = (typeof MOODS)[number]['id'];
export type Preset = { id: string; name: string; group: string; look: StyleId; accent: string; music: MoodId; length: LengthId; /** The line on the last card, with *stars* around the key words. */ end: string; /** Why it looks like this. */ why: string };
const p = (group: string, id: string, name: string, look: StyleId, accent: string, music: MoodId, length: LengthId, end: string, why: string): Preset => ({ id, name, group, look, accent, music, length, end, why });

const T = 'Startups and tech', H = 'Homes and cars', C = 'Care and advice', F = 'Food, shops and leisure';
export const PRESETS: Preset[] = [
  p(T, 'startup', 'Startup launch', 'captions-bold', '#ff7a4d', 'pulse', 'short', 'See what we *built*', 'Big words and a quick beat, for people scrolling past.'),
  p(T, 'saas', 'Software and SaaS', 'captions-clean', '#7db4ff', 'pulse', 'short', 'See it *work*', 'Small, tidy captions that leave room for the product.'),
  p(T, 'ai', 'AI product', 'captions-glow', '#c4a5ff', 'pulse', 'short', 'Try it *yourself*', 'Soft light around the words, like the product launches people share.'),
  p(T, 'devtools', 'Developer tools', 'captions-code', '#5cf598', 'pulse', 'medium', 'Read the *docs*', 'Code lettering that types itself out.'),
  p(T, 'security', 'IT and security', 'captions-code', '#6fe3ff', 'calm', 'medium', 'Talk to an *engineer*', 'Code lettering in cool blue, with quiet music.'),
  p(T, 'fintech', 'Finance software', 'captions-clean', '#7fe0b0', 'warm', 'medium', 'See how it *works*', 'Plain and steady. Money needs calm.'),
  p(T, 'shop-online', 'Online brand', 'captions-chase', '#ffd84d', 'jaunty', 'short', 'Find *yours*', 'A bright box that moves with the voice, word by word.'),
  p(T, 'agency', 'Agency or studio', 'captions-serif', '#ffb199', 'pulse', 'medium', 'Tell us what you’re *making*', 'Magazine lettering with a modern beat.'),
  p(T, 'creator', 'Podcast or creator', 'captions-sing', '#ffe14d', '', 'medium', 'Hear the *whole thing*', 'Each word lights up as it is said, without music, so the talk leads.'),
  p(H, 'hvac', 'Heating, cooling and plumbing', 'captions-tag', '#ffc933', 'warm', 'short', 'Tell us what’s *broken*', 'Labels like the ones on a toolbox.'),
  p(H, 'construction', 'Construction and remodeling', 'captions-tag', '#ff9a3d', 'pulse', 'medium', 'Show us *your space*', 'Site-orange labels over the work.'),
  p(H, 'landscaping', 'Landscaping', 'captions-tag', '#b5e36b', 'jaunty', 'short', 'Send us *a photo*', 'Leaf-green labels and cheerful music.'),
  p(H, 'cleaning', 'Cleaning', 'captions-box', '#8fe3ff', 'jaunty', 'short', 'Get your *price*', 'Neat boxes in fresh blue.'),
  p(H, 'auto', 'Auto repair', 'captions-bold', '#ff8f7a', 'warm', 'short', 'Tell us what you *hear*', 'Garage-sized capitals.'),
  p(H, 'real-estate', 'Real estate', 'captions-serif', '#f0d39a', 'warm', 'medium', 'Come and *see it*', 'Magazine lettering with a touch of gold.'),
  p(C, 'dental', 'Dental practice', 'captions-box', '#9ff0e0', 'calm', 'short', 'Book a *first visit*', 'Soft mint and quiet music, for nervous people.'),
  p(C, 'health', 'Clinic or practice', 'captions-clean', '#9fd8ff', 'calm', 'medium', 'Ask us *anything*', 'Easy to read, with nothing shouting.'),
  p(C, 'legal', 'Law firm', 'captions-serif', '#e3d6bd', 'calm', 'medium', 'Know *where you stand*', 'Serif lettering and slow music. It reads like advice.'),
  p(C, 'accounting', 'Accounting', 'captions-clean', '#ffd98a', 'calm', 'medium', 'Bring us *the receipts*', 'Plain captions with warm key words.'),
  p(C, 'professional', 'Professional services', 'captions-box', '#ffd84d', 'warm', 'medium', 'Tell us *the problem*', 'Boxed captions that read well on LinkedIn.'),
  p(C, 'education', 'Education and tutoring', 'captions-marker', '#a8f0a0', 'warm', 'medium', 'Try *one lesson*', 'A highlighter, the way people study.'),
  p(F, 'restaurant', 'Restaurant or café', 'captions-serif', '#ffb37a', 'jaunty', 'short', 'Save *a table*', 'Menu lettering that leaves the food in view.'),
  p(F, 'beauty', 'Beauty and wellness', 'captions-serif', '#ffc4d6', 'calm', 'short', 'Take *an hour*', 'Soft serif words in blush.'),
  p(F, 'fitness', 'Gym or studio', 'captions-bold', '#c8ff4d', 'pulse', 'short', 'Come to *one class*', 'Heavy capitals in bright lime, on the beat.'),
  p(F, 'retail', 'Shop or retail', 'captions-marker', '#ffb3c7', 'jaunty', 'short', 'Come and *look*', 'A pink marker over the good parts.'),
  p(F, 'travel', 'Travel and events', 'captions-marker', '#8fe8ff', 'warm', 'short', 'Come *with us*', 'Sky-blue marker with warm music.'),
  p('Anything else', 'other', 'Something else', 'captions-box', '#ffb38a', 'warm', 'short', 'Get *in touch*', 'Boxed captions that work for anyone.'),
];
export const presetOf = (id: string) => PRESETS.find((x) => x.id === id) ?? PRESETS.at(-1)!;

const NAMES: [RegExp, string][] = [
  [/\b(?:ai|artificial intelligence|machine learning|chatbots?|llms?)\b/i, 'ai'], [/\b(?:developers?|apis?|sdk|devops|open.source|infrastructure)\b/i, 'devtools'], [/\b(?:cyber|security|it support|managed it)\b/i, 'security'], [/\b(?:fintech|payments?|banking|invoicing)\b/i, 'fintech'],
  [/\b(?:saas|software|app|apps|platform|crm|dashboard)\b/i, 'saas'], [/\b(?:podcasts?|creators?|youtube|newsletter)\b/i, 'creator'], [/\b(?:agency|branding|marketing|web design|websites?)\b/i, 'agency'], [/\bstart.?up\b/i, 'startup'],
  [/\b(?:plumb\w*|heating|hvac|cooling|air condition\w*|electric\w*|boilers?)\b/i, 'hvac'], [/\b(?:remodel\w*|construction|roof\w*|kitchens|kitchen (?:remodel\w*|cabinets?|design)|builders?|contractor)\b/i, 'construction'], [/\b(?:landscap\w*|lawns?|garden\w*|trees?)\b/i, 'landscaping'], [/\bclean(?:ing|ers?)\b/i, 'cleaning'], [/\b(?:auto|cars?|mechanic|garage|tires?)\b/i, 'auto'], [/\b(?:real estate|realtor|homes for sale|property|rentals?)\b/i, 'real-estate'],
  [/\b(?:jiu.?jitsu|bjj|martial arts|karate|boxing|crossfit|dojo)\b/i, 'fitness'], [/\b(?:dental|dentists?|teeth)\b/i, 'dental'], [/\b(?:clinic|doctor|health|therapy|medical|physio\w*)\b/i, 'health'], [/\b(?:law|lawyers?|attorneys?|legal)\b/i, 'legal'], [/\b(?:accounting|accountants?|bookkeep\w*|tax)\b/i, 'accounting'], [/\b(?:tutor\w*|school|lessons?|courses?|education)\b/i, 'education'],
  [/\b(?:restaurants?|caf[eé]|coffee|baker(?:y|ies)|food|catering|bar|kitchen|dining|menu|pizz\w+|babka|bread)\b/i, 'restaurant'], [/\b(?:salon|beauty|spa|hair|nails|skin|barber)\b/i, 'beauty'], [/\b(?:gym|fitness|yoga|pilates|training studio)\b/i, 'fitness'], [/\b(?:online store|e.?commerce|shopify)\b/i, 'shop-online'], [/\b(?:shop|store|boutique|gifts?)\b/i, 'retail'], [/\b(?:travel|tours?|trips?|events?|weddings?|hotel)\b/i, 'travel'], [/\b(?:consult\w*|services|advis\w*)\b/i, 'professional'],
];
/** A first guess from what a business says it does. The person can change it. */
export const guessPreset = (what: string) => presetOf(NAMES.find(([r]) => r.test(what))?.[1] ?? 'other');
/** The same guess from several texts. The first one that says enough decides, so put the clearest first. */
export const guessFrom = (texts: string[]) => texts.map(guessPreset).find((x) => x.id !== 'other') ?? presetOf('other');
/** What a business says about itself in the studio, as a preset. */
export const presetFor = (b: { name: string; what: string; industry: string }) => PRESETS.find((x) => x.id === b.industry && x.id !== 'other') ?? guessFrom([b.what, b.name]);

const SMALL = new Set('about after again also until always another anything around because been before being between both could does doing down each even every from going gonna have having here into just kind like little make many maybe more most much only other over people really same should some something sometimes still stuff such than that their them then there these they thing things think this those through very want wanted well were what when where which while will with without would your you’re you\'re they\'re that\'s it\'s don\'t didn\'t can\'t'.split(' '));
/** Puts *stars* around the one part of a caption worth lighting up: a number, or its longest telling word. */
export function lit(text: string): string {
  if (text.includes('*')) return text; const words = text.split(' '), bare = words.map((w) => w.replace(/^[^\p{L}\p{N}$£€]+|[^\p{L}\p{N}%]+$/gu, ''));
  let k = bare.findIndex((w) => /\d/.test(w)); if (k < 0) { let most = 4; bare.forEach((w, i) => { if (w.length > most && !SMALL.has(w.toLowerCase())) { most = w.length; k = i; } }); }
  return k < 0 ? text : words.map((w, i) => (i === k ? w.replace(bare[k]!, (x) => `*${x}*`) : w)).join(' ');
}
