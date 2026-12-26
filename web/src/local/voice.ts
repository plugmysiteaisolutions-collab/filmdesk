import type { Scene } from '../../../src/core/schema.ts';
import { lineFor, type Spoken } from '../../../src/core/voice.ts';

export function narrate(scenes: Scene[], voice: string, report: (done: number, total: number, note: string) => void, stop: AbortSignal) {
  const worker = new Worker(new URL('./voice.worker.ts', import.meta.url), { type: 'module' }), out: (Spoken | null)[] = scenes.map(() => null);
  return new Promise<(Spoken | null)[]>((ok, fail) => {
    stop.addEventListener('abort', () => fail(stop.reason), { once: true });
    worker.onerror = () => fail(new Error('The voice could not start in this browser. Try again, or choose No voice.'));
    worker.onmessage = ({ data }) => {
      if (data.percent !== undefined) report(data.percent, 100, 'Downloading the voice, once (about 90 MB)');
      else if (data.at !== undefined) report(data.at, scenes.length, `Recording the voice for scene ${data.at + 1} of ${scenes.length}`);
      else if (data.i !== undefined) out[data.i] = data.spoken;
      else if (data.error) fail(new Error(data.error)); else ok(out);
    };
    worker.postMessage({ lines: scenes.map((s) => lineFor(s)), voice });
  }).finally(() => worker.terminate());
}
