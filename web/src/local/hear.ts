import type { Word } from '../../../src/core/cuts.ts';
import type { Spoken } from '../../../src/core/voice.ts';

/** The clip's sound as one track, or null when it has none. */
export async function soundOf(b: Blob, rate: number): Promise<Spoken | null> {
  const s = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await b.arrayBuffer()).catch(() => null); if (!s) return null;
  const sides = Array.from({ length: s.numberOfChannels }, (_, i) => s.getChannelData(i)); return { rate, samples: Float32Array.from({ length: s.length }, (_, i) => sides.reduce((n, x) => n + x[i]!, 0) / sides.length) };
}
/** Writes down what is said, with the moment of every word. */
export function hear(sound: Spoken, language: string, note: (t: string) => void, stop: AbortSignal): Promise<Word[]> {
  const worker = new Worker(new URL('./hear.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<Word[]>((ok, fail) => {
    stop.addEventListener('abort', () => fail(stop.reason), { once: true }); worker.onerror = () => fail(new Error('We could not listen to this video in your browser. Type the captions yourself.'));
    worker.onmessage = ({ data }) => { if (data.percent !== undefined) note(`Getting ready, once (about 80 MB), ${data.percent}%`); else if (data.ready) note('Listening to your video'); else if (data.error) fail(new Error(data.error)); else ok(data.words); };
    note('Getting ready'); worker.postMessage({ samples: sound.samples, language });
  }).finally(() => worker.terminate());
}
