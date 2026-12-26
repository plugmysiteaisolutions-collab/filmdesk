import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { env } from '@huggingface/transformers';
import type { Scene } from '../core/schema.ts';
import { speaker, VOICE_FILE } from '../core/speak.ts';
import { addVoice, lineFor, type Spoken } from '../core/voice.ts';

/** The voice model is kept in the home folder, so reinstalling the studio does not download it again. */
const CACHE = process.env.STUDIO_VOICES || join(homedir(), '.cache/plug-studio/voices');
async function voiceFile(voice: string) {
  const at = join(CACHE, `${voice}.bin`);
  if (!existsSync(at)) { const r = await fetch(VOICE_FILE(voice)); if (!r.ok) throw new Error('The voice could not be downloaded. Check your connection.'); mkdirSync(CACHE, { recursive: true }); writeFileSync(at, Buffer.from(await r.arrayBuffer())); }
  const b = readFileSync(at); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}
export async function narrate(scenes: Scene[], voice: string, ownSound: boolean, signal: AbortSignal): Promise<(Spoken | null)[]> {
  env.cacheDir = CACHE;
  const say = await speaker('cpu', voiceFile), out: (Spoken | null)[] = [];
  for (const s of scenes) { signal.throwIfAborted(); const line = lineFor(s, ownSound); out.push(line ? await say(line, voice) : null); }
  return out;
}
/** The voice alone, as long as the film. */
export function writeVoice(file: string, scenes: Scene[], spoken: (Spoken | null)[]) {
  const rate = 48_000, N = Math.round(scenes.reduce((n, s) => n + s.seconds, 0) * rate), left = new Float32Array(N), right = new Float32Array(N); addVoice(left, right, rate, scenes, spoken);
  const wav = Buffer.alloc(44 + N * 4); wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { wav.writeInt16LE(Math.round(left[i]! * 32767), 44 + i * 4); wav.writeInt16LE(Math.round(right[i]! * 32767), 46 + i * 4); }
  writeFileSync(file, wav);
}
