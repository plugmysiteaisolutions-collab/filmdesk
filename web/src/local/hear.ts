import type { Word } from '../../../src/core/cuts.ts';
import type { Spoken } from '../../../src/core/voice.ts';

/** The clip's sound as one track, or null when it has none. */
export async function soundOf(b: Blob, rate: number): Promise<Spoken | null> {
  // A large file is read bit by bit. Opening all of it at once would fill the memory.
  if (b.size > 200_000_000) return (await import('./long.ts')).wholeSound(b, rate);
  const s = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await b.arrayBuffer()).catch(() => null); if (!s) return null;
  const sides = Array.from({ length: s.numberOfChannels }, (_, i) => s.getChannelData(i)); return { rate, samples: Float32Array.from({ length: s.length }, (_, i) => sides.reduce((n, x) => n + x[i]!, 0) / sides.length) };
}
/** One listener for many parts of a recording. The listening model is loaded once and kept until `end`. */
export function hearing(language: string, note: (t: string) => void, stop: AbortSignal) {
  const worker = new Worker(new URL('./hear.worker.ts', import.meta.url), { type: 'module' }); let settled: { ok: (w: Word[]) => void; fail: (e: unknown) => void } | undefined;
  const give = (f: (s: NonNullable<typeof settled>) => void) => { const s = settled; settled = undefined; if (s) f(s); };
  stop.addEventListener('abort', () => give((s) => s.fail(stop.reason)), { once: true }); worker.onerror = () => give((s) => s.fail(new Error('We could not listen to this video in your browser. Type the captions yourself.')));
  worker.onmessage = ({ data }) => { if (data.percent !== undefined) note(`Getting ready, once (about 80 MB), ${data.percent}%`); else if (data.ready) note('Listening to your video'); else if (data.error) give((s) => s.fail(new Error(data.error))); else give((s) => s.ok(data.words)); };
  return { say: (samples: Float32Array) => new Promise<Word[]>((ok, fail) => { stop.throwIfAborted(); settled = { ok, fail }; worker.postMessage({ samples, language }); }), end: () => worker.terminate() };
}
/** Writes down what is said, with the moment of every word. */
export async function hear(sound: Spoken, language: string, note: (t: string) => void, stop: AbortSignal): Promise<Word[]> {
  const h = hearing(language, note, stop); note('Getting ready'); try { return await h.say(sound.samples); } finally { h.end(); }
}
