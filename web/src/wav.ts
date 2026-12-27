import type { Spoken } from '../../src/core/voice.ts';

/** One track of plain sound, which every part of the studio can read. */
export function wav({ samples, rate }: Spoken): Blob {
  const n = samples.length, out = new DataView(new ArrayBuffer(44 + n * 2)), tag = (at: number, t: string) => [...t].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); tag(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); tag(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i]!)) * 32767, true);
  return new Blob([out.buffer], { type: 'audio/wav' });
}
