import type { Seen as Height } from '../../../src/core/talk.ts';
import { ALL_FORMATS, AudioBufferSink, BlobSource, BufferTarget, CanvasSink, Conversion, getFirstEncodableVideoCodec, Input, Mp4OutputFormat, Output } from 'mediabunny';
import { sentenced, settle, type Word } from '../../../src/core/cuts.ts';
import { edge, follow, lookAt, type Seen, type Step } from '../../../src/core/follow.ts';
import { splits } from '../../../src/core/moments.ts';
import type { Spoken } from '../../../src/core/voice.ts';
import { hearing } from './hear.ts';

/** A long video is read from the file a little at a time. It is never copied, uploaded or saved. */
const open = (b: Blob) => new Input({ source: new BlobSource(b), formats: ALL_FORMATS });
export const LONGEST = 60;
export type Long = { file: File; total: number; w: number; h: number };

export async function lookOver(file: File): Promise<Long> {
  const input = open(file);
  try {
    const picture = await input.getPrimaryVideoTrack().catch(() => null), sound = await input.getPrimaryAudioTrack().catch(() => null);
    if (!picture || !(await picture.canDecode())) throw new Error('Your browser cannot open that video. Save it as an MP4 and try again.');
    if (!sound || !(await sound.canDecode())) throw new Error('This video has no sound we can listen to. Clips are chosen from what is said.');
    const total = await picture.computeDuration(); if (total < 20) throw new Error('This video is already short. Use "Your own video" to caption it.'); if (total > LONGEST * 60) throw new Error(`Use a video of up to ${LONGEST} minutes. For a longer one, split it first.`);
    return { file, total, w: picture.displayWidth, h: picture.displayHeight };
  } finally { input.dispose(); }
}

/** The sound from one moment to another as one track at `rate`. Small whole numbers, so an hour of talk fits in memory. */
async function soundOf(file: Blob, from: number, to: number, rate: number, stop: AbortSignal, told?: (part: number) => void): Promise<Int16Array> {
  const input = open(file), out = new Int16Array(Math.ceil((to - from) * rate));
  try {
    const track = (await input.getPrimaryAudioTrack())!; let shown = 0;
    for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers(from, to)) {
      stop.throwIfAborted(); const sides = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)), step = buffer.sampleRate / rate, first = Math.max(0, Math.ceil((timestamp - from) * rate)), last = Math.min(out.length, Math.ceil((timestamp - from + buffer.duration) * rate));
      for (let k = first; k < last; k++) {
        // Averages what falls inside one new sample, which keeps high notes from folding into the voice.
        const a = Math.max(0, (k / rate - (timestamp - from)) * buffer.sampleRate); let v = 0, n = 0; for (let i = Math.floor(a); i < Math.max(Math.floor(a) + 1, a + step) && i < buffer.length; i++, n++) for (const s of sides) v += s[i]!; if (n) out[k] = Math.max(-1, Math.min(1, v / n / sides.length)) * 32767;
      }
      if (told && timestamp - shown > 5) { shown = timestamp; told((timestamp - from) / (to - from)); await new Promise((ok) => setTimeout(ok)); }
    }
    return out;
  } finally { input.dispose(); }
}
const loud = (x: Int16Array) => Float32Array.from(x, (v) => v / 32767);
export const clipSound = async (file: Blob, from: number, to: number, stop: AbortSignal): Promise<Spoken> => ({ rate: 44_100, samples: loud(await soundOf(file, from, to, 44_100, stop)) });

/** All of the sound, or null when there is none this browser can open. */
export async function wholeSound(b: Blob, rate: number): Promise<Spoken | null> {
  const input = open(b); let total = 0; try { const t = await input.getPrimaryAudioTrack().catch(() => null); if (!t || !(await t.canDecode())) return null; total = await t.computeDuration(); } finally { input.dispose(); }
  return { rate, samples: loud(await soundOf(b, 0, total, rate, new AbortController().signal)) };
}

