import { expect, it } from 'vitest';
import { ADS, endLine, linesFor, realAd } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';
import { VOICE_IDS } from '../src/core/voice.ts';
import { filmScore, turnOf } from '../src/render/music.ts';

// Writing the music is the slow part, so these run in their own file, beside the other tests.
const brand = Brand.parse({ name: 'Oakline Repairs', action: 'Book online' }), clips = Object.fromEntries(ADS.flatMap((a) => a.shots).map((s) => [s.id, `id-${s.id}`]));
it.each(ADS.filter((x) => x.mood && !x.design).map((a) => [a.id, a] as const))('gives %s its own music, and holds it back where the joke needs quiet', (id, a) => {
  const s = a.scripts[0]!, film = realAd({ ad: id, script: s.id, lines: linesFor(s, brand), end: endLine(s, brand), style: 'cinema', clips }, brand), { left, rate } = filmScore(film.scenes, turnOf('cinema', film.scenes)!);
  expect(film.scenes[0]!.items).toContain(`music: ${a.mood}`); expect(left.every(Number.isFinite)).toBe(true); if (a.narrator || !(a.look || a.way)) expect(VOICE_IDS).toContain(a.narrator);
  let at = 0; for (const x of film.scenes) { if (x.items.includes('music: stop') && !x.items.some((i) => i.startsWith('sound'))) expect(left.slice((at + 0.1) * rate, (at + x.seconds - 0.1) * rate).reduce((m, v) => Math.max(m, Math.abs(v)), 0), x.id).toBeLessThan(0.001); at += x.seconds; }
}, 60_000);
