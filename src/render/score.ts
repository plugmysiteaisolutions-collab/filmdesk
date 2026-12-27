import { writeFileSync } from 'node:fs';
import type { Scene } from '../core/schema.ts';
import { filmScore, score } from './music.ts';

/** Saves the film's music as a WAV file. */
export function writeScore(file: string, scenes: Pick<Scene, 'visual' | 'seconds' | 'items'>[], immersive = false, quiet?: number) {
  const { rate: SR, left, right } = (quiet === undefined ? score(scenes, immersive) : filmScore(scenes, quiet)), N = left.length;
  const wav = Buffer.alloc(44 + N * 4); wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { wav.writeInt16LE(Math.round(left[i]! * 32767), 44 + i * 4); wav.writeInt16LE(Math.round(right[i]! * 32767), 46 + i * 4); }
  writeFileSync(file, wav);
}
