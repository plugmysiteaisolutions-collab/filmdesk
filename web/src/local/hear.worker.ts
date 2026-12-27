import { type AutomaticSpeechRecognitionPipeline, env, pipeline } from '@huggingface/transformers';

// Listens to a clip on the visitor's own computer. The sound never leaves the page; only the listening model is downloaded.
env.allowLocalModels = false;
env.backends.onnx.wasm!.wasmPaths = '/ort/';
let model: Promise<AutomaticSpeechRecognitionPipeline> | undefined;
onmessage = async (e: MessageEvent<{ samples: Float32Array; language: string }>) => {
  try {
    const hear = await (model ??= (pipeline as (task: string, model: string, options: object) => Promise<AutomaticSpeechRecognitionPipeline>)('automatic-speech-recognition', 'onnx-community/whisper-base_timestamped', { dtype: 'q8', device: 'wasm', progress_callback: (p: { status: string; file?: string; progress?: number }) => { if (p.status === 'progress' && p.file?.includes('decoder')) postMessage({ percent: Math.round(p.progress ?? 0) }); } }));
    postMessage({ ready: true });
    const said = await hear(e.data.samples, { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5, language: e.data.language, task: 'transcribe' }), one = Array.isArray(said) ? said[0]! : said;
    postMessage({ words: (one.chunks ?? []).map((c) => ({ text: c.text, from: c.timestamp[0] ?? 0, to: c.timestamp[1] ?? (c.timestamp[0] ?? 0) + 0.4 })) });
  } catch (x) { console.error(x); model = undefined; postMessage({ error: 'We could not listen to this video in your browser. Try again, or type the captions yourself.' }); }
};
