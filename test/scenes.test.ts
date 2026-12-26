import { expect, test } from 'vitest';
import { Brand } from '../src/core/schema.ts';
import { aiPrompt, applyReply, insertPart, missingParts, otherLines, PARTS, sceneFor } from '../src/core/scenes.ts';
import { storyFilm } from '../src/core/shop.ts';

const brand = Brand.parse({ name: 'Own Company', what: 'Websites, Payments, Booking, Marketing' });
test('parts follow the story order and a missing one goes back in its place', () => {
  expect(PARTS).toEqual(['Hype', 'Credibility', 'Bold claim', 'Premise', 'Problem', 'Demo', 'Objections', 'Outro']);
  const film = storyFilm('local', brand), without = { ...film, scenes: film.scenes.filter((s) => s.role !== 'Problem') };
  expect(missingParts(without)).toContain('Problem');
  const back = insertPart(without.scenes, sceneFor('Problem', brand, 'new')!), at = back.findIndex((s) => s.id === 'new');
  expect(back[at - 1]!.role).toBe('Premise'); expect(back[at + 1]!.role).toBe('Demo');
});
test('every part with words has other lines', () => {
  for (const p of PARTS.filter((x) => x !== 'Credibility')) expect(otherLines(p, brand).length).toBeGreaterThan(1);
});
test('an assistant can rewrite the script and junk is ignored', () => {
  const film = storyFilm('local', brand);
  expect(aiPrompt(film, brand)).toContain('1 | ');
  const r = applyReply(film, 'Sure!\n1 | New *opening* | small | say this\n99 | nothing | | \nhello');
  expect(r.changed).toBe(1); expect(r.scenes[0]!.headline).toBe('New *opening*'); expect(r.scenes[1]).toEqual(film.scenes[1]);
  expect(applyReply(film, aiPrompt(film, brand)).changed).toBe(0);
});
