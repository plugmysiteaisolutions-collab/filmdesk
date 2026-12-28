import { styled } from '../core/styles.ts';
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, renameSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';
import { chromium, type Page } from 'playwright-core';
import { format, type Format, seat } from '../core/formats.ts';
import type { Look } from '../core/looks.ts';
import type { Brand, Film, Scene } from '../core/schema.ts';
import { relist } from '../core/tricks.ts';
import { blend, contrast, palette, pieces, sceneHtml, STAGE_CSS, windowBox, zones } from './stage.ts';
import { flights } from './flights.ts';
import { turnOf } from './music.ts';
import { writeScore } from './score.ts';
import { fitRecording, fitScenes, AI_VOICE, madeIn, OWN, phrases, type Talk, talkOf } from '../core/voice.ts';

export type RenderJob = { film: Film; brand: Brand; format: string; look: Look; quality: 'storyboard' | 'draft' | 'final' | '4k'; music: boolean; /** Use the clips' own sound instead of the made music. */ sound?: boolean; /** Which voice reads each scene. Empty means no voiceover. */ voice?: string; dir: string; /** True when finished frames should stay, so the next start continues from them. */ keep?: () => boolean; asset: (id: string) => { path: string; type: string } };
export type Report = (done: number, total: number, note: string) => void;
/** A 3D frame takes about this many times longer than putting a finished frame into the film. */
const SOLID = 40;
const FPS = 24, root = resolve(import.meta.dirname, '../..');

const CHROMES = [process.env.STUDIO_CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
export const chromePath = () => CHROMES.find((p) => p && existsSync(p));
/** Blender as a Python package in .venv-blender, or a normal Blender install. */
export function blender(): string[] | null {
  const own = [process.env.STUDIO_BLENDER_PYTHON, join(root, '.venv-blender/bin/python'), join(root, '.venv-blender/Scripts/python.exe')].find((p) => p && existsSync(p)); if (own) return [own, '-I'];
  const app = process.env.STUDIO_BLENDER || 'blender'; return spawnSync(app, ['--version'], { timeout: 15_000 }).status === 0 ? [app, '-b', '-P'] : null;
}

function run(cmd: string, args: string[], signal: AbortSignal, line?: (s: string) => void) {
  return new Promise<void>((ok, fail) => {
    // Renderers get only what they need, so keys in the server's environment stay out of them.
    const p = spawn(cmd, args, { signal, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, SYSTEMROOT: process.env.SYSTEMROOT } }); let tail = '';
    p.stdout.on('data', (d: Buffer) => String(d).split('\n').forEach((s) => line?.(s))); p.stderr.on('data', (d: Buffer) => { tail = (tail + d).slice(-3000); });
    p.on('error', fail); p.on('close', (code) => (code === 0 ? ok() : fail(new Error(`${cmd} stopped with ${code}: ${tail}`))));
  });
}

