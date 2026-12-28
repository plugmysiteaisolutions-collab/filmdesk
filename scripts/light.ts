import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { momentOf, ROW } from '../web/src/moments.ts';

/** npm run light   Makes the small silent copies and stills that pages play. The full clips stay for finished videos. Files that are up to date are left alone. */
const web = resolve(import.meta.dirname, '../web/public'), all = process.argv.includes('--all');
const SETS: { from: string; to: string; width: number; crf: number }[] = [{ from: 'real', to: 'real/light', width: 540, crf: 29 }, { from: 'films/niche', to: 'films/light/niche', width: 360, crf: 28 }, { from: 'films/way', to: 'films/light/way', width: 360, crf: 28 }, { from: 'films/design', to: 'films/light/design', width: 360, crf: 28 }];
const run = (args: string[]) => new Promise<void>((ok, fail) => { const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args]); let bad = ''; p.stderr.on('data', (d: Buffer) => { bad += d; }); p.on('error', fail); p.on('close', (c) => (c ? fail(new Error(bad)) : ok())); });
const old = (from: string, to: string) => all || !existsSync(to) || statSync(to).mtimeMs < statSync(from).mtimeMs;
const still = async (from: string, to: string, width: number) => { if (existsSync(from) && old(from, to)) { mkdirSync(dirname(to), { recursive: true }); await sharp(from).resize({ width, withoutEnlargement: true }).webp({ quality: 74 }).toFile(to); } };
const jobs: (() => Promise<void>)[] = [];
for (const s of SETS) for (const f of readdirSync(join(web, s.from)).filter((x) => x.endsWith('.mp4') && !x.startsWith('._'))) {
  const from = join(web, s.from, f), to = join(web, s.to, f), base = f.slice(0, -4); mkdirSync(dirname(to), { recursive: true });
  jobs.push(async () => { if (old(from, to)) await run(['-i', from, '-an', '-map_metadata', '-1', '-vf', `scale=${s.width}:-2`, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(s.crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', to]); await still(join(web, s.from, `${base}.jpg`), join(web, s.to, `${base}.webp`), s.width); });
}
for (const f of readdirSync(join(web, 'films')).filter((x) => x.endsWith('.jpg') && !x.startsWith('._'))) jobs.push(() => still(join(web, 'films', f), join(web, 'films/light', f.replace(/jpg$/, 'webp')), 540));
// The row that glides across the front page: eight seconds of each film, beginning at its still.
for (const id of ROW) { const name = id.slice(id.indexOf('-') + 1), from = join(web, 'films', id.startsWith('design-') ? 'design' : id.startsWith('way-') ? 'way' : 'niche', `${name}.mp4`), to = join(web, 'films/light/row', `${id}.mp4`); mkdirSync(dirname(to), { recursive: true });
  jobs.push(async () => { if (old(from, to)) await run(['-ss', String(momentOf(name)), '-t', '8', '-i', from, '-an', '-map_metadata', '-1', '-vf', 'fps=24,scale=360:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', to]); }); }
await Promise.all([0, 1, 2].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
console.log('Light copies are ready.');
