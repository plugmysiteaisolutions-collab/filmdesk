import { expect, test } from 'vitest';
import { checkFilm } from '../src/core/checks.ts';
import { insertPart, partKeys, reword, scriptOf } from '../src/core/scenes.ts';
import { Brand, Film } from '../src/core/schema.ts';
import { shotFor } from '../src/core/filming.ts';
import { WORKFLOWS, workflowFilm } from '../src/core/workflows.ts';

const brand = Brand.parse({ name: 'Test Co', action: 'Book a visit' });
const full = (id: string) => Object.fromEntries(WORKFLOWS.find((w) => w.id === id)!.asks.map((a) => [a.id, a.list ? 'One thing\nAnother thing' : a.example]));

test('every workflow makes a film with all its parts in its own order', () => {
  for (const w of WORKFLOWS) {
    const film = workflowFilm(w.id, brand, full(w.id));
    expect(Film.parse(film).workflow).toBe(w.id);
    expect(film.scenes.map((s) => s.role)).toEqual(w.steps.map((s) => s.part));
    expect(JSON.stringify(film.scenes)).not.toMatch(/\{\w+\}/);
    expect(() => checkFilm(film, brand)).not.toThrow();
  }
});
test('nothing is made up: unanswered parts are left out and required answers are demanded', () => {
  const some = full('reviews'); delete some.r2; delete some.n3; delete some.rating;
  expect(workflowFilm('reviews', brand, some).scenes.map((s) => s.role)).toEqual(['Hype', 'Review', 'Outro']);
  expect(() => workflowFilm('price', brand, {})).toThrow(/Still needed/);
  expect(workflowFilm('board', brand, { ...full('board'), place: '' }).scenes.find((s) => s.role === 'Dates')!.sub).toBe('');
});
test('a part outside the story order is added at the end', () => {
  const scenes = workflowFilm('openings', brand, full('openings')).scenes;
  expect(insertPart(scenes, { ...scenes[0]!, id: 'x', role: 'Something else' }).at(-1)!.id).toBe('x');
});
test('each scene gets time to be read, a line to say, a filming tip and a caption to post', () => {
  for (const w of WORKFLOWS) {
    const film = workflowFilm(w.id, brand, full(w.id));
    expect(checkFilm(film, brand).filter((c) => c.level === 'fix' && /seconds/.test(c.text))).toEqual([]);
    expect(film.scenes.every((s) => s.voice && shotFor(w.id, s.role))).toBe(true);
    expect(film.caption).toContain('Book a visit');
    expect(film.hooks.length).toBeGreaterThan(0);
  }
});
test('new words on screen are read out too, unless the voice line is their own', () => {
  const scene = workflowFilm('dish', brand, full('dish')).scenes[0]!;
  expect(reword(scene, 'Say *hello*').voice).toBe('Say hello.');
  expect(reword({ ...scene, voice: 'My own words' }, 'Say hello').voice).toBeUndefined();
});
test('a suggestion sees the whole script, and pictures are kept by part', () => {
  const { scenes } = workflowFilm('dish', brand, full('dish'));
  const text = scriptOf('Dish', scenes, 1);
  expect(text.split('\n')).toHaveLength(scenes.length + 1);
  expect(text).toContain(`[rewrite this] 2. ${scenes[1]!.role}:`);
  expect(new Set(partKeys(scenes)).size).toBe(scenes.length);
});