/** Width and height as people see them. Phones store a tall clip sideways with a note to turn it. */
function clipSize(path: string): [number, number] {
  try { const s = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation', '-of', 'json', path], { timeout: 15_000 }).stdout.toString()).streams[0], turned = (s.side_data_list ?? []).some((x: { rotation?: number }) => Math.abs(x.rotation ?? 0) % 180 === 90); return turned ? [s.height, s.width] : [s.width, s.height]; } catch { return [0, 0]; }
}

const require = createRequire(import.meta.url);
function pageHtml() {
  const font = (pkg: string, weight: number, family: string) => { const dir = join(dirname(require.resolve(`@fontsource/${pkg}/package.json`)), 'files'); return readdirSync(dir).filter((f) => f.endsWith(`-${weight}-normal.woff2`) && /-(latin|latin-ext|cyrillic|greek|vietnamese)-\d/.test(f)).map((f) => { const css = readFileSync(join(dir, '..', `${weight}.css`), 'utf8'), at = css.indexOf(f), range = /unicode-range:\s*([^;]+);/.exec(css.slice(at))?.[1]; return `@font-face{font-family:'${family}';font-weight:${weight};src:url(${pathToFileURL(join(dir, f))})${range ? `;unicode-range:${range}` : ''}}`; }).join(''); };
  const js = buildSync({ stdin: { contents: `import { fitText, pose } from './stage.ts'; window.fitText = fitText; window.pose = pose;`, resolveDir: import.meta.dirname, loader: 'ts' }, bundle: true, write: false, format: 'iife', target: 'chrome120' }).outputFiles[0]!.text;
  return `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:transparent}${font('outfit', 800, 'Outfit')}${font('inter', 500, 'Inter')}${font('inter', 700, 'Inter')}${font('anton', 400, 'Anton')}${font('montserrat', 800, 'Montserrat')}${font('caveat', 700, 'Caveat')}${font('instrument-serif', 400, 'Instrument Serif')}${font('jetbrains-mono', 700, 'JetBrains Mono')}${font('space-grotesk', 700, 'Space Grotesk')}${font('sora', 800, 'Sora')}${font('bricolage-grotesque', 800, 'Bricolage Grotesque')}${font('space-mono', 700, 'Space Mono')}${STAGE_CSS}</style><div id="r"></div><script>${js}</script>`;
}
declare global { interface Window { fitText(r: ParentNode): void; pose(r: ParentNode, t: number, total: number): void } }

/** The clips' own sound, scene by scene in the same order and length as the picture. Scenes without sound stay silent. */
async function clipSound(job: RenderJob, scenes: Scene[], tmp: string, out: string, signal: AbortSignal) {
  const parts: string[] = [], same = ['-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le'];
  for (const [i, s] of scenes.entries()) {
    const part = join(tmp, `a${i}.wav`), a = s.visual === 'footage' && s.assets[0] ? job.asset(s.assets[0]) : null;
    const silent = () => run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(s.seconds), ...same, part], signal);
    if (a?.type.startsWith('video/') && !s.speed) await run('ffmpeg', ['-v', 'error', '-y', '-protocol_whitelist', 'file', '-i', a.path, '-ss', String(s.from ?? 0), '-t', String(s.seconds), '-vn', '-af', 'apad', ...same, part], signal).catch(silent);
    else await silent();
    parts.push(`file 'a${i}.wav'`);
  }
  const list = join(tmp, 'sound.txt'); writeFileSync(list, parts.join('\n'));
  await run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', list, '-c', 'copy', out], signal);
}

