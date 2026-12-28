import { STYLE_IDS } from './styles.ts';
import { z } from 'zod';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a six-digit hex color such as #0b543b');
const line = (max: number) => z.string().trim().max(max);

export const Brand = z.object({
  name: line(80).min(1, 'Give the business a name'),
  website: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
  what: line(400).default(''),
  audience: line(300).default(''),
  location: line(120).default(''),
  industry: line(60).default('other'),
  voice: line(300).default('Plain, friendly and direct.'),
  offer: line(300).default(''),
  action: line(120).default(''),
  /** The last line of every ad, with *stars* around the words to highlight. */
  tagline: line(80).default(''),
  /** Facts the business can back up. Scripts may only claim what is in here. */
  proof: z.array(line(240)).max(20).default([]),
  avoid: line(300).default(''),
  colors: z.object({ ink: hex, paper: hex, primary: hex, accent: hex })
    .default({ ink: '#12131a', paper: '#f5f5f4', primary: '#15171a', accent: '#ff6a45' }),
  logo: z.string().default(''),
  /** Uploaded pictures of a website and of a product screen. Films show them in the laptop and on the monitor, with the note under the headline. */
  screens: z.object({ site: z.string().default(''), app: z.string().default(''), note: line(70).default('') }).default({ site: '', app: '', note: '' }),
  font: z.enum(['outfit', 'anton', 'montserrat', 'inter', 'instrument', 'jetbrains', 'space', 'sora', 'bricolage', 'spacemono']).default('outfit'),
  /** Set only while drawing a styled film. */
  style: z.string().max(30).optional(),
});
export type Brand = z.infer<typeof Brand>;

export const VISUALS = {
  desk: 'Unpaid bills on a desk at night, a phone lighting up. For business owners, about the cost of a problem.',
  search: 'A phone where someone is searching for help. Item 1 is what they type.',
  clutter: 'A pile of papers, notes, a locked card reader. For too many tools or too much hassle.',
  tiles: 'A wall of 3D tiles, one per item. For everything you offer. Needs 4 to 18 items.',
  dashboard: 'A dashboard with cards floating in front of it. Upload a real screen, or show a sample. Items are up to 3 cards, "Title | detail".',
  hub: 'Your brand in the middle with everything it connects to around it. 3 to 8 items.',
  growth: 'A small shop growing into a tall building, step by step. 3 or 4 items, one per stage.',
  network: 'A head office linked to its locations or teams. 3 to 6 items.',
  website: 'A laptop opening on a website. Uses an uploaded screenshot, or a simple page in your colors.',
  phones: 'Three phones on stands. Uses uploaded images, or designed posts in your colors.',
  payment: 'A card tapping a card reader that turns to Paid. Item 1 is the amount.',
  chat: 'A phone conversation with two pop-out bubbles. Items are the messages in order.',
  cards: 'Floating 3D cards. For steps, reasons, services or prices. 2 to 4 items, "Title | detail".',
  offer: 'One big 3D price or offer tag. Item 1 is the big text, item 2 the small print, item 3 a name in place of yours.',
  review: 'A 3D review card. Item 1 is the exact customer quote, item 2 the customer name.',
  booking: 'A 3D calendar with a day picked out. Item 1 is the time slot, item 2 the title.',
  logo: 'Your name or logo as a 3D badge. For the ending.',
  footage: 'Your own photo or video, full screen. Needs an upload.',
  demo: 'Your screen recording or screenshot in a window, with a cursor that clicks and a camera that zooms. Needs an upload.',
  words: 'Only the words, large, on your brand color.',
  stat: 'One big number. Item 1 is the number. Only use a number listed in your facts.',
} as const;
export type VisualType = keyof typeof VISUALS;
export const VisualType = z.enum(Object.keys(VISUALS) as [VisualType, ...VisualType[]]);

export const Scene = z.object({
  id: z.string().min(1),
  role: line(40),
  /** *stars* mark the words shown in the accent color. */
  headline: line(140),
  sub: line(160).default(''),
  voice: line(400).default(''),
  seconds: z.number().min(1).max(60),
  /** Footage only: how far into the clip this scene starts, so one long clip can run across several scenes. */
  from: z.number().min(0).max(3600).default(0),
  /** Footage only: a clip that has to last longer than it is plays slower. Left out, it plays as it was filmed. */
  speed: z.number().min(0.25).max(4).optional(),
  visual: VisualType,
  items: z.array(line(160)).max(18).default([]),
  assets: z.array(z.string()).max(6).default([]),
  /** A picture of your own behind the words, on any kind of scene, and which part of it to keep in view. */
  photo: z.string().max(80).optional(),
  focus: z.enum(['center', 'top', 'bottom', 'left', 'right']).optional(),
  tone: z.enum(['dark', 'light', 'bold']).default('dark'),
});
export type Scene = z.infer<typeof Scene>;

export const Brief = z.object({
  goal: z.enum(['leads', 'bookings', 'sales', 'awareness', 'launch', 'retention', 'hiring']).default('leads'),
  structure: z.string().default('launch-story'),
  formats: z.array(z.string()).min(1).max(12).default(['reel']),
  seconds: z.number().int().min(6).max(180).default(30),
  topic: line(400).default(''),
  offer: line(300).default(''),
  action: line(120).default(''),
  notes: line(1000).default(''),
});
export type Brief = z.infer<typeof Brief>;

export const Film = z.object({
  title: line(120).min(1),
  brief: Brief,
  style: z.enum(STYLE_IDS).default('studio'),
  /** Keep the brand's colors inside a style. */
  ownColors: z.boolean().default(false),
  /** The color of the key words, when it is not the brand's or the style's. */
  accent: z.union([z.literal(''), hex]).default(''),
  /** The voice this film starts with: a made voice, `own:` and the id of a recording, or none. */
  narrator: z.string().max(90).default(''),
  /** Clips with quick captions have the most. */ scenes: z.array(Scene).min(1).max(60),
  hooks: z.array(line(140)).max(8).default([]),
  caption: line(2200).default(''),
  hashtags: z.array(line(40)).max(15).default([]),
  status: z.enum(['draft', 'ready', 'published']).default('draft'),
  /** The scene-by-scene workflow this film came from, so its parts keep that order. */
  workflow: line(40).default(''),
  /** The website this ad was bought for. Set when it is made, and it cannot be changed after. */
  site: line(253).optional(),
});
export type Film = z.infer<typeof Film>;

export const Post = z.object({
  filmId: z.string().default(''),
  /** The picture to post, when it is not a film. */
  cardId: z.string().default(''),
  title: line(160).min(1),
  channel: z.enum(['x', 'instagram', 'tiktok', 'youtube', 'facebook', 'linkedin', 'google', 'website', 'email', 'whatsapp', 'in-store']),
  date: z.iso.date(),
  caption: line(2200).default(''),
  destination: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
  status: z.enum(['idea', 'planned', 'posted']).default('planned'),
});
export type Post = z.infer<typeof Post>;

const count = z.number().int().min(0).max(1e10).default(0);
const money = z.number().min(0).max(1e9).default(0);
export const Result = z.object({
  postId: z.string().min(1),
  date: z.iso.date(),
  views: count,
  /** Viewers still watching after three seconds. */
  held3s: count,
  completed: count,
  likes: count, comments: count, saves: count, shares: count,
  clicks: count, leads: count, sales: count,
  revenue: money, spend: money,
});
export type Result = z.infer<typeof Result>;

export type Saved<T> = T & { id: string; updatedAt: string; version: number };
