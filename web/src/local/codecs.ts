import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, type AudioEncodingConfig, type VideoEncodingConfig } from 'mediabunny';

/** Settings to try for the picture, best first. */
export const PICTURE: VideoEncodingConfig[] = [
  { codec: 'avc', bitrate: QUALITY_HIGH, keyFrameInterval: 2 },
  { codec: 'avc', bitrate: QUALITY_HIGH, keyFrameInterval: 2, hardwareAcceleration: 'prefer-software' },
  ...(['hevc', 'vp9', 'av1', 'vp8'] as const).map((codec) => ({ codec, bitrate: QUALITY_HIGH, keyFrameInterval: 2 })),
];
/** Settings to try for the sound, best first. */
export const SOUND: AudioEncodingConfig[] = [{ codec: 'aac', bitrate: 192_000 }, { codec: 'aac', bitrate: 128_000 }, { codec: 'opus', bitrate: 160_000 }];

/** The first setup that really makes something. A phone can say yes to one and then fail on the first frame, so each is tried. */
export async function firstThatWorks<T>(setups: T[], attempt: (setup: T) => Promise<void>, ms = 10_000): Promise<{ setup: T | null; problems: string[] }> {
  const problems: string[] = [];
  for (const setup of setups) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { await Promise.race([attempt(setup), new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('Took too long')), ms); })]); return { setup, problems }; }
    catch (e) { problems.push(e instanceof Error ? e.message : String(e)); } finally { clearTimeout(timer); }
  }
  return { setup: null, problems };
}

async function tiny(fill: (out: Output) => () => Promise<void>) {
  const out = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  try { const go = fill(out); await out.start(); await go(); await out.finalize(); } catch (e) { void out.cancel().catch(() => {}); throw e; }
}

/** Makes six frames in this size. */
export const tryPicture = (W: number, H: number, rate: number) => (setup: VideoEncodingConfig) => tiny((out) => {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d', { alpha: false })!, source = new CanvasSource(canvas, setup); out.addVideoTrack(source, { frameRate: rate });
  return async () => { for (let i = 0; i < 6; i++) { c.fillStyle = `hsl(${i * 60} 60% 50%)`; c.fillRect(0, 0, W, H); await source.add(i / rate, 1 / rate); } source.close(); };
});

/** Makes half a second of sound. */
export const trySound = (setup: AudioEncodingConfig) => tiny((out) => {
  const source = new AudioBufferSource(setup), made = new AudioBuffer({ length: 24_000, numberOfChannels: 2, sampleRate: 48_000 }); for (const n of [0, 1]) made.getChannelData(n).forEach((_, i, all) => { all[i] = Math.sin(i / 20) * 0.2; }); out.addAudioTrack(source);
  return async () => { await source.add(made); source.close(); };
});
