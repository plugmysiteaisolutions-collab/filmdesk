import { expect, test } from 'vitest';
import { SECTORS, storyFilm } from '../src/core/shop.ts';
import { Brand } from '../src/core/schema.ts';

test('their name and message are on whichever design and length they pick', () => {
  const b = Brand.parse({ name: 'Saved Name' });
  for (const s of SECTORS.slice(0, 12)) for (const length of ['full', 'short', 'loop'] as const) {
    const words = JSON.stringify(storyFilm(s.id, b, { length, name: 'Rivera Bakery', claim: 'Hot bread by seven', closing: 'Order tonight' }).scenes).replaceAll('*', '');
    for (const x of ['Rivera Bakery', 'Hot bread by seven', 'Order tonight']) expect(words, `${s.id} ${length}`).toContain(x);
  }
});