/** Makes the whole film, or one still per scene for a storyboard. Returns the names of the finished files. */
export async function renderFilm(job: RenderJob, report: Report, signal: AbortSignal): Promise<string[]> {
  const { film, dir } = job, brand = styled(job.brand, film), f = format(job.format), still = job.quality === 'storyboard', tmp = join(dir, 'work');
  // The voice is made first, because a scene lasts at least as long as its line.
  let scenes = relist(film.scenes), talk: Talk[] = [];
  if (job.voice && !still) {
    report(0, 1, 'Recording the voiceover'); const voice = await import('./voice.ts');
    if (job.voice.startsWith(OWN)) { const own = await voice.recording(job.asset(job.voice.slice(OWN.length)).path, signal); scenes = fitRecording(scenes, own); talk = phrases(own); }
    else { const spoken = await voice.narrate(scenes, job.voice, !!job.sound, signal); scenes = fitScenes(scenes, spoken); talk = talkOf(scenes, spoken); }
  }
  const out = job.quality === '4k' ? 2 : job.quality === 'draft' ? 2 / 3 : job.quality === 'storyboard' ? 0.5 : 1, animated = job.quality === 'final' || job.quality === '4k';
  mkdirSync(tmp, { recursive: true }); const exe = chromePath(); if (!exe) throw new Error('Chrome or Chromium was not found.');
  const tool = job.look !== 'motion' ? blender() : null, solid = (s: Scene) => !!tool && !s.photo && !['footage', 'words', 'demo'].includes(s.visual);
  const count = scenes.reduce((n, s) => n + (still ? 1 : Math.round(s.seconds * FPS)), 0), deep = job.look === 'immersive', moving = (s: Scene) => Math.round((deep ? s.seconds : Math.min(s.seconds, 2.4)) * FPS);
  const heavy = scenes.filter(solid).reduce((n, s) => n + (animated ? moving(s) : 1), 0), total = heavy * SOLID + count; let done = 0;
  const browser = await chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] }); const quit = () => void browser.close().catch(() => {}); signal.addEventListener('abort', quit); let ff: ChildProcess | undefined;
  try {
    const page = await browser.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: out }); await page.route(/^https?:/, (r) => r.abort());
    const html = join(tmp, 'stage.html'); writeFileSync(html, pageHtml()); await page.goto(pathToFileURL(html).href);
    const ready = (p: Page) => p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
    const show = async (h: string) => { await page.evaluate((x) => { document.getElementById('r')!.innerHTML = x; }, h); await ready(page); await page.evaluate(() => { window.fitText(document); }); };

    // Pictures: a video used on a prop becomes its first frame.
    const stills = new Map<string, string>();
    for (const id of new Set([brand.logo, ...scenes.flatMap((s) => [...s.assets, s.photo ?? ''])].filter(Boolean))) {
      const a = job.asset(id); let path = a.path;
      if (a.type.startsWith('video/')) { path = join(tmp, `${id}.jpg`); await run('ffmpeg', ['-v', 'error', '-y', '-protocol_whitelist', 'file', '-ss', '0.5', '-i', a.path, '-frames:v', '1', path], signal).catch(() => run('ffmpeg', ['-v', 'error', '-y', '-protocol_whitelist', 'file', '-i', a.path, '-frames:v', '1', path], signal)); }
      stills.set(id, pathToFileURL(path).href);
    }
    const src = (id: string) => stills.get(id) ?? '';

    const frames: string[][] = [], sizes: Record<number, string> = {};
    for (const [i, s] of scenes.entries()) {
      const at = join(tmp, `s${i}`); mkdirSync(at, { recursive: true }); const a = (s.visual === 'footage' || s.visual === 'demo') && s.assets[0] ? job.asset(s.assets[0]) : null;
      if (a?.type.startsWith('video/') && !still) {
        report(done, total, `Preparing footage for scene ${i + 1}`); const w = Math.round((f.w * out) / 2) * 2, h = Math.round((f.h * out) / 2) * 2, size = s.visual === 'footage' ? clipSize(a.path) : [0, 0], spot = seat(w, h, size[0]!, size[1]!); if (spot) sizes[i] = `${size[0]},${size[1]}`;
        // Slower than filmed, for a clip that has to last longer than it is.
        const slow = s.speed ? `trim=start=${s.from ?? 0},setpts=(PTS-STARTPTS)/${s.speed},` : '', cover = `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`;
        await run('ffmpeg', ['-v', 'error', '-y', '-protocol_whitelist', 'file', '-stream_loop', '-1', '-i', a.path, ...(s.speed ? [] : ['-ss', String(s.from ?? 0)]), '-t', String(s.seconds), '-vf', slow + (s.visual === 'demo' ? `fps=${FPS},scale='min(1920,iw)':-2` : spot ? `fps=${FPS},split[a][b];[a]${cover},scale=${Math.round(w / 32) * 2}:${Math.round(h / 32) * 2},boxblur=4:2,scale=${w}:${h}:flags=bicubic,drawbox=color=black@0.45:t=fill[soft];[b]scale=${Math.round(spot.width / 2) * 2}:${h}[clip];[soft][clip]overlay=${Math.round(spot.x)}:0` : `fps=${FPS},${cover}`), '-q:v', '2', join(at, '%04d.jpg')], signal);
      } else if (solid(s)) {
        const ps = pieces(s, brand, src), textures: Record<string, { file: string; w: number; h: number; bg: string }> = {}, tex = await browser.newPage({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2 });
        await tex.route(/^https?:/, (r) => r.abort()); await tex.goto(pathToFileURL(html).href);
        for (const p of ps) { await tex.evaluate((x) => { document.getElementById('r')!.innerHTML = x; }, `<div id="p" class="st" style="width:${p.w}px;height:${p.h}px">${p.html}</div>`); await ready(tex); const file = join(at, `${p.name}.png`); await tex.locator('#p').screenshot({ path: file }); textures[p.name] = { file, w: p.w, h: p.h, bg: p.bg }; }
        await tex.close();
        // A still is taken just as the last piece sets off, so nothing covers the words.
        const z = zones(f), pal = palette(brand, s.tone), n = animated ? moving(s) : 1, list = animated ? Array.from({ length: n }, (_, k) => k) : [deep ? Math.round(Math.max(1.3, flights(i, s.seconds).at(-1)![5]) * FPS) : moving({ ...s, seconds: 9 })], box = deep ? windowBox(f) : z.art;
        writeFileSync(join(at, 'job.json'), JSON.stringify({ w: Math.round((f.w * out) / 2) * 2, h: Math.round((f.h * out) / 2) * 2, wide: z.wide, visual: s.visual, bg: pal.bg, ...(deep ? { immersive: true, room: blend(pal.bg, pal.dark ? brand.colors.primary : '#ffffff', pal.dark ? 0.55 : 0.5), flyers: flights(i, s.seconds), fstop: 5.6 } : {}), dark: pal.dark, colors: brand.colors, textures, seconds: s.seconds, fps: FPS, settle: 2.3, frames: list, samples: job.quality === '4k' ? (deep ? 2 : 1) : animated ? (deep ? 2 : 4) : 16, still_samples: job.quality === '4k' ? 8 : 24, art: { x: box.x / f.w, y: box.y / f.h, w: box.w / f.w, h: box.h / f.h }, out: at }));
        report(done, total, `Making scene ${i + 1} of ${scenes.length} in 3D`);
        const script = join(root, 'render/blender/studio.py'), args = tool!.includes('-P') ? [...tool!.slice(1), script, '--', join(at, 'job.json')] : [...tool!.slice(1), script, join(at, 'job.json')];
        await run(tool![0]!, args, signal, (l) => { if (l.startsWith('FRAME')) report((done += SOLID), total, `Making scene ${i + 1} of ${scenes.length} in 3D`); });
      }
      frames.push(readdirSync(at).filter((x) => /^\d+\.jpg$/.test(x)).sort().map((x) => pathToFileURL(join(at, x)).href));
    }

    const mount = (i: number) => { const s = scenes[i]!, list = frames[i]!, clip = s.visual === 'footage'; return show(sceneHtml(s, brand, f, src, list.length ? { html: `<img id="v" src="${list[still ? list.length - 1 : 0]}" alt="">`, shade: clip, ...(clip || deep ? {} : { tint: palette(brand, s.tone).bg }) } : undefined).replace(' data-clip', sizes[i] ? ` data-clip="${sizes[i]}"` : ' data-clip')); };
    const files: string[] = [];
    if (still) {
      for (const [i, s] of scenes.entries()) { signal.throwIfAborted(); await mount(i); await page.evaluate(([t]) => window.pose(document, t!, t!), [Math.max(3, s.seconds)]); const name = `scene-${String(i + 1).padStart(2, '0')}.jpg`; await page.screenshot({ path: join(dir, name), type: 'jpeg', quality: 90 }); files.push(name); report(++done, total, `Finishing scene ${i + 1}`); }
      return files;
    }

    const score = join(tmp, 'score.wav');
    if (job.music) writeScore(score, scenes, deep, turnOf(film.style, scenes));
    if (job.sound) {
      const own = join(tmp, 'own.wav'); await clipSound(job, scenes, tmp, own, signal);
      if (!job.music) renameSync(own, score);
      else {
        // With both, the music drops low while a clip plays.
        let at = 0; const spans = scenes.flatMap((s) => { const from = at; at += s.seconds; return s.visual === 'footage' && s.assets[0] && job.asset(s.assets[0]).type.startsWith('video/') ? [`between(t,${from},${at})`] : []; });
        const mixed = join(tmp, 'mixed.wav'); await run('ffmpeg', ['-v', 'error', '-y', '-i', score, '-i', own, '-filter_complex', `[0:a]volume='if(${spans.join('+') || 0},0.15,1)':eval=frame[m];[m][1:a]amix=inputs=2:duration=first:normalize=0`, mixed], signal); renameSync(mixed, score);
      }
    }
    const speaking = talk.length > 0;
    if (speaking) {
      const voice = join(tmp, 'voice.wav'); (await import('./voice.ts')).writeVoice(voice, scenes, talk, job.music);
      if (!job.music && !job.sound) renameSync(voice, score);
      else {
        const spans = talk.map((x) => `between(t,${Math.max(0, x.at - 0.15).toFixed(2)},${(x.at + 0.15 + x.spoken.samples.length / x.spoken.rate).toFixed(2)})`);
        const mixed = join(tmp, 'spoken.wav'); await run('ffmpeg', ['-v', 'error', '-y', '-i', score, '-i', voice, '-filter_complex', `[0:a]volume='if(${spans.join('+')},0.32,1)':eval=frame[m];[m][1:a]amix=inputs=2:duration=first:normalize=0`, mixed], signal); renameSync(mixed, score);
      }
    }
    const video = 'film.mp4', enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', ...(job.music || job.sound || speaking ? ['-i', score, '-c:a', 'aac', '-b:a', '256k', '-af', `loudnorm=I=-14:TP=-1.5${turnOf(film.style, scenes) === undefined ? '' : ':LRA=16'}`] : []), '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-shortest', ...(speaking && madeIn(film, job.voice) ? ['-metadata', `comment=${AI_VOICE}`] : []), '-movflags', '+faststart', join(dir, video)], { signal, stdio: ['pipe', 'ignore', 'pipe'] });
    ff = enc; let bad = '', gone: Error | null = null; enc.stderr.on('data', (d) => { bad += d; }); enc.stdin.on('error', () => {}); const finished = new Promise<void>((ok) => { enc.on('error', (e) => { gone = e; ok(); }); enc.on('close', (c) => { if (c) gone = new Error(`ffmpeg: ${bad}`); ok(); }); });
    for (const [i, s] of scenes.entries()) {
      await mount(i); const list = frames[i]!, n = Math.round(s.seconds * FPS);
      for (let k = 0; k < n; k++) {
        signal.throwIfAborted(); if (gone) throw gone;
        await page.evaluate(async ([src, t, len]) => { const v = document.getElementById('v') as HTMLImageElement | null; if (v && v.src !== src) { v.src = src as string; await v.decode(); } window.pose(document, t as number, len as number); }, [list[Math.min(k, list.length - 1)] ?? '', k / FPS, s.seconds] as const);
        const shot = await page.screenshot({ type: 'jpeg', quality: 93 }); if (i === 0 && k === Math.min(n - 1, 40)) writeFileSync(join(dir, 'cover.jpg'), shot);
        if (!enc.stdin.write(shot)) await Promise.race([new Promise((r) => enc.stdin.once('drain', r)), finished]); if (++done % 6 === 0) report(done, total, `Putting scene ${i + 1} of ${scenes.length} together`);
      }
    }
    enc.stdin.end(); await finished; if (gone) throw gone; files.push(video, ...(existsSync(join(dir, 'cover.jpg')) ? ['cover.jpg'] : [])); return files;
  } finally { signal.removeEventListener('abort', quit); ff?.kill(); await browser.close().catch(() => {}); if (process.env.STUDIO_KEEP_WORK !== '1' && !job.keep?.()) rmSync(tmp, { recursive: true, force: true }); }
}
