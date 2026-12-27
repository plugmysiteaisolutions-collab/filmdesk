import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ADS, endLine, linesFor, realAd } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';
import { templateOf } from '../src/core/talk.ts';
import { renderFilm } from '../src/render/film.ts';

/** npm run examples -- [id]   Makes the finished example for each kind of business and each design. They all end on "Your Brand". */
const only = process.argv.slice(2), root = resolve(import.meta.dirname, '..');
const small = (from: string, to: string, args: string[]) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', from, ...args, to]); if (r.status) throw new Error(String(r.stderr)); };
for (const ad of ADS.filter((a) => (a.look || a.design || a.way) && (!only.length || only.includes(a.id)))) {
  const s = ad.scripts[0]!, design = templateOf(ad.design ?? ''), base = Brand.parse({ name: 'Your Brand' }), frame = ad.look?.frame;
  const brand = frame ? { ...base, colors: { ...base.colors, ink: frame, primary: frame } } : base;
  const film = realAd({ ad: ad.id, script: s.id, lines: linesFor(s, brand), end: endLine(s, brand), style: design?.look ?? (ad.look ?? ad.way)!.style, accent: design?.accent ?? (ad.look ?? ad.way)!.accent, ...(ad.design ? { design: ad.design } : {}), clips: Object.fromEntries(ad.shots.map((x) => [x.id, x.id])) }, brand);
  const dir = join(process.env.STUDIO_DATA ?? join(root, 'data'), 'examples', ad.id), out = join(root, 'web/public/films', ad.design ? 'design' : ad.way ? 'way' : 'niche'), name = ad.design ?? ad.id.replace(/^(for|way)-/, ''); mkdirSync(dir, { recursive: true }); mkdirSync(out, { recursive: true });
  await renderFilm({ film, brand, format: 'reel', look: 'motion', quality: 'draft', music: true, dir, asset: (id) => ({ path: join(root, 'web/public/real', ad.shots.find((x) => x.id === id)!.file), type: 'video/mp4' }) }, () => {}, new AbortController().signal);
  small(join(dir, 'film.mp4'), join(out, `${name}.mp4`), ['-vf', 'scale=450:-2', '-c:v', 'libx264', '-crf', ad.look ? '24' : '27', '-preset', 'slow', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart']);
  if (process.env.KEEP) copyFileSync(join(dir, 'film.mp4'), join(process.env.KEEP, `${name}.mp4`)); rmSync(dir, { recursive: true, force: true }); console.log(name);
}
