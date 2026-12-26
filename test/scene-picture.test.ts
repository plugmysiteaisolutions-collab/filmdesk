import { expect, test } from 'vitest';
import { Brand, Scene } from '../src/core/schema.ts';
import { sceneHtml } from '../src/render/stage.ts';

const brand = Brand.parse({ name: 'Test Co' }), f = { w: 1080, h: 1920, safe: { left: 0.07, right: 0.07, top: 0.1, bottom: 0.18 } };
const scene = (x: object) => Scene.parse({ id: 's', role: 'Hype', headline: 'Hello', seconds: 3, visual: 'words', ...x });
test('a picture can sit behind any kind of scene, keeping the chosen part in view', () => {
  for (const visual of ['words', 'cards', 'offer', 'review', 'logo']) {
    const html = sceneHtml(scene({ visual, photo: 'p1', focus: 'top', items: ['One', 'Two'] }), brand, f, (id) => `/a/${id}`);
    expect(html).toContain('<img src="/a/p1" alt="" style="object-position:top">');
  }
  expect(sceneHtml(scene({}), brand, f, (id) => `/a/${id}`)).not.toContain('<img');
});
