import { env } from '@huggingface/transformers';
import { speaker, VOICE_FILE } from '../../../src/core/speak.ts';

// The voice runs here, beside the page, so the page keeps responding. The engine's own files come from this site.
env.allowLocalModels = false;
env.backends.onnx.wasm!.wasmPaths = '/ort/';
async function voiceFile(voice: string) {
  const url = VOICE_FILE(voice), kept = await caches.open('filmdesk-voices').catch(() => null), had = await kept?.match(url);
  if (had) return had.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw new Error('The voice could not be downloaded. Check your connection.'); await kept?.put(url, r.clone()); return r.arrayBuffer();
}
onmessage = async (e: MessageEvent<{ lines: string[]; voice: string }>) => {
  try {
    const say = await speaker('wasm', voiceFile, (percent) => postMessage({ percent }));
    for (const [i, line] of e.data.lines.entries()) { postMessage({ at: i }); postMessage({ i, spoken: line ? await say(line, e.data.voice) : null }); }
    postMessage({ done: true });
  } catch (x) { console.error(x); postMessage({ error: 'The voice could not start in this browser. Try again, or choose No voice.' }); }
};
