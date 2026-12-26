import { AutoTokenizer, StyleTextToSpeech2Model, Tensor } from '@huggingface/transformers';
import { phonemes, type Words } from './say.ts';
import type { Spoken } from './voice.ts';

/** The Kokoro voice (Apache 2.0), run on this computer or in this browser. The words are never sent anywhere. */
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
export const VOICE_FILE = (voice: string) => `https://huggingface.co/${MODEL}/resolve/main/voices/${voice}.bin`;
let ready: Promise<[Awaited<ReturnType<typeof StyleTextToSpeech2Model.from_pretrained>>, Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>, Words]> | null = null;

export async function speaker(device: 'cpu' | 'wasm', voiceFile: (voice: string) => Promise<ArrayBuffer>, progress?: (percent: number) => void) {
  ready ??= Promise.all([
    StyleTextToSpeech2Model.from_pretrained(MODEL, { dtype: 'q8', device, progress_callback: (p: { status: string; file?: string; progress?: number }) => { if (p.status === 'progress' && p.file?.endsWith('.onnx')) progress?.(Math.round(p.progress ?? 0)); } }),
    AutoTokenizer.from_pretrained(MODEL),
    import('cmu-pronouncing-dictionary').then((m) => m.dictionary as Words),
  ]);
  const [model, tokenizer, words] = await ready.catch((e) => { ready = null; throw e; }), styles = new Map<string, Float32Array>();
  return async (text: string, voice: string): Promise<Spoken | null> => {
    const said = phonemes(text, words); if (!said) return null;
    let style = styles.get(voice); if (!style) styles.set(voice, (style = new Float32Array(await voiceFile(voice))));
    const { input_ids } = tokenizer(said, { truncation: true }) as { input_ids: Tensor }, at = Math.min(Math.max(input_ids.dims.at(-1)! - 2, 0), 509) * 256;
    const { waveform } = await model({ input_ids, style: new Tensor('float32', style.slice(at, at + 256), [1, 256]), speed: new Tensor('float32', [1], [1]) }) as { waveform: Tensor };
    return { samples: Float32Array.from(waveform.data as Float32Array), rate: 24_000 };
  };
}
