import type { Brand } from './schema.ts';

/**
 * The looks a film can wear. A style sets the fonts, colors, texture and motion, and carries a blueprint:
 * the story that suits it and how to use it. 'studio' is the original look in the brand's own colors.
 * These are our own designs. No code or artwork comes from other people's videos or templates.
 */
export const STYLE_IDS = ['studio', 'editorial', 'terminal', 'bigtype', 'grid', 'glow', 'collage', 'retro', 'captions', 'receipt', 'typed', 'assemble', 'loop', 'loop-steps', 'loop-chapters', 'cinema', 'cinema-clean', 'cinema-poster', 'cinema-wide', 'captions-bold', 'captions-marker', 'captions-box', 'captions-clean', 'captions-serif', 'captions-code', 'captions-glow', 'captions-tag', 'captions-sing', 'captions-chase'] as const;
export type StyleId = (typeof STYLE_IDS)[number];
type Blueprint = { structure: string; length: string; hook: string; use: string };
export type Style = { id: StyleId; name: string; about: string; font: Brand['font'] | null; colors: Brand['colors'] | null; anim: 'rise' | 'fade' | 'type' | 'punch' | 'slide' | 'blur' | 'pop' | 'build' | 'assemble' | 'sing' | 'chase'; blueprint: Blueprint };
const c = (ink: string, paper: string, primary: string, accent: string) => ({ ink, paper, primary, accent });
const s = (id: StyleId, name: string, about: string, font: Style['font'], colors: Style['colors'], anim: Style['anim'], structure: string, length: string, hook: string, use: string): Style =>
  ({ id, name, about, font, colors, anim, blueprint: { structure, length, hook, use } });

