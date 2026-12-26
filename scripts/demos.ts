import { mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DEMOS, makeBrand, makeFilm } from '../src/core/shop.ts';
import { renderFilm } from '../src/render/film.ts';

/** npm run demos -- [boards|clips] [id]   Makes the pictures and short clips on the customer site from the same stories customers use. */
const [what = 'boards', only] = process.argv.slice(2), root = resolve(import.meta.dirname, '..');
const small = (from: string, to: string, args: string[]) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', from, ...args, to]); if (r.status) throw new Error(String(r.stderr)); };
for (const d of DEMOS.filter((x) => !only || x.id === only)) {
  const out = join(root, 'web/public/demo', d.id), dir = join(process.env.STUDIO_DATA ?? join(root, 'data'), 'demos', d.id, what), film = makeFilm(d.make), clip = what === 'clips'; mkdirSync(out, { recursive: true }); mkdirSync(dir, { recursive: true });
  const files = await renderFilm({ film: clip ? { ...film, scenes: [{ ...film.scenes[0]!, seconds: 3 }] } : film, brand: makeBrand(d.make), format: 'reel', look: 'immersive', quality: clip ? 'final' : 'storyboard', music: false, dir, asset: () => { throw new Error('Demos have no uploads.'); } }, () => {}, new AbortController().signal);
  if (clip) small(join(dir, 'film.mp4'), join(out, 'clip.mp4'), ['-vf', 'scale=720:-2', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart']);
  else for (const [i, f] of files.entries()) small(join(dir, f), join(out, `${i + 1}.jpg`), ['-q:v', '4']);
  rmSync(dir, { recursive: true, force: true }); console.log(d.id, files.length);
}
