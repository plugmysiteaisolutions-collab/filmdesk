import { expect, test } from 'vitest';
import { Card, cardNotes, draftCard, SIZES, TEMPLATES } from '../src/core/cards.ts';
import { LOOKS, Photo, tune } from '../src/core/picture.ts';
import { Brand } from '../src/core/schema.ts';
import { cardHtml } from '../src/render/card.ts';

const brand = Brand.parse({ name: 'Test Co' });
test('every layout draws in every shape, with and without photos', () => {
  for (const t of TEMPLATES) for (const size of Object.keys(SIZES) as Card['size'][]) for (const asset of ['', 'a1']) {
    const html = cardHtml({ ...draftCard(t.id, brand), size, asset, asset2: asset, extras: [{ text: '<b>hi', x: 50, y: 50, size: 60, color: '#ffffff' }] }, brand, (id) => `pic:${id}`);
    expect(html).not.toContain('undefined'); expect(html).not.toContain('NaN'); expect(html).toContain('&#60;b&#62;hi');
    if (asset) expect(html).toContain('pic:a1');
  }
});
test('older saved posts still open, and color changes only when asked', () => {
  const old = Card.parse({ template: 'take', lines: ['x'] });
  expect([old.asset2, old.extras, old.type.scale, old.photo.zoom]).toEqual(['', [], 1, 1]);
  const px = () => new Uint8ClampedArray([200, 100, 50, 255, 10, 20, 30, 255]);
  const same = px(); tune(same, 2, 1, Photo.parse({})); expect([...same]).toEqual([...px()]);
  const mono = px(); tune(mono, 2, 1, LOOKS.find((l) => l.id === 'mono')!.tune); expect(mono[0]).toBe(mono[1]); expect(mono[1]).toBe(mono[2]); expect(mono[3]).toBe(255);
  const bright = px(); tune(bright, 2, 1, Photo.parse({ bright: 50 })); expect(bright[4]!).toBeGreaterThan(10);
});

test('the ad formats are finished without a photo, and a made-up price is flagged', () => {
  const ads = TEMPLATES.filter((t) => t.kind === 'ad'); expect(ads.length).toBeGreaterThanOrEqual(20);
  for (const t of ads) expect(cardNotes(draftCard(t.id, brand)).join(' ')).not.toContain('photo');
  expect(cardNotes(draftCard('claim', brand))).toContain('Put in your real price.');
});
