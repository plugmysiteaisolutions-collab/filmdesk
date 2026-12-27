import type { Brand, Film, Scene } from './schema.ts';
import { STORIES, storyFilm, WHY } from './shop.ts';

/** The order a film works in: each part sets up the next. */
export const PARTS = Object.keys(WHY).filter((r) => r !== 'Problem' && r !== 'Premise').flatMap((r) => (r === 'Bold claim' ? [r, 'Premise', 'Problem'] : [r]));

/** Which of the parts this film does not have yet. Films built another way use other names, so this is advice. */
export const missingParts = (film: Film) => PARTS.filter((p) => !film.scenes.some((s) => s.role === p));

/** Other lines for the same part, taken from the stories. `{first}` becomes the first thing the business sells. */
export function otherLines(role: string, brand: Brand): string[] {
  const first = brand.what.split(/[,;\n]/)[0]!.trim() || 'What you sell';
  const lines = STORIES.flatMap((s) => role === 'Hype' ? s.openings.map((o) => o[1]) : role === 'Problem' ? [s.problem[0]] : role === 'Bold claim' ? [s.claim] : role === 'Premise' ? [s.premise[0]] : role === 'Demo' ? s.demos.map((d) => d[1]) : role === 'Objections' ? [s.doubt[0]] : role === 'Outro' ? [`${s.action}.`] : []);
  return [...new Set(lines.map((x) => x.replace('{first}', first)))];
}

/** A ready scene for a part the film is missing, in the company's own name and colors. */
export function sceneFor(role: string, brand: Brand, id: string): Scene | null {
  for (const s of STORIES) { const found = storyFilm(s.id, brand).scenes.find((x) => x.role === role); if (found) return { ...found, id }; }
  return null;
}
/** Puts a new part where it belongs: before the first scene whose part comes later. */
export function insertPart(scenes: Scene[], scene: Scene): Scene[] {
  // A part that is not in the story order goes at the end, not ahead of everything.
  const at = PARTS.indexOf(scene.role), i = at < 0 ? -1 : scenes.findIndex((s) => PARTS.indexOf(s.role) > at), list = [...scenes];
  list.splice(i < 0 ? list.length : i, 0, scene); return list.slice(0, 24);
}

const flat = (x: string) => x.replace(/[|\n\r]+/g, ' ').trim();
/** What to paste into ChatGPT, Claude or any other assistant to have the script rewritten. */
export function aiPrompt(film: Film, brand: Brand): string {
  return [`Improve this short video script for ${brand.name}.`, brand.what ? `We sell: ${flat(brand.what)}.` : null, brand.audience ? `Our buyers: ${flat(brand.audience)}.` : null, brand.proof.length ? `Facts we can prove: ${brand.proof.map(flat).join('; ')}.` : 'Do not state any number, award or review.',
    'Keep the same number of lines in the same order. Keep on-screen words under 9 words and put *stars* around the words to highlight. Do not invent facts.', 'Reply with only these lines, in this format:', 'number | words on screen | small text | voice line', '',
    ...film.scenes.map((s, i) => `${i + 1} | ${flat(s.headline)} | ${flat(s.sub)} | ${flat(s.voice)}`)].filter((x) => x !== null).join('\n');
}
/** Reads the assistant's answer back. Lines that are not in the format are left alone. */
export function applyReply(film: Film, reply: string): { scenes: Scene[]; changed: number } {
  const scenes = [...film.scenes]; let changed = 0;
  for (const line of reply.split('\n')) {
    const m = /^\W*(\d{1,2})\s*\|(.*)$/.exec(line); if (!m) continue; const i = Number(m[1]) - 1, s = scenes[i]; if (!s) continue;
    const [headline = '', sub = '', voice = ''] = m[2]!.replace(/\|\s*$/, '').split('|').map((x) => x.trim()), next = { ...s, headline: headline.slice(0, 140) || s.headline, sub: sub.slice(0, 160), voice: voice.slice(0, 400) };
    if (next.headline !== s.headline || next.sub !== s.sub || next.voice !== s.voice) { scenes[i] = next; changed++; }
  }
  return { scenes, changed };
}

/** New words on screen. A voice line that begins by reading the old words reads the new ones; one they wrote themselves is left alone. */
export function reword(s: Scene, headline: string): Partial<Scene> {
  const bare = (x: string) => x.replaceAll('*', '').replace(/[.:,;]+$/, '').trim(), was = bare(s.headline), now = bare(headline);
  return was && now && s.voice.startsWith(was) ? { headline, voice: `${now}${s.voice.slice(was.length)}`.slice(0, 400) } : { headline };
}

/** "Hype#0", "Demo#1": names a scene by its part, so a picture stays with that part when another cut of the story is chosen. */
export const partKeys = (scenes: Scene[]) => scenes.map((s, i) => `${s.role}#${scenes.slice(0, i).filter((x) => x.role === s.role).length}`);

/** The whole script as text, with the scene to rewrite marked, so a suggestion fits what comes before and after it. */
export function scriptOf(title: string, scenes: Scene[], at: number): string {
  const line = (s: Scene, i: number) => `${i === at ? '[rewrite this] ' : ''}${i + 1}. ${s.role}: ${[s.headline, s.sub, ...s.items].filter(Boolean).join(' / ').replaceAll('*', '').replace(/\s+/g, ' ').slice(0, 160)}`;
  return [`Video: ${title}`, ...scenes.map(line)].join('\n').slice(0, 2400);
}
