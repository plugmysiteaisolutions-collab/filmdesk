import { ALL_FORMATS, AudioBufferSource, BlobSource, BufferTarget, CanvasSink, CanvasSource, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec, Input, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny';
import { HOLD } from '../../../src/core/cuts.ts';
import { format } from '../../../src/core/formats.ts';
import { styled } from '../../../src/core/styles.ts';
import type { Brand, Film, Scene } from '../../../src/core/schema.ts';
import { filmScore, score, turnOf } from '../../../src/render/music.ts';
import { addVoice, AI_VOICE, fitRecording, fitScenes, isMade, OWN, phrases, type Talk, talkOf } from '../../../src/core/voice.ts';
import { fitText, pose, sceneHtml, STAGE_CSS } from '../../../src/render/stage.ts';
import { inline, Painter, toBlob } from './raster.ts';

export type Job = { film: Film; brand: Brand; format: string; quality: 'storyboard' | 'draft' | 'final' | '4k'; music: boolean; voice?: string; asset: (id: string) => { blob: Blob; type: string } };
const FPS = 24, even = (n: number) => Math.round(n / 2) * 2;
const film = async (b: Blob) => { const input = new Input({ source: new BlobSource(b), formats: ALL_FORMATS }), track = await input.getPrimaryVideoTrack(); if (!track || !(await track.canDecode())) throw new Error('Your browser cannot open one of your videos. Save it as an MP4 and add it again.'); return { input, track, length: Math.max(0.1, await track.computeDuration()) }; };

/** The voice, made or recorded, and the scenes with enough time for it. */
export async function voiced(scenes: Scene[], voice: string, file: (id: string) => Promise<Blob>, report: (done: number, total: number, note: string) => void, stop: AbortSignal): Promise<{ scenes: Scene[]; talk: Talk[] }> {
  if (!voice) return { scenes, talk: [] };
  report(0, 1, 'Getting the voice ready');
  if (voice.startsWith(OWN)) {
    const sound = await new OfflineAudioContext(1, 1, 24_000).decodeAudioData(await (await file(voice.slice(OWN.length))).arrayBuffer()).catch(() => { throw new Error('Your browser cannot open that recording. Record it again.'); });
    const own = { samples: sound.getChannelData(0), rate: sound.sampleRate }; return { scenes: fitRecording(scenes, own), talk: phrases(own) };
  }
  const spoken = await (await import('./voice.ts')).narrate(scenes, voice, report, stop), long = fitScenes(scenes, spoken); return { scenes: long, talk: talkOf(long, spoken) };
}
/** Music, effects and voice together, as the finished film has them. */
export function soundtrack(style: string, scenes: Scene[], talk: Talk[], music: boolean) {
  const turn = turnOf(style, scenes), m = turn === undefined ? score(scenes, false) : filmScore(scenes, turn); if (!music) { m.left.fill(0); m.right.fill(0); } addVoice(m.left, m.right, m.rate, talk);
  const made = new AudioBuffer({ length: m.left.length, numberOfChannels: 2, sampleRate: m.rate }); made.copyToChannel(new Float32Array(m.left), 0); made.copyToChannel(new Float32Array(m.right), 1); return made;
}

/** Makes the film, or one picture for each scene, in the visitor's own browser. Nothing is uploaded. */
export async function makeFilm(job: Job, save: (name: string, body: Blob) => void, report: (done: number, total: number, note: string) => void, stop: AbortSignal): Promise<string[]> {
  // The voice is made first, because a scene lasts at least as long as its line.
  const { scenes, talk } = job.quality === 'storyboard' ? { scenes: job.film.scenes, talk: [] } : await voiced(job.film.scenes, job.voice ?? '', async (id) => job.asset(id).blob, report, stop), speaking = talk.length > 0;
  const brand = styled(job.brand, job.film), f = format(job.format), still = job.quality === 'storyboard', k = { storyboard: 0.5, draft: 2 / 3, final: 1, '4k': 2 }[job.quality], W = even(f.w * k), H = even(f.h * k), total = still ? scenes.length : scenes.reduce((n, s) => n + Math.round(s.seconds * FPS), 0);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d', { alpha: false })!, painter = new Painter(f.w, f.h), pictures = new Map<string, string>(), names: string[] = []; let done = 0, out: Output<Mp4OutputFormat, BufferTarget> | null = null;
  try {
    report(0, total, 'Getting your pictures ready');
    for (const id of new Set([brand.logo, ...scenes.flatMap((s) => [...s.assets, s.photo ?? ''])].filter(Boolean))) {
      const a = job.asset(id), sharp = job.quality === '4k' ? 2800 : 1400; if (!a.type.startsWith('video/')) { pictures.set(id, await inline(a.blob, sharp)); continue; }
      const v = await film(a.blob), shot = await new CanvasSink(v.track, { width: sharp }).getCanvas(Math.min(0.5, v.length / 2)); if (shot) pictures.set(id, await inline(await new Promise<Blob>((ok) => (shot.canvas as HTMLCanvasElement).toBlob((b) => ok(b!), 'image/jpeg', 0.9)), sharp)); v.input.dispose();
    }
    let picture: CanvasSource | null = null;
    if (!still) {
      const video = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1', 'vp8'], { width: W, height: H }); if (!video) throw new Error(job.quality === '4k' ? 'This browser cannot make a 4K video. Choose a smaller size.' : 'This browser cannot make videos. Use a recent Chrome, Edge or Safari.');
      out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }); picture = new CanvasSource(canvas, { codec: video, bitrate: QUALITY_HIGH, keyFrameInterval: 2 }); out.addVideoTrack(picture, { frameRate: FPS });
      const audio = job.music || speaking ? await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48_000 }) : null, sound = audio && new AudioBufferSource({ codec: audio, bitrate: 192_000 }); if (sound) out.addAudioTrack(sound);
      // Has to be set before the file is started.
      if (speaking && isMade(job.voice)) out.setMetadataTags({ comment: AI_VOICE });
      await out.start();
      if (sound) { report(0, total, 'Writing the sound'); await new Promise((r) => setTimeout(r, 30)); const made = soundtrack(job.film.style, scenes, talk, job.music);
        const at48 = new OfflineAudioContext(2, Math.ceil(made.duration * 48_000), 48_000), node = at48.createBufferSource(); node.buffer = made; node.connect(at48.destination); node.start(); await sound.add(await at48.startRendering()); sound.close(); }
    }
    for (const [i, s] of scenes.entries()) {
      const own = (s.visual === 'footage' || s.visual === 'demo') && s.assets[0] ? job.asset(s.assets[0]) : null, clip = own?.type.startsWith('video/') ? await film(own.blob) : null, n = still ? 1 : Math.round(s.seconds * FPS);
      const page = await painter.show(sceneHtml(s, brand, f, (id) => pictures.get(id) ?? '', clip && s.visual === 'footage' ? { html: '', shade: true } : undefined), STAGE_CSS, fitText); if (clip && s.visual === 'footage') (page.firstElementChild as HTMLElement).style.background = 'none';
      // A screen recording plays inside the demo window, so its picture there is swapped on every frame.
      const screen = s.visual === 'demo' ? page.querySelector<HTMLImageElement>('.shot img') : null;
      const shots = clip && new CanvasSink(clip.track, s.visual === 'demo' ? { width: job.quality === '4k' ? 2560 : 1280, poolSize: 2 } : { width: W, height: H, fit: 'cover', poolSize: 2 }).canvasesAtTimestamps(Array.from({ length: n }, (_, q) => ((s.from ?? 0) + q / FPS) % clip.length));
      for (let q = 0; q < n; q++) {
        stop.throwIfAborted(); const t = still ? Math.max(3, s.seconds) : q / FPS, shot = shots ? (await shots.next()).value : null;
        if (screen && shot) { screen.src = (shot.canvas as HTMLCanvasElement).toDataURL('image/jpeg', 0.9); await screen.decode().catch(() => {}); }
        pose(page, t, still ? t : s.seconds);
        if (shot && !screen) { const z = s.items[0] === HOLD ? 1 : 1 + 0.05 * (q / n); c.drawImage(shot.canvas, (W - W * z) / 2, (H - H * z) / 2, W * z, H * z); }
        await painter.paint(c);
        if (still) { const name = `scene-${String(i + 1).padStart(2, '0')}.jpg`; save(name, await toBlob(canvas, 'image/jpeg', 0.9)); names.push(name); }
        else { await picture!.add(done / FPS, 1 / FPS); if (!i && q === Math.min(n - 1, 40)) save('cover.jpg', await toBlob(canvas, 'image/jpeg', 0.9)); }
        report(++done, total, `Making scene ${i + 1} of ${scenes.length}`);
      }
      await shots?.return?.(); clip?.input.dispose();
    }
    if (out) { report(done, total, 'Finishing the file'); await out.finalize(); save('film.mp4', new Blob([out.target.buffer!], { type: 'video/mp4' })); names.push('film.mp4', 'cover.jpg'); out = null; }
    return names;
  } finally { painter.close(); if (out) await out.cancel().catch(() => {}); }
}
