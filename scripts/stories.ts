import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PLUGMYSITE, PLUGMYSITE_STORIES } from '../src/core/plugmysite.ts';
import { Brand, Film } from '../src/core/schema.ts';
import { blender, renderFilm, type RenderJob } from '../src/render/film.ts';

/** Makes PlugMySite's story films in 3D: npx tsx scripts/stories.ts <folder> [quality] [numbers, such as 1,3]. Run it again to continue one that stopped. */
const [to = 'stories', quality = '4k', pick] = process.argv.slice(2), brand = Brand.parse({ ...PLUGMYSITE, logo: 'logo' }), logo = { path: resolve(import.meta.dirname, '../brand/plugmysite.png'), type: 'image/png' };
if (!blender()) throw new Error('Blender was not found. Set STUDIO_BLENDER_PYTHON.');
process.env.STUDIO_KEEP_WORK = '1';
for (const [i, data] of PLUGMYSITE_STORIES.entries()) {
  if (pick && !pick.split(',').includes(String(i + 1))) continue;
  const film = Film.parse(data), dir = join(resolve(to), film.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')); mkdirSync(dir, { recursive: true }); let last = 0;
  await renderFilm({ film, brand, format: 'reel', look: 'immersive', quality: quality as RenderJob['quality'], music: true, dir, asset: () => logo }, (done, total, note) => { if (Date.now() - last > 30_000) { last = Date.now(); console.log(`${film.title}: ${Math.round((done / total) * 100)}%  ${note}`); } }, new AbortController().signal);
  console.log(`${film.title}: ready in ${dir}`);
}