/** Writes down everything said in a long video, part by part. `told` gets the seconds done, and the seconds of work left once that is known. */
export async function listen(long: Long, language: string, told: (note: string, done: number, left?: number) => void, stop: AbortSignal): Promise<Word[]> {
  const rate = 16_000; told('Reading the sound', 0); const all = await soundOf(long.file, 0, long.total, rate, stop, (k) => told(`Reading the sound, ${Math.round(k * 100)}%`, 0));
  const cuts = splits(all, rate), out: Word[] = [], h = hearing(language, (t) => { if (!out.length) told(t, 0); }, stop); let began = 0;
  try {
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i]! / rate, samples = loud(all.subarray(cuts[i]!, cuts[i + 1]!)), said = await h.say(samples);
      for (const w of settle(said, { samples, rate })) out.push({ text: w.text, from: w.from + a, to: w.to + a });
      const done = cuts[i + 1]! / rate, first = cuts[1]! / rate; if (!began) began = performance.now();
      told('Listening to your video', done, i ? ((performance.now() - began) / 1000 / (done - first)) * (long.total - done) : undefined);
    }
    return sentenced(out);
  } finally { h.end(); }
}

type Faces = { detectAllFaces: (c: HTMLCanvasElement, o: unknown) => Promise<{ box: { x: number; y: number; width: number; height: number }; score: number }[]>; options: unknown };
let faces: Promise<Faces> | undefined;
const watcher = () => (faces ??= import('@vladmandic/face-api').then(async (f) => { await f.nets.tinyFaceDetector.loadFromUri('/faces'); return { detectAllFaces: (c, o) => f.detectAllFaces(c, o as InstanceType<typeof f.TinyFaceDetectorOptions>).run(), options: new f.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 }) } as Faces; }));
/** The moment between two others where the picture changes most. */
async function cutNear(track: NonNullable<Awaited<ReturnType<Input['getPrimaryVideoTrack']>>>, a: number, b: number): Promise<number> {
  const times = Array.from({ length: Math.max(2, Math.ceil((b - a) * 24)) }, (_, i, all = Math.max(2, Math.ceil((b - a) * 24))) => a + ((b - a) * i) / (all - 1)), small = document.createElement('canvas'); small.width = 32; small.height = 18; const c = small.getContext('2d', { willReadFrequently: true })!; let last: Uint8ClampedArray | undefined, most = 0, at = b, k = 0;
  for await (const shot of new CanvasSink(track, { width: 160, poolSize: 2 }).canvasesAtTimestamps(times)) { const t = times[k++]!; if (!shot) continue; c.drawImage(shot.canvas as HTMLCanvasElement, 0, 0, 32, 18); const d = c.getImageData(0, 0, 32, 18).data; if (last) { let n = 0; for (let i = 0; i < d.length; i++) n += Math.abs(d[i]! - last[i]!); if (n > most) { most = n; at = t; } } last = d; }
  return at;
}
/** Where the person is through one part, so the tall picture can follow them, and how high their face is, so nothing covers it. Runs on this computer. Nobody is recognized, only found. */
export async function findSpeaker(long: Long, from: number, to: number, stop: AbortSignal): Promise<{ steps: Step[]; faces: Height[] }> {
  const f = await watcher().catch((e: unknown) => { console.error(e); faces = undefined; return null; }); if (!f) return { steps: [], faces: [] };
  const input = open(long.file), every = Math.max(0.5, (to - from) / 120), times = Array.from({ length: Math.floor((to - from) / every) }, (_, i) => from + i * every), seen: Seen[] = [], high: Height[] = [];
  try {
    const track = (await input.getPrimaryVideoTrack())!; let k = 0;
    for await (const shot of new CanvasSink(track, { width: Math.min(720, long.w), poolSize: 2 }).canvasesAtTimestamps(times)) {
      stop.throwIfAborted(); const at = times[k++]! - from; if (!shot) continue; const c = shot.canvas as HTMLCanvasElement;
      const found = await f.detectAllFaces(c, f.options), main = [...found].sort((a, b) => b.box.width - a.box.width)[0]; if (main) high.push({ at, top: Math.max(0, main.box.y / c.height), bottom: Math.min(1, (main.box.y + main.box.height) / c.height) });
      seen.push({ at, faces: found.map((d) => ({ x: (d.box.x + d.box.width / 2) / c.width, w: d.box.width / c.width })) });
    }
    const steps = follow(seen);
    // A camera cut happens somewhere between two looks. This finds the frame, so nobody is off screen for a moment.
    for (const s of steps) if (!s.over && s.at) s.at = await cutNear(track, from + s.at - every, from + s.at).catch(() => from + s.at) - from;
    return { steps, faces: high.length < Math.max(1, seen.length * 0.2) ? [] : high };
  } finally { input.dispose(); }
}

