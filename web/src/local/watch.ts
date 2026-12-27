import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import type { Rhythm } from '../../../src/core/rhythm.ts';
import { rhythmOf } from '../../../src/core/watch.ts';
import { findSpeaker } from './long.ts';

const FPS = 8;
export const WATCHED = 90;
/** Watches a video on this computer and returns the numbers of its rhythm. The file is read, never kept, copied or sent. */
export async function watch(file: File, told: (note: string) => void, stop: AbortSignal): Promise<Rhythm> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack().catch(() => null); if (!track || !(await track.canDecode())) throw new Error('Your browser cannot open that video. Save it as an MP4 and try again.');
    const total = await track.computeDuration(); if (total < 5) throw new Error('That video is too short to learn from. Use one of at least five seconds.');
    const long = Math.min(total, WATCHED), wide = track.displayWidth > track.displayHeight, w = wide ? 256 : 144, h = Math.round((w * track.displayHeight) / track.displayWidth), n = Math.floor(long * FPS), list: Uint8Array[] = [];
    const small = document.createElement('canvas'); small.width = w; small.height = h; const c = small.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high'; let k = 0;
    for await (const shot of new CanvasSink(track, { width: w * 2, poolSize: 2 }).canvasesAtTimestamps(Array.from({ length: n }, (_, i) => i / FPS))) {
      stop.throwIfAborted(); if (k++ % 40 === 0) { told(`Watching the video, ${Math.round((k / n) * 100)}%`); await new Promise((ok) => setTimeout(ok)); } if (!shot) { if (list.length) list.push(list.at(-1)!); continue; }
      c.drawImage(shot.canvas as HTMLCanvasElement, 0, 0, w, h); const d = c.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let i = 0; i < g.length; i++) g[i] = (d[i * 4]! * 77 + d[i * 4 + 1]! * 150 + d[i * 4 + 2]! * 29) >> 8; list.push(g);
    }
    told('Looking for the person'); const looks = Math.floor(long / Math.max(0.5, long / 120)), { faces } = await findSpeaker({ file, total, w: track.displayWidth, h: track.displayHeight }, 0, long, stop).catch(() => ({ faces: [] })); stop.throwIfAborted();
    return rhythmOf({ w, h, fps: FPS, list }, faces, looks);
  } finally { input.dispose(); }
}
