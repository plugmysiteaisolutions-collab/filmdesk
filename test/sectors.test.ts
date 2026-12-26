import { expect, test } from 'vitest';
import { Make, makeBrand, makeChecks, makeFilm, SECTORS, story, storyFilm } from '../src/core/shop.ts';

test('every sector has a plan and a film that passes the checks, at every opening and length', () => {
  expect(SECTORS.length).toBe(100);
  expect(new Set(SECTORS.map((s) => s.id)).size).toBe(100);
  for (const s of SECTORS) {
    expect(story(s.id).id, s.id).toBe(s.id);
    expect([s.plan.where.length, s.plan.post.length], s.id).toEqual([3, 4]);
    for (const k of ['buyer', 'trigger', 'season', 'offer', 'measure'] as const) expect(s.plan[k], `${s.id} ${k}`).toBeTruthy();
    for (const opening of [0, 1, 2]) for (const length of ['full', 'short'] as const) {
      const make = Make.parse({ story: s.id, opening, length, name: s.business || 'Example Co' }), film = makeFilm(make);
      expect(makeChecks(make), `${s.id} ${opening} ${length}`).toEqual([]);
      expect(JSON.stringify(film.scenes), s.id).not.toMatch(/undefined|\{list\}|\{first\}|"LIST"|—/);
      expect(makeBrand(make).name).toBeTruthy();
    }
  }
});

test('the quick pace only shortens, and a chosen script and length reach the made film', () => {
  const brand = makeBrand(Make.parse({ story: 'food', name: 'Own Co' })), calm = storyFilm('food', brand), quick = storyFilm('food', brand, { quick: true });
  const total = (f: typeof calm) => f.scenes.reduce((n, s) => n + s.seconds, 0);
  expect(total(quick)).toBeLessThan(total(calm));
  quick.scenes.forEach((s, i) => expect(s.seconds).toBeLessThanOrEqual(calm.scenes[i]!.seconds));
  expect(storyFilm('food', brand, { opening: 1 }).scenes[0]!.headline).not.toBe(calm.scenes[0]!.headline);
  expect(storyFilm('food', brand, { length: 'short' }).scenes.length).toBeLessThan(calm.scenes.length);
});
