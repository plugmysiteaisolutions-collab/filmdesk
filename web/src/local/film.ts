import { ALL_FORMATS, AudioBufferSink, AudioBufferSource, BlobSource, BufferTarget, CanvasSink, CanvasSource, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec, Input, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny';
import { depthOf, rushes } from '../../../src/core/depth.ts';
import { HOLD } from '../../../src/core/cuts.ts';
import { format, seat } from '../../../src/core/formats.ts';
import { styled } from '../../../src/core/styles.ts';
import type { Brand, Film, Scene } from '../../../src/core/schema.ts';
import { addMoments, filmScore, score, turnOf } from '../../../src/render/music.ts';
import { addClips, addVoice, AI_VOICE, fitRecording, fitScenes, madeIn, OWN, phrases, type Talk, talkOf } from '../../../src/core/voice.ts';
import { behindOf, momentOf, zoomAt } from '../../../src/core/dna.ts';
import { insertOf, layOf } from '../../../src/core/inserts.ts';
import { cropOf, stageOf } from '../../../src/render/inserts.ts';
import { fitText, pose, sceneHtml, STAGE_CSS } from '../../../src/render/stage.ts';
import { crowd, drawn, innerOf, lies, nthOf, relist, saidOf, trickOn, writes, yearOf } from '../../../src/core/tricks.ts';
import { drawTrick, type Pic, TYPE } from '../../../src/render/tricks.ts';
import { faceOf } from '../../../src/core/inserts.ts';
import type { Behind, Spot } from './behind.ts';
import { marker } from './mark.ts';
import { inline, Painter, toBlob } from './raster.ts';

export type Job = { film: Film; brand: Brand; format: string; quality: 'storyboard' | 'draft' | 'final' | '4k'; /** Frames a second. */ fps?: 24 | 30 | 60 | undefined; music: boolean; /** Keep the clips' own sound. */ sound?: boolean; /** Lay our mark over it. */ marked?: boolean; voice?: string; asset: (id: string) => { blob: Blob; type: string } };
const even = (n: number) => Math.round(n / 2) * 2;
const film = async (b: Blob) => { const input = new Input({ source: new BlobSource(b), formats: ALL_FORMATS }), track = await input.getPrimaryVideoTrack(); if (!track || !(await track.canDecode())) throw new Error('Your browser cannot open one of your videos. Save it as an MP4 and add it again.'); return { input, track, length: Math.max(0.1, await track.computeDuration()) }; };

/** The voice, made or recorded, and the scenes with enough time for it. */
export async function voiced(scenes: Scene[], voice: string, ownSound: boolean, file: (id: string) => Promise<Blob>, report: (done: number, total: number, note: string) => void, stop: AbortSignal): Promise<{ scenes: Scene[]; talk: Talk[] }> {
  if (!voice) return { scenes, talk: [] };
  report(0, 1, 'Getting the voice ready');
  if (voice.startsWith(OWN)) {
    const sound = await new OfflineAudioContext(1, 1, 24_000).decodeAudioData(await (await file(voice.slice(OWN.length))).arrayBuffer()).catch(() => { throw new Error('Your browser cannot open that recording. Record it again.'); });
    const own = { samples: sound.getChannelData(0), rate: sound.sampleRate }; return { scenes: fitRecording(scenes, own), talk: phrases(own) };
  }
  const spoken = await (await import('./voice.ts')).narrate(scenes, voice, ownSound, report, stop), long = fitScenes(scenes, spoken); return { scenes: long, talk: talkOf(long, spoken) };
}
/** What a clip sounds like while its scene plays. It starts again when the clip does, so it stays with the picture. */
async function heard(b: Blob, from: number, seconds: number, stop: AbortSignal): Promise<Talk['spoken'] | null> {
  const input = new Input({ source: new BlobSource(b), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack(); if (!track) return null;
    if (!(await track.canDecode())) throw new Error('Your browser cannot open the sound of one of your clips. Switch off "Keep the sound from my clips", or save the clip as an MP4 and add it again.');
    const picture = await input.getPrimaryVideoTrack(), length = Math.max(0.1, await (picture ?? track).computeDuration()), sink = new AudioBufferSink(track); let rate = 0, samples = new Float32Array(0);
    for (let done = 0, at = from % length; done < seconds - 0.001;) {
      const part = Math.min(seconds - done, length - at);
      for await (const { buffer, timestamp } of sink.buffers(at, at + part)) {
        stop.throwIfAborted(); if (!rate) { rate = buffer.sampleRate; samples = new Float32Array(Math.round(seconds * rate)); }
        const sides = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)), first = Math.round((done + timestamp - at) * rate), low = Math.max(0, Math.round(done * rate)), high = Math.min(samples.length, Math.round((done + part) * rate));
        for (let k = Math.max(0, low - first); k < buffer.length && first + k < high; k++) samples[first + k] = sides.reduce((n, x) => n + x[k]!, 0) / sides.length;
      }
      done += part; at = 0;
    }
    return rate ? { rate, samples } : null;
  } finally { input.dispose(); }
}
/** The clips' own sound, each at the second its scene starts. Pictures and silent clips have none. */
export async function clipSounds(scenes: Scene[], file: (id: string) => Promise<Blob | null>, stop: AbortSignal): Promise<Talk[]> {
  const out: Talk[] = []; let at = 0;
  for (const s of scenes) { const b = s.visual === 'footage' && s.assets[0] && !s.speed ? await file(s.assets[0]) : null, spoken = b?.type.startsWith('video/') ? await heard(b, s.from ?? 0, s.seconds, stop) : null; if (spoken) out.push({ at, spoken }); at += s.seconds; }
  return out;
}
/** Music, effects, the clips' own sound and the voice together, as the finished film has them. */
export function soundtrack(style: string, scenes: Scene[], talk: Talk[], music: boolean, clips: Talk[] = []) {
  const turn = turnOf(style, scenes), m = turn === undefined ? score(scenes, false) : filmScore(scenes, turn); if (!music) { m.left.fill(0); m.right.fill(0); } addClips(m.left, m.right, m.rate, clips); addVoice(m.left, m.right, m.rate, talk); if (music) addMoments(m.left, m.right, m.rate, scenes);
  const made = new AudioBuffer({ length: m.left.length, numberOfChannels: 2, sampleRate: m.rate }); made.copyToChannel(new Float32Array(m.left), 0); made.copyToChannel(new Float32Array(m.right), 1); return made;
}

