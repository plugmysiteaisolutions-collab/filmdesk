import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PLUGMYSITE } from '../src/core/plugmysite.ts';
import { adOf, LETTERING, linesFor, realAd, sayFor, scriptOf } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';
import { renderFilm } from '../src/render/film.ts';

/** Makes PlugMySite's own real footage ad: npx tsx scripts/real-ad.ts <folder> [quality] [script] [lettering] [ad] [voice] */
const ENDS: Record<string, string> = { home: 'Be the one *they can book.*', table: 'Be the place *they find.*', shop: 'Be open *when they look.*', launch: 'Launch with *a team.*', outage: 'Someone *has it covered.*', office: 'Hand us *the busywork.*' };
const [out = 'data/real-ad', quality = 'final', id = 'clock', style = LETTERING[0]!.id, which = 'home', voice = ''] = process.argv.slice(2), root = resolve(import.meta.dirname, '..');
const brand = { ...Brand.parse(PLUGMYSITE), logo: 'logo' }, ad = adOf(which), s = scriptOf(ad, id), clips = Object.fromEntries(ad.shots.map((x) => [x.id, x.id]));
const lines = linesFor(s, brand), end = { text: ENDS[ad.id]!, small: 'plugmysite.com' };
const film = realAd({ ad: ad.id, script: s.id, lines, end, say: sayFor(s, lines, end, brand), style: LETTERING.find((x) => x.id === style)!.id, clips }, brand);
const dir = resolve(out); mkdirSync(dir, { recursive: true }); let last = '';
const files = await renderFilm({ film, brand, format: 'reel', look: 'motion', quality: quality as 'final', music: true, voice, dir, asset: (a) => (a === 'logo' ? { path: join(root, 'brand/plugmysite.png'), type: 'image/png' } : { path: join(root, 'web/public/real', ad.shots.find((x) => x.id === a)!.file), type: 'video/mp4' }) },
  (done, total, note) => { const line = `${Math.floor((done / total) * 10) * 10}% ${note}`; if (line !== last) console.log((last = line)); }, new AbortController().signal);
console.log(files.map((f) => join(dir, f)).join('\n'));
