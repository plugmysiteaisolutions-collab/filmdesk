import { expect, test } from 'vitest';
import { Brand } from '../src/core/schema.ts';
import { Make, makeFilm, STORIES, storyFilm } from '../src/core/shop.ts';

test('an order saved before clips existed still draws', () => {
  const { clips: _, ...old } = Make.parse({ name: 'Older Order', colors: { ink: '#000000', paper: '#ffffff', primary: '#112233', accent: '#ffcc00' }, font: 'outfit' });
  expect(makeFilm(old as Make).scenes.length).toBeGreaterThan(1);
});

test('each story can be told about your own company', () => {
  const brand = Brand.parse({ name: 'Own Company', what: 'Websites, Payments, Booking, Marketing', website: 'https://example.com', proof: ['18 industry dashboards'] });
  for (const s of STORIES) { const film = storyFilm(s.id, brand); expect(film.scenes.length).toBeGreaterThan(8); expect(film.title).toBe('Own Company'); }
});