/** The most a finished 4K file may weigh, in bytes. It is put together in memory, and a browser gives a page about two gigabytes. */
const ROOM = 1_200_000_000;

/** Paints a soft, darker copy of a picture over the whole frame. Shrinking it a lot and growing it again is quick, and works in browsers without canvas filters. */
function softener(W: number, H: number) {
  const make = (w: number) => { const x = document.createElement('canvas'); x.width = w; x.height = Math.max(2, Math.round((w * H) / W)); const c = x.getContext('2d')!; c.imageSmoothingQuality = 'high'; return { x, c }; }, steps = [make(24), make(96), make(384)];
  return (to: CanvasRenderingContext2D, from: CanvasImageSource & { width: number; height: number }) => {
    const h = (from.width * H) / W; steps.reduce<{ from: CanvasImageSource; cut: [number, number, number, number] }>((p, s) => { s.c.drawImage(p.from, ...p.cut, 0, 0, s.x.width, s.x.height); return { from: s.x, cut: [0, 0, s.x.width, s.x.height] }; }, { from, cut: [0, (from.height - h) / 2, from.width, h] });
    to.imageSmoothingQuality = 'high'; to.drawImage(steps[2]!.x, 0, 0, W, H); to.fillStyle = 'rgba(0,0,0,.45)'; to.fillRect(0, 0, W, H);
  };
}

