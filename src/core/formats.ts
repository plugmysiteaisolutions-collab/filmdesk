/** Where a film will be shown. `safe` is the share of each edge kept free of words, because apps put buttons there. */
export type Format = {
  id: string; name: string; where: string; w: number; h: number;
  seconds: [min: number, max: number]; safe: { top: number; right: number; bottom: number; left: number }; tip: string;
};
const tall = { top: 0.13, right: 0.12, bottom: 0.21, left: 0.07 };
const flat = { top: 0.08, right: 0.06, bottom: 0.1, left: 0.06 };
const f = (id: string, name: string, where: string, w: number, h: number, seconds: [number, number], safe: Format['safe'], tip: string): Format =>
  ({ id, name, where, w, h, seconds, safe, tip });

export const FORMATS: Format[] = [
  f('reel', 'Instagram Reel', 'Instagram, Facebook', 1080, 1920, [10, 90], tall, 'Say what it is about in the first second.'),
  f('tiktok', 'TikTok', 'TikTok', 1080, 1920, [10, 90], { ...tall, right: 0.15 }, 'Keep it plain and personal. Heavy polish can read as an ad.'),
  f('short', 'YouTube Short', 'YouTube', 1080, 1920, [15, 60], tall, 'Title it with words people search for.'),
  f('story', 'Story', 'Instagram, Facebook, WhatsApp', 1080, 1920, [6, 15], { ...tall, top: 0.15 }, 'One message and one action.'),
  f('vertical-ad', 'Vertical ad', 'Paid social', 1080, 1920, [6, 30], tall, 'Show the offer early. Many people never reach the end.'),
  f('feed', 'Feed post 4:5', 'Instagram, Facebook', 1080, 1350, [10, 60], flat, 'The first frame is also the thumbnail.'),
  f('square', 'Square', 'Facebook, LinkedIn', 1080, 1080, [10, 60], flat, 'Works on both phone and desktop feeds.'),
  f('x', 'X video', 'X', 1920, 1080, [15, 140], flat, 'Show the result in the first frame. It plays silently, so the words must carry it.'),
  f('x-tall', 'X video 4:5', 'X', 1080, 1350, [15, 140], flat, 'Takes up more of a phone screen than a wide video.'),
  f('linkedin', 'LinkedIn', 'LinkedIn', 1920, 1080, [20, 90], flat, 'Most people watch without sound, so the words must carry it.'),
  f('youtube', 'YouTube video', 'YouTube', 1920, 1080, [30, 180], flat, 'Promise the payoff in the opening line.'),
  f('website', 'Website header', 'Your website', 1920, 1080, [8, 30], flat, 'It plays silently and loops. Keep words short.'),
  f('google', 'Google Business video', 'Google Business Profile', 1920, 1080, [10, 30], flat, 'Google accepts videos up to 30 seconds here.'),
  f('screen', 'In-store screen', 'TV or lobby display', 1920, 1080, [15, 60], flat, 'No sound. Large words, slow pace, clear price.'),
];
export const format = (id: string) => FORMATS.find((x) => x.id === id) ?? FORMATS[0]!;
/** The four shapes that cover every place in FORMATS. One film is made in all of them at once. */
export const SIZES = [
  { id: 'reel', name: 'Tall 9:16', file: 'tall', where: 'Reels, TikTok, Shorts, Stories' },
  { id: 'feed', name: 'Feed 4:5', file: 'feed', where: 'Instagram and Facebook feed' },
  { id: 'square', name: 'Square 1:1', file: 'square', where: 'Facebook, LinkedIn' },
  { id: 'x', name: 'Wide 16:9', file: 'wide', where: 'X, LinkedIn, YouTube, your website' },
] as const;
/** The size a format belongs to. */
export const sizeOf = (id: string) => { const f = format(id); return SIZES.find((s) => shape(format(s.id)) === shape(f)) ?? SIZES[0]; };
/** One format for each size. The one that was picked keeps its own place in the list, because its edges differ. */
export const everySize = (picked: string) => SIZES.map((s) => (sizeOf(picked).id === s.id && FORMATS.some((f) => f.id === picked) ? picked : s.id));

/** Where a picture sits when the frame is much wider than it is, such as a phone clip in a wide video. Filling the frame would cut off most of it. Null means it fills the frame. */
export function seat(W: number, H: number, w: number, h: number) {
  if (!w || !h || (w / h) * 1.7 >= W / H) return null;
  const width = (H * w) / h; return { x: W > H * 1.2 ? Math.min(W * 0.73 - width / 2, W * 0.96 - width) : (W - width) / 2, width };
}
export const shape = (x: Pick<Format, 'w' | 'h'>) => `${x.w}x${x.h}`;
