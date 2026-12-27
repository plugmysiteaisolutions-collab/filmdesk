import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { env } from '@huggingface/transformers';
import type { Scene } from '../core/schema.ts';
import { speaker, VOICE_FILE } from '../core/speak.ts';
import { addMoments } from './music.ts';
import { addVoice, lineFor, type Spoken, type Talk } from '../core/voice.ts';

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
/** The customer's own recording, read as plain sound whatever file it came in. */
export async function recording(path: string, signal: AbortSignal): Promise<Spoken> {
  const rate = 24_000, { stdout } = await promisify(execFile)('ffmpeg', ['-v', 'error', '-protocol_whitelist', 'file,pipe', '-i', path, '-t', '300', '-vn', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { signal, encoding: 'buffer', maxBuffer: 64 << 20 });
  return { rate, samples: new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.byteLength - (stdout.byteLength % 4))) };
}
/** The voice alone, as long as the film. */
export function writeVoice(file: string, scenes: Scene[], talk: Talk[], moments = false) {
  const rate = 48_000, N = Math.round(scenes.reduce((n, s) => n + s.seconds, 0) * rate), left = new Float32Array(N), right = new Float32Array(N); addVoice(left, right, rate, talk); if (moments) addMoments(left, right, rate, scenes);
  const wav = Buffer.alloc(44 + N * 4); wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { wav.writeInt16LE(Math.round(left[i]! * 32767), 44 + i * 4); wav.writeInt16LE(Math.round(right[i]! * 32767), 46 + i * 4); }
  writeFileSync(file, wav);
}
