import type { Scene } from '../../../src/core/schema.ts';
import { lineFor, type Spoken } from '../../../src/core/voice.ts';

/** What has been said while this page is open, so playing it again or making the video does not start over. The oldest goes first. */
const said = new Map<string, Spoken>(), MANY = 80;
/** Whether the voice is already in this browser. */
const saved = async () => { try { return (await (await caches.open('transformers-cache')).keys()).some((r) => r.url.includes('Kokoro') && r.url.endsWith('.onnx')); } catch { return false; } };

export async function narrate(scenes: Scene[], voice: string, ownSound: boolean, report: (done: number, total: number, note: string) => void, stop: AbortSignal): Promise<(Spoken | null)[]> {
  const lines = scenes.map((s) => lineFor(s, ownSound)), key = (l: string) => `${voice}|${l}`, out = lines.map((l) => said.get(key(l)) ?? null), missing = lines.map((l, i) => (l && !out[i] ? i : -1)).filter((i) => i >= 0);
  if (!missing.length) return out;
  const had = await saved(); stop.throwIfAborted();
  const worker = new Worker(new URL('./voice.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<(Spoken | null)[]>((ok, fail) => {
    stop.addEventListener('abort', () => fail(stop.reason), { once: true });
    worker.onerror = () => fail(new Error('The voice could not start in this browser. Try again, or choose No voice.'));
    worker.onmessage = ({ data }) => {
      if (data.percent !== undefined) report(data.percent, 100, had ? 'Getting the voice ready' : 'Downloading the voice, once (about 90 MB)');
      else if (data.at !== undefined) report(data.at, missing.length, `Recording line ${data.at + 1} of ${missing.length}`);
      else if (data.i !== undefined) { const at = missing[data.i]!; out[at] = data.spoken; if (data.spoken) { said.set(key(lines[at]!), data.spoken); if (said.size > MANY) said.delete(said.keys().next().value!); } }
      else if (data.error) fail(new Error(data.error)); else ok(out);
    };
    worker.postMessage({ lines: missing.map((i) => lines[i]!), voice });
  }).finally(() => worker.terminate());
}
