import { expect, test } from 'vitest';
import { Make, makeFilm } from '../src/core/shop.ts';

test('an order saved before clips existed still draws', () => {
  const { clips: _, ...old } = Make.parse({ name: 'Older Order', colors: { ink: '#000000', paper: '#ffffff', primary: '#112233', accent: '#ffcc00' }, font: 'outfit' });
  expect(makeFilm(old as Make).scenes.length).toBeGreaterThan(1);
});