/** Makes the film, or one picture for each scene, in the visitor's own browser. Nothing is uploaded. */
export async function makeFilm(job: Job, save: (name: string, body: Blob) => void, report: (done: number, total: number, note: string) => void, stop: AbortSignal): Promise<string[]> {
  // The voice is made first, because a scene lasts at least as long as its line.
  const plan = relist(job.film.scenes), { scenes, talk } = job.quality === 'storyboard' ? { scenes: plan, talk: [] } : await voiced(plan, job.voice ?? '', !!job.sound, async (id) => job.asset(id).blob, report, stop), speaking = talk.length > 0;
  const FPS = job.fps ?? 24, brand = styled(job.brand, job.film), f = format(job.format), still = job.quality === 'storyboard', k = { storyboard: 0.5, draft: 2 / 3, final: 1, '4k': 2 }[job.quality], W = even(f.w * k), H = even(f.h * k), total = still ? scenes.length : scenes.reduce((n, s) => n + Math.round(s.seconds * FPS), 0);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d', { alpha: false })!, painter = new Painter(f.w, f.h), pictures = new Map<string, string>(), names: string[] = [], mark = job.marked ? await marker(W, H, f.safe.top * H) : null; let done = 0, out: Output<Mp4OutputFormat, BufferTarget> | null = null;
  try {
    report(0, total, 'Getting your pictures ready');
    for (const id of new Set([brand.logo, ...scenes.flatMap((s) => [...s.assets, s.photo ?? ''])].filter(Boolean))) {
      const a = job.asset(id), sharp = job.quality === '4k' ? 3840 : 1400; if (!a.type.startsWith('video/')) { pictures.set(id, await inline(a.blob, sharp)); continue; }
      const v = await film(a.blob), shot = await new CanvasSink(v.track, { width: sharp }).getCanvas(Math.min(0.5, v.length / 2)); if (shot) pictures.set(id, await inline(await new Promise<Blob>((ok) => (shot.canvas as HTMLCanvasElement).toBlob((b) => ok(b!), 'image/jpeg', 0.9)), sharp)); v.input.dispose();
    }
    let picture: CanvasSource | null = null;
    const clips = !still && job.sound ? await clipSounds(scenes, async (id) => { const a = job.asset(id); return a.type.startsWith('video/') ? a.blob.slice(0, a.blob.size, a.type) : null; }, stop) : [];
    if (!still) {
      const video = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1', 'vp8'], { width: W, height: H }); if (!video) throw new Error(job.quality === '4k' ? 'This browser cannot make a 4K video. Choose a smaller size.' : 'This browser cannot make videos. Use a recent Chrome, Edge or Safari.');
      out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }); picture = new CanvasSource(canvas, { codec: video, bitrate: job.quality === '4k' ? Math.min(45_000_000, (ROOM * 8 * FPS) / total) : QUALITY_HIGH, keyFrameInterval: 2 }); out.addVideoTrack(picture, { frameRate: FPS });
      const audio = job.music || speaking || clips.length ? await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48_000 }) : null, sound = audio && new AudioBufferSource({ codec: audio, bitrate: 192_000 }); if (sound) out.addAudioTrack(sound);
      // Has to be set before the file is started.
      if (speaking && madeIn(job.film, job.voice)) out.setMetadataTags({ comment: AI_VOICE });
      await out.start();
      if (sound) { report(0, total, 'Writing the sound'); await new Promise((r) => setTimeout(r, 30)); const made = soundtrack(job.film.style, scenes, talk, job.music, clips);
        const at48 = new OfflineAudioContext(2, Math.ceil(made.duration * 48_000), 48_000), node = at48.createBufferSource(); node.buffer = made; node.connect(at48.destination); node.start(); await sound.add(await at48.startRendering()); sound.close(); }
    }
    let stand: Behind | undefined;
    for (const [i, planned] of scenes.entries()) {
      let s = planned; const own = (s.visual === 'footage' || s.visual === 'demo') && s.assets[0] ? job.asset(s.assets[0]) : null, clip = own?.type.startsWith('video/') ? await film(own.blob) : null, n = still ? 1 : Math.round(s.seconds * FPS);
      // Words behind the person need room around the head. Without it the caption says it alone.
      let standing: Spot | null = null; const words = clip ? behindOf(s.items) : '', said = momentOf(s)?.at ?? 0.1;
      if (clip && words) {
        if (!seat(W, H, clip.track.displayWidth, clip.track.displayHeight) && !stageOf(s, f)?.paper) {
          stand ??= await import('./behind.ts').then((m) => m.behind()).catch(() => undefined); stand?.cut();
          const seen = stand && (await new CanvasSink(clip.track, { width: W, height: H, fit: 'cover' }).getCanvas(((s.from ?? 0) + Math.min(said + 0.3, s.seconds - 0.05) * (s.speed ?? 1)) % clip.length)); if (stand && seen) { c.drawImage(seen.canvas, 0, 0, W, H); standing = stand.spot(c, words, f.safe); stand.cut(); }
        }
        if (!standing) s = { ...s, items: s.items.filter((x) => behindOf([x]) === '') };
      }
      // Tricks redraw the whole picture on every frame, so a photo is handled like a clip that stands still.
      const trick = trickOn(s), over = drawn(trick) && own ? trick : null, open = async (id: string, face?: number): Promise<Pic> => { const el = Object.assign(new Image(), { src: pictures.get(id) }); await el.decode(); return { el, w: el.naturalWidth, h: el.naturalHeight, ...(face ? { face } : {}) }; };
      const inner = lies(over) ? innerOf(s.items) : null, photo = over && (!clip || inner) ? await open(s.assets[0]!, faceOf(s.items) ?? undefined) : null; if (photo && inner) Object.assign(photo, { n: inner.n, still: inner.still, before: await Promise.all(inner.before.map((x) => open(x.id, x.face))) });
      // A video wall and its like keep their own shot moving and add the others. A counted card adds its number.
      const more: Partial<Pic> = crowd(over) ? { ...(writes(over) ? { said: saidOf(s, brand.colors.accent) } : {}), ...(over === 'year' ? { year: yearOf(s) } : {}), before: await Promise.all(innerOf(s.items).before.map((x) => open(x.id, x.face))) } : over === 'count' || over === 'signal' ? nthOf(s.items) : writes(over) ? { said: saidOf(s, brand.colors.accent) } : {}; if (photo) Object.assign(photo, more); if (over === 'year' || over === 'count' || writes(over)) await Promise.all(TYPE.map((x) => document.fonts.load(x, '0'))).catch(() => {});
      const page = await painter.show(sceneHtml(s, brand, f, (id) => pictures.get(id) ?? '', (clip && s.visual === 'footage') || photo ? { html: '', shade: true } : undefined).replace(' data-clip', clip ? ` data-clip="${clip.track.displayWidth},${clip.track.displayHeight}"` : ' data-clip'), STAGE_CSS, fitText); if ((clip && s.visual === 'footage') || photo) (page.firstElementChild as HTMLElement).style.background = 'none';
      const at = clip && !over && s.visual === 'footage' && !stageOf(s, f)?.paper ? seat(W, H, clip.track.displayWidth, clip.track.displayHeight) : null, soft = at && softener(W, H);
      // A screen recording plays inside the demo window, so its picture there is swapped on every frame.
      const screen = s.visual === 'demo' ? page.querySelector<HTMLImageElement>('.shot img') : null;
      // A designed scene has a hole in its page for the clip, often smaller than the frame.
      const stage = clip && !screen ? stageOf(s, f) : null, spot = stage?.paper ? { x: stage.picture.x * k, y: stage.picture.y * k, w: even(stage.picture.w * k), h: even(stage.picture.h * k) } : { x: 0, y: 0, w: W, h: H }, near = layOf(s.items)?.zoom ?? 1;
      // A tall clip in a shorter window is cropped around the face.
      const long = clip && stage?.paper ? (spot.w * clip.track.displayHeight) / clip.track.displayWidth : 0, tall = long > spot.h + 1, down = tall ? cropOf(s.items, stage!.picture, clip!.track.displayHeight / clip!.track.displayWidth) : 0;
      const shots = clip && new CanvasSink(clip.track, over ? { width: Math.min(clip.track.displayWidth, job.quality === '4k' ? 3840 : 1440), poolSize: 2 } : s.visual === 'demo' ? { width: job.quality === '4k' ? 2560 : 1280, poolSize: 2 } : tall ? { width: spot.w, poolSize: 2 } : { width: at ? even(at.width) : spot.w, height: spot.h, fit: 'cover', poolSize: 2 }).canvasesAtTimestamps(Array.from({ length: n }, (_, q) => ((s.from ?? 0) + (q / FPS) * (s.speed ?? 1)) % clip.length));
      // The picture comes closer on the word that matters, towards the face.
      const moment = s.items[0] === HOLD && !stage?.paper && !insertOf(s.items) ? momentOf(s) : null;
      for (let q = 0; q < n; q++) {
        stop.throwIfAborted(); const t = still ? Math.max(3, s.seconds) : q / FPS, shot = shots ? (await shots.next()).value : null;
        if (screen && shot) { screen.src = (shot.canvas as HTMLCanvasElement).toDataURL('image/jpeg', 0.9); await screen.decode().catch(() => {}); }
        pose(page, t, still ? t : s.seconds);
        const pic: Pic | null = !over ? null : photo ?? (shot ? { el: shot.canvas, w: shot.canvas.width, h: shot.canvas.height, face: faceOf(s.items) ?? undefined, ...more } : null);
        if (pic) drawTrick(c, over!, pic, W, H, t, s.seconds); else if (shot && !screen) { const nearer = moment ? zoomAt(moment, t) : 1, z = near * nearer * (s.items[0] === HOLD ? 1 : 1 + 0.05 * (q / n)), X = spot.x + (spot.w - spot.w * z) / 2, Y = spot.y + (spot.h - (spot.h * z) / nearer) / 2 - (spot.h * z * (1 - 1 / nearer)) * 0.36; if (at && soft) { soft(c, shot.canvas); c.drawImage(shot.canvas, X + at.x * z, Y, at.width * z, H * z); } else if (tall) { const h = shot.canvas.height, part = (spot.h / long) * h; c.drawImage(shot.canvas, 0, (h - part) * down, shot.canvas.width, part, X, Y, spot.w * z, spot.h * z); } else c.drawImage(shot.canvas, X, Y, spot.w * z, spot.h * z); }
        if (standing) stand!.draw(c, standing, t - said);
        // A fast move drawn once looks like a slide show. Drawn six times within the frame and mixed, it blurs as a camera does.
        const deep = !still && job.quality !== 'draft' && depthOf(s.items) && rushes(t, s.seconds) ? 6 : 1;
        for (let m = 0; m < deep; m++) { if (m) pose(page, Math.min(s.seconds - 0.002, t + (m * 0.5) / FPS / deep), s.seconds); c.globalAlpha = 1 / (m + 1); await painter.paint(c); } c.globalAlpha = 1; mark?.(c);
        if (still) { const name = `scene-${String(i + 1).padStart(2, '0')}.jpg`; save(name, await toBlob(canvas, 'image/jpeg', 0.9)); names.push(name); }
        else { await picture!.add(done / FPS, 1 / FPS); if (!i && q === Math.min(n - 1, Math.round(FPS * 1.667))) save('cover.jpg', await toBlob(canvas, 'image/jpeg', 0.9)); }
        report(++done, total, `Making scene ${i + 1} of ${scenes.length}`);
      }
      await shots?.return?.(); clip?.input.dispose();
    }
    if (out) { report(done, total, 'Finishing the file'); await out.finalize(); save('film.mp4', new Blob([out.target.buffer!], { type: 'video/mp4' })); names.push('film.mp4', 'cover.jpg'); out = null; }
    return names;
  } finally { painter.close(); if (out) await out.cancel().catch(() => {}); }
}
