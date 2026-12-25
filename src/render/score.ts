import { writeFileSync } from 'node:fs';
import type { Scene } from '../core/schema.ts';
import { passes } from './flights.ts';

/** Original music and sound effects, built from the film's own timing. No samples, so there is nothing to license. */
export function writeScore(file: string, scenes: Pick<Scene, 'visual' | 'seconds' | 'items'>[], immersive = false) {
  const SR = 44100, starts = scenes.reduce<number[]>((a, s) => [...a, a.at(-1)! + s.seconds], [0]), T = starts.at(-1)!, N = Math.round(T * SR), L = new Float32Array(N), Rt = new Float32Array(N);
  let seed = 7; const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; }, hz = (m: number) => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2;
  const make = (sec: number, f: (t: number, i: number) => number) => Float32Array.from({ length: Math.round(sec * SR) }, (_, i) => f(i / SR, i));
  const low = (x: Float32Array, fc: number) => { const k = 1 - Math.exp((-TAU * fc) / SR); let a = 0, b = 0; return x.map((v) => { a += k * (v - a); b += k * (a - b); return b; }); };
  const high = (x: Float32Array, fc: number) => { const y = low(x, fc); return x.map((v, i) => v - y[i]!); };
  const add = (s: Float32Array, at: number, g: number, pan = 0) => { const o = Math.round(at * SR), l = g * Math.sqrt(1 - pan), r = g * Math.sqrt(1 + pan); for (let i = Math.max(0, -o); i < s.length && o + i < N; i++) { L[o + i]! += s[i]! * l; Rt[o + i]! += s[i]! * r; } };
  const beat = 60 / 112, bar = beat * 4, tense = scenes.findIndex((s) => !['desk', 'clutter', 'search', 'words'].includes(s.visual)), drop = tense > 0 && starts[tense]! < T * 0.5 ? starts[tense]! : 0, end = T - Math.min(3, scenes.at(-1)!.seconds * 0.55);
  const kick = make(0.4, (t) => Math.sin(TAU * (47 * t + 7.5 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 9)), clap = high(low(make(0.25, (t) => noise() * Math.exp(-t * 26)), 7000), 900), hat = high(make(0.07, (t) => noise() * Math.exp(-t * 70)), 7000);
  const key = (m: number) => make(0.7, (t) => { let v = 0; for (let k = 1; k < 6; k++) v += (Math.sin(TAU * hz(m) * k * t) * Math.exp(-t * (2.2 + k * 1.6))) / k ** 1.4; return v * Math.min(1, t / 0.004); });
  const bass = (m: number) => make(beat * 0.42, (t) => Math.tanh(1.8 * (Math.sin(TAU * hz(m - 24) * t) + 0.3 * Math.sin(TAU * hz(m - 12) * t))) * Math.exp(-t * 4) * Math.min(1, t / 0.003));
  const pad = (ch: number[]) => low(make(bar + 0.3, (t) => { let v = 0; for (const m of ch) for (const d of [0.996, 1.004]) for (let k = 1; k < 5; k++) v += Math.sin(TAU * hz(m) * d * k * t + k * m) / k; return v * Math.min(1, t / 0.3) * Math.min(1, (bar + 0.3 - t) / 0.4); }), 1500);
  const chords = [[57, 60, 64, 69], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], pads = chords.map(pad), basses = chords.map((c) => bass(c[0]!)), keys = chords.map((c) => c.map((m) => key(m + 12)));

  if (drop) {
    add(low(make(drop + 0.2, (t) => { let v = 0; for (let k = 1; k < 5; k++) v += Math.sin(TAU * hz(33) * k * t + Math.sin(t * 0.7)) / k; return v * Math.min(1, t / 0.4) * Math.min(1, (drop + 0.2 - t) / 0.1); }), 500), 0, 0.12);
    const tick = high(make(0.03, (t) => noise() * Math.exp(-t * 180)), 3000); for (let q = 0; q < drop - 0.6; q += beat) add(tick, q, 0.1, Math.round(q / beat) % 2 ? 0.25 : -0.25);
    const rise = Math.min(1.6, drop); add(high(make(rise, (t) => noise() * (t / rise) ** 3), 500), drop - rise, 0.08);
  }
  for (let b = 0; drop + b * bar < T; b++) {
    const at = drop + b * bar, c = b % 4; add(pads[c]!, at, 0.03);
    for (let s = 0; s < 16; s++) {
      const u = at + (s * beat) / 4; if (u > end) break;
      if (s % 4 === 0) add(kick, u, 0.62); if (s === 4 || s === 12) add(clap, u, 0.2); if (s % 2 || s % 4 === 2) add(hat, u, s % 4 === 2 ? 0.05 : 0.02, 0.3);
      if ([0, 3, 6, 8, 11, 14].includes(s)) add(basses[c]!, u, 0.17); if ([0, 3, 6, 10, 12].includes(s)) add(keys[c]![(s * 5 + b) % 4]!, u, 0.075, s % 4 ? -0.45 : 0.45);
    }
  }
  // Sounds that match the picture. The music dips a little under each cut.
  for (const a of starts.slice(1, -1)) { const k = Math.round(a * SR), m = Math.round(0.22 * SR); for (let i = 0; i < m && k + i < N; i++) { const g = 0.55 + (0.45 * i) / m; L[k + i]! *= g; Rt[k + i]! *= g; } }
  const whoosh = high(low(make(0.55, (t) => noise() * (t < 0.36 ? (t / 0.36) ** 2.6 : Math.exp(-(t - 0.36) * 20))), 5200), 300), boom = make(1.2, (t) => Math.sin(TAU * (36 * t + 5 * (1 - Math.exp(-t * 14)))) * Math.exp(-t * 3.6)), thud = low(make(0.2, (t) => noise() * Math.exp(-t * 32)), 1400);
  const pop = (m: number) => make(0.16, (t) => Math.sin(TAU * hz(m) * t - 18 * Math.exp(-t * 40)) * Math.exp(-t * 24)), ding = (m: number) => make(1.1, (t) => (Math.sin(TAU * hz(m) * t) + 0.35 * Math.sin(2 * TAU * hz(m) * t)) * Math.exp(-t * 5));
  starts.slice(1, -1).forEach((a, i) => { add(whoosh, a - 0.36, 0.24, i % 2 ? 0.3 : -0.3); add(boom, a, a === drop ? 0.55 : 0.28); });
  // Immersive films: each piece is heard rushing past on its own side, and every scene lands with weight.
  if (immersive) {
    const rush = low(make(0.7, (t) => noise() * Math.exp(-(((t - 0.42) / 0.13) ** 2)) * (0.6 + 0.4 * Math.sin(t * 30))), 2600), sub = make(1.6, (t) => Math.sin(TAU * (31 * t + 7 * (1 - Math.exp(-t * 9)))) * Math.exp(-t * 2.6)), suck = high(make(0.5, (t) => noise() * (t / 0.5) ** 4), 900);
    scenes.forEach((s, i) => { const a = starts[i]!; for (const p of passes(i, s.seconds)) add(rush, a + p.at - 0.42, 0.42, p.side); if (i) { add(sub, a + 0.02, 0.4); add(suck, a - 0.5, 0.1); } });
  }
  scenes.forEach((s, i) => {
    const a = starts[i]!, scale = [0, 3, 5, 7, 10, 12];
    if (s.visual === 'desk') for (let k = 0; k < 3; k++) add(thud, a + 0.12 + k * 0.2, 0.6);
    if (s.visual === 'clutter') for (let k = 0; k < 5; k++) add(thud, a + 0.2 + k * 0.13, 0.5);
    if (s.visual === 'tiles') s.items.forEach((_, k) => add(pop(66 + scale[k % 6]!), a + 0.1 + k * 0.08, 0.07, ((k % 3) - 1) * 0.5));
    if (s.visual === 'cards') s.items.slice(0, 4).forEach((_, k) => add(pop(72 + scale[k]!), a + 0.35 + k * 0.26, 0.11));
    if (['hub', 'network', 'growth', 'dashboard'].includes(s.visual)) s.items.slice(0, 8).forEach((_, k) => add(pop(64 + scale[k % 6]!), a + 0.4 + k * (s.visual === 'growth' ? 0.3 : 0.14), 0.12, k % 2 ? 0.4 : -0.4));
    if (s.visual === 'chat') [74, 81].forEach((m, k) => add(pop(m), a + 0.85 + k * 0.45, 0.13, k ? 0.4 : -0.4));
    if (s.visual === 'search') add(pop(79), a + 0.7, 0.13);
    if (['payment', 'booking', 'logo'].includes(s.visual)) (s.visual === 'logo' ? [69, 76, 81] : [81, 88]).forEach((m, k) => add(ding(m), a + 1.05 + k * 0.085, 0.13));
  });
  const fade = Math.min(1.4, T / 4) * SR; let top = 1e-6; for (let i = 0; i < N; i++) { const g = N - i < fade ? ((N - i) / fade) ** 1.5 : 1; L[i] = Math.tanh(L[i]! * 1.15) * g; Rt[i] = Math.tanh(Rt[i]! * 1.15) * g; top = Math.max(top, Math.abs(L[i]!), Math.abs(Rt[i]!)); }
  const wav = Buffer.alloc(44 + N * 4); wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { wav.writeInt16LE(Math.round((L[i]! / top) * 28200), 44 + i * 4); wav.writeInt16LE(Math.round((Rt[i]! / top) * 28200), 46 + i * 4); }
  writeFileSync(file, wav);
}
