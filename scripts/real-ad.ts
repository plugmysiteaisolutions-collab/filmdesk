import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PLUGMYSITE } from '../src/core/plugmysite.ts';
import { LETTERING, realAd, script, SCRIPTS, SHOTS } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';
import { renderFilm } from '../src/render/film.ts';

/** Makes PlugMySite's own real footage ad: npx tsx scripts/real-ad.ts <folder> [quality] [script] [lettering] */
const [out = 'data/real-ad', quality = 'final', id = SCRIPTS[0]!.id, style = LETTERING[0]!.id] = process.argv.slice(2), root = resolve(import.meta.dirname, '..');
const brand = { ...Brand.parse(PLUGMYSITE), logo: 'logo' }, s = script(id), clips = Object.fromEntries(SHOTS.map((x) => [x.id, x.id]));
const film = realAd({ script: s.id, lines: s.lines, end: { text: 'Be the one *they can book.*', small: 'plugmysite.com' }, style: LETTERING.find((x) => x.id === style)!.id, clips }, brand);
const dir = resolve(out); mkdirSync(dir, { recursive: true }); let last = '';
const files = await renderFilm({ film, brand, format: 'reel', look: 'motion', quality: quality as 'final', music: true, dir, asset: (a) => (a === 'logo' ? { path: join(root, 'brand/plugmysite.png'), type: 'image/png' } : { path: join(root, 'web/public/real', SHOTS.find((x) => x.id === a)!.file), type: 'video/mp4' }) },
  (done, total, note) => { const line = `${Math.floor((done / total) * 10) * 10}% ${note}`; if (line !== last) console.log((last = line)); }, new AbortController().signal);
console.log(files.map((f) => join(dir, f)).join('\n'));