/** Where the largest face is in a still picture as a tall frame shows it. Null when there is none. */
export async function faceOn(url: string): Promise<{ top: number; bottom: number } | null> {
  const f = await watcher().catch(() => { faces = undefined; return null; }); if (!f) return null;
  const img = new Image(); img.src = url; await img.decode(); const c = document.createElement('canvas'); c.width = 405; c.height = 720; const k = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; c.getContext('2d')!.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  const main = [...(await f.detectAllFaces(c, f.options))].sort((a, b) => b.box.width - a.box.width)[0]; return main ? { top: Math.max(0, main.box.y / c.height), bottom: Math.min(1, (main.box.y + main.box.height) / c.height) } : null;
}

/** How the tall picture is cut from the video: following the person, fixed at one place, or the whole picture with bars. */
export type Framing = { kind: 'follow'; steps: Step[] } | { kind: 'fixed'; x: number } | { kind: 'whole' };
export const windowAt = (long: { w: number; h: number }, f: Framing, t: number) => { const part = Math.min(1, (long.h * 9) / 16 / long.w); return { part, left: edge(f.kind === 'fixed' ? f.x : f.kind === 'follow' ? lookAt(f.steps, t) : 0.5, part) }; };

/** One part as a small tall video without sound. Its sound goes into the film as the voice, so cuts stay clean. */
export async function cutOut(long: Long, from: number, to: number, framing: Framing, told: (part: number) => void, stop: AbortSignal, fine = false, fps: 30 | 60 = 30): Promise<Blob> {
  // A cut in 4K only helps when the part that stays in the picture has more to show than 1080 across.
  const across = framing.kind === 'whole' ? long.w : long.w * windowAt(long, framing, 0).part, can = (w: number) => getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1', 'vp8'], { width: w, height: (w * 16) / 9 }), big = fine && across > 1080 ? await can(2160) : null;
  const W = big ? 2160 : 1080, H = (W * 16) / 9, codec = big ?? (await can(W)); if (!codec) throw new Error('This browser cannot make videos. Use a recent Chrome, Edge or Safari.');
  const input = open(long.file), canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d', { alpha: false })!; c.imageSmoothingQuality = 'high'; let first: number | undefined;
  try {
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    const job = await Conversion.init({ input, output, trim: { start: from, end: to }, audio: { discard: true }, showWarnings: false, video: { codec, bitrate: (big ? 32_000_000 : 9_000_000) * (fps > 30 ? 1.4 : 1), frameRate: fps, keyFrameInterval: 1, forceTranscode: true, processedWidth: W, processedHeight: H, process: (s) => {
      first ??= s.timestamp; const w = s.displayWidth, h = s.displayHeight;
      if (framing.kind === 'whole') { const k = Math.min(W / w, H / h); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); s.draw(c, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k); return canvas; }
      const { part, left } = windowAt({ w, h }, framing, s.timestamp - first), sw = w * part, sh = Math.min(h, (sw * 16) / 9); s.draw(c, w * left, (h - sh) / 2, sw, sh, 0, 0, W, H); return canvas;
    } } });
    if (!job.isValid) throw new Error('Your browser could not cut this video. Save it as an MP4 and try again.');
    job.onProgress = (p) => told(p); const quit = () => void job.cancel(); stop.addEventListener('abort', quit, { once: true });
    try { await job.execute(); } catch (e) { stop.throwIfAborted(); throw e; } finally { stop.removeEventListener('abort', quit); }
    return new Blob([output.target.buffer!], { type: 'video/mp4' });
  } finally { input.dispose(); }
}
/** One picture from the video, to show before a part is played. */
export async function stillOf(long: Long, at: number): Promise<string> {
  const input = open(long.file);
  try { const shot = await new CanvasSink((await input.getPrimaryVideoTrack())!, { height: 640 }).getCanvas(at); return shot ? (shot.canvas as HTMLCanvasElement).toDataURL('image/jpeg', 0.85) : ''; } finally { input.dispose(); }
}
