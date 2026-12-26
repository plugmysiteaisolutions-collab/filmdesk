import { expect, test } from 'vitest';
import { Make, makeBrand, makeChecks, makeFilm, SECTORS, story } from '../src/core/shop.ts';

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