export const STYLES: Style[] = [
  s('studio', 'Studio', 'Your brand colors and fonts, with 3D props.', null, null, 'rise', 'marketing-ad', '30 to 45 s', 'A line that makes the right person stop.', 'The full agency-style ad.'),
  s('editorial', 'Editorial', 'Serif headlines on warm paper. Calm and confident.', 'instrument', c('#1c1a17', '#f3eee3', '#1c1a17', '#c8452d'), 'fade', 'launch-story', '30 to 45 s', 'Open on one honest sentence, like a magazine headline.', 'Services, studios, consultancies, considered products.'),
  s('terminal', 'Terminal', 'Code type on black, typed out word by word.', 'jetbrains', c('#07090a', '#0e1411', '#0a0f0c', '#4cf08a'), 'type', 'dev-tool', '20 to 40 s', 'Type the problem as a command or an error.', 'Developer tools, APIs, AI agents.'),
  s('bigtype', 'Big type', 'Huge capitals on solid color. Reads with the sound off.', 'anton', c('#0b0b0b', '#fff6e8', '#0b0b0b', '#ff4a1c'), 'punch', 'teaser', '10 to 20 s', 'Three words or fewer, moving in the first frame.', 'Teasers, waitlists, announcements.'),
  s('grid', 'Clean grid', 'Thin grid lines, sharp type, one blue.', 'space', c('#0d1117', '#f7f8fa', '#0d1117', '#2f6bff'), 'slide', 'feature-drop', '20 to 30 s', 'Name the new thing and show it at once.', 'Software features and product updates.'),
  s('glow', 'Glow', 'Near black with soft violet light.', 'sora', c('#0a0714', '#f4f2ff', '#0d0820', '#a78bfa'), 'blur', 'launch-story', '30 to 45 s', 'A bold claim, then the product.', 'AI products and big launches.'),
  s('collage', 'Collage', 'Paper, marker highlights and handwritten notes.', 'bricolage', c('#22201c', '#f6f0e4', '#22201c', '#ffd23f'), 'pop', 'problem-solution', '20 to 30 s', 'Say the annoyance the way a customer says it.', 'Consumer apps, shops, food, creators.'),
  s('retro', 'Retro window', 'Old desktop windows and blocky borders.', 'spacemono', c('#14213d', '#fdf6e3', '#1f6f78', '#ff8fab'), 'pop', 'feature-drop', '15 to 30 s', 'Show the old way as a pop-up, then close it.', 'Playful software and side projects.'),
  s('captions', 'Founder captions', 'Your filmed footage with boxed captions low on screen.', 'montserrat', c('#101010', '#ffffff', '#101010', '#ffd400'), 'pop', 'founder-launch', '30 to 60 s', 'Look at the camera and say who it is for.', 'Founder videos and behind the scenes.'),
  s('receipt', 'Numbers', 'Ledger paper and monospace figures for proof.', 'spacemono', c('#111111', '#fbfaf4', '#111111', '#12a150'), 'type', 'traction', '15 to 25 s', 'Lead with one number you can prove.', 'Traction updates, pricing, before and after.'),
  s('typed', 'Typed line', 'A sentence builds word by word, the key words get a red underline, then a bold title card.', 'space', c('#111111', '#faf7ee', '#111111', '#e8321f'), 'build', 'teaser', '8 to 12 s', 'One plain sentence, building from the first frame: "We made a *thing that does X.*"', 'Product and tool launches on X.'),
  s('assemble', 'Assemble', 'Scattered words fly together into one clean line on white.', 'outfit', c('#161616', '#ffffff', '#161616', '#e08300'), 'assemble', 'launch-story', '20 to 40 s', 'Say what is not the problem, then what is.', 'Model and app announcements.'),
  s('loop', 'Story loop', 'Big centered words on black, with nothing else on screen.', 'montserrat', c('#050506', '#f4f4f6', '#2a2f4a', '#ffd23f'), 'pop', 'problem-solution', '20 to 40 s', 'Stakes: one person, what they stand to lose, and a clock running.', 'Stakes, a big question, a head fake, then a re-hook that opens the next loop.'),
  s('loop-steps', 'Story loop: green', 'The same story in deep green, with words that rise into place.', 'outfit', c('#04120f', '#f2fbf7', '#0d3b30', '#6ef2b4'), 'rise', 'problem-solution', '20 to 40 s', 'Stakes first: who, what is at risk, and by when.', 'How-it-works stories and services with steps.'),
  s('loop-chapters', 'Story loop: highlight', 'The same story in plum, with the key words in a solid highlight.', 'bricolage', c('#170b12', '#fff6f8', '#4a1830', '#ff8a5c'), 'punch', 'problem-solution', '20 to 40 s', 'A moment with a deadline, in the first second.', 'Short, punchy posts watched with the sound off.'),
  s('cinema', 'Film serif', 'Tall serif titles low on real footage, like the titles of a film.', 'instrument', null, 'fade', 'problem-solution', '15 to 30 s', 'A small moment going wrong, with the time on the clock.', 'Ads cut from real filmed clips.'),
  s('cinema-clean', 'Film clean', 'Small, plain titles that leave the picture alone.', 'inter', null, 'fade', 'problem-solution', '15 to 30 s', 'Start on a close-up and say very little.', 'Ads where the footage does the talking.'),
  s('cinema-poster', 'Film poster', 'Huge condensed capitals across the bottom of the picture.', 'anton', null, 'rise', 'pain-point', '10 to 25 s', 'Three words or fewer over a moving picture.', 'Bold ads watched with the sound off.'),
  s('cinema-wide', 'Film subtitles', 'A wide film frame with black bars and small slanted yellow subtitles.', 'instrument', null, 'fade', 'problem-solution', '20 to 45 s', 'Open on one quiet picture and let the voice begin.', 'Story ads told by a voice.'),
  s('captions-bold', 'Captions: bold', 'Heavy capitals with a dark edge over your video.', 'anton', null, 'punch', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Clips from talks and podcasts, launches, gyms.'),
  s('captions-marker', 'Captions: highlighter', 'Your key words get a marker behind them.', 'bricolage', null, 'pop', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Shops, travel, teaching.'),
  s('captions-box', 'Captions: boxed', 'White words in dark boxes, readable on any picture.', 'montserrat', null, 'pop', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Anyone talking to the camera.'),
  s('captions-clean', 'Captions: clean', 'Small, plain words that leave the picture alone.', 'inter', null, 'fade', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Software, finance, clinics.'),
  s('captions-serif', 'Captions: magazine', 'Tall serif words, the key ones in italics.', 'instrument', null, 'fade', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Law, homes, food, beauty.'),
  s('captions-code', 'Captions: terminal', 'Code lettering in a dark window, typed out.', 'jetbrains', null, 'type', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Developer tools and security.'),
  s('captions-glow', 'Captions: glow', 'Words with soft light around them.', 'sora', null, 'blur', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'AI products.'),
  s('captions-tag', 'Captions: label tape', 'Words on strips of colored tape.', 'spacemono', null, 'slide', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Trades and workshops.'),
  s('captions-sing', 'Captions: word lights up', 'The whole line shows, and each word lights up as it is said.', 'montserrat', null, 'sing', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Any video with a voice.'),
  s('captions-chase', 'Captions: moving box', 'A colored box moves from word to word with the voice.', 'montserrat', null, 'chase', 'founder-launch', '15 to 60 s', 'Start on the strongest sentence.', 'Fast talkers, tips and lists.'),
];
export const style = (id: string | undefined) => STYLES.find((x) => x.id === id) ?? STYLES[0]!;
/** The brand as this film wears it. Every drawing of a scene starts here. */
export function styled(brand: Brand, film: { style?: string; ownColors?: boolean; accent?: string }): Brand {
  const x = style(film.style); if (x.id === 'studio') return brand;
  return { ...brand, style: x.id, font: x.font ?? brand.font, colors: { ...(film.ownColors ? brand.colors : x.colors ?? brand.colors), ...(film.accent ? { accent: film.accent } : {}) } };
}

/** Cuts each scene to the time it takes to read, so words never sit still. It only ever shortens. Footage keeps its length. */
export function tighten<S extends { visual: string; headline: string; sub: string; items: string[]; seconds: number }>(scenes: S[]): S[] {
  return scenes.map((x, i) => {
    if (x.visual === 'footage' || x.visual === 'demo') return x;
    const textOnly = x.visual === 'words' || x.visual === 'logo', count = `${x.headline} ${x.sub}`.trim().split(/\s+/).length;
    const need = textOnly ? 0.8 + count / 3.2 : 2 + Math.min(4, x.items.length) * 0.35, most = i === scenes.length - 1 ? Math.max(2.5, need) : need;
    return { ...x, seconds: Math.max(1.5, Math.min(x.seconds, Math.ceil(most * 2) / 2)) };
  });
}
