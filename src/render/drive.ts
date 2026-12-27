import { depthOf, landings, turns } from '../core/depth.ts';
import type { Scene } from '../core/schema.ts';

const SR = 44100, TAU = Math.PI * 2, BEAT = 0.5;
/** Sound for scenes with depth. The beat starts again on every cut, and each thing that lands, types or turns over is heard. All of it is made from the timing, so there is nothing to license. */
export function driveScore(scenes: Pick<Scene, 'seconds' | 'items' | 'headline' | 'assets'>[]) {
  const starts = scenes.reduce<number[]>((a, s) => [...a, a.at(-1)! + s.seconds], [0]), T = starts.at(-1)!, N = Math.round(T * SR), L = new Float32Array(N), R = new Float32Array(N), soft = /music: (warm|calm|nature)/.test(scenes[0]!.items.join(' '));
  let seed = 23; const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; }, hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const make = (sec: number, f: (t: number) => number) => Float32Array.from({ length: Math.round(sec * SR) }, (_, i) => f(i / SR));
  const low = (x: Float32Array, fc: number) => { const k = 1 - Math.exp((-TAU * fc) / SR); let a = 0, b = 0; return x.map((v) => { a += k * (v - a); b += k * (a - b); return b; }); }, high = (x: Float32Array, fc: number) => { const y = low(x, fc); return x.map((v, i) => v - y[i]!); };
  const add = (s: Float32Array, at: number, g: number, pan = 0) => { const o = Math.round(at * SR), l = g * Math.sqrt(1 - pan), r = g * Math.sqrt(1 + pan); for (let i = Math.max(0, -o); i < s.length && o + i < N; i++) { L[o + i]! += s[i]! * l; R[o + i]! += s[i]! * r; } };
  const kick = make(0.32, (t) => Math.sin(TAU * (48 * t + 5.36 * (1 - Math.exp(-28 * t)))) * Math.exp(-t * 9)), clap = high(low(make(0.22, (t) => noise() * Math.exp(-t * 26)), 7000), 900), hat = high(make(0.09, (t) => noise() * Math.exp(-t * 60)), 7000), tick = high(low(make(0.03, (t) => noise() * Math.exp(-t * 190)), 6500), 1800);
  const boom = make(1.4, (t) => Math.sin(TAU * (38 * t + 10 * (1 - Math.exp(-9 * t)))) * Math.exp(-t * 2.8)), rise = high(low(make(0.5, (t) => noise() * (t / 0.5) ** 2.5), 6000), 400), pass = high(low(make(0.2, (t) => noise() * (t / 0.2) ** 2), 4000), 300), bell = (m: number) => make(0.9, (t) => (Math.sin(TAU * hz(m) * t) + 0.4 * Math.sin(TAU * 2.01 * hz(m) * t) * Math.exp(-t * 7)) * Math.exp(-t * 5) * Math.min(1, t / 0.002));
  const saw = (m: number, sec: number, fc: number, fall: number) => low(make(sec, (t) => { let v = 0; for (let k = 1; k < 9; k++) v += (Math.sin(TAU * hz(m) * k * 0.9975 * t + k) + Math.sin(TAU * hz(m) * k * 1.0025 * t + k)) / k; return v * Math.exp(-t * fall) * Math.min(1, t * 250); }), fc);
  const chords = [[45, 57, 60, 64, 71], [41, 57, 60, 65, 72], [36, 55, 60, 64, 71], [43, 55, 59, 62, 74]], basses = chords.map((c) => saw(c[0]!, 0.16, 520, 9)), plucks = new Map([...new Set(chords.flatMap((c) => c.slice(1)))].map((m) => [m, saw(m + 12, 0.3, soft ? 1500 : 3000, 13)]));
  const pads = chords.map((c) => make(BEAT * 4 + 0.2, (t) => { let v = 0; for (const m of c.slice(1)) for (const d of [0.998, 1.002]) v += Math.sin(TAU * hz(m) * d * t) + 0.35 * Math.sin(2 * TAU * hz(m) * d * t); return v * Math.min(1, t * 8) * Math.min(1, (BEAT * 4 + 0.2 - t) * 6) * (1 - 0.5 * Math.exp(-(t % BEAT) * 9)); }));
  const chime = [bell(76), bell(79), bell(83), bell(88)], last = scenes.length - 1; let bar = 0;
  scenes.forEach((s, i) => {
    const a = starts[i]!, long = s.seconds, d = depthOf(s.items), quiet = d?.kind === 'pile' && !i;
    // The opening holds back: a clock and a low note, so the first cut has somewhere to go.
    if (quiet) { add(low(make(long, (t) => { let v = 0; for (const f of [55, 55.4, 82.4, 110.7]) v += Math.sin(TAU * f * t + f) + 0.4 * Math.sin(2 * TAU * f * t); return v * (0.35 + (0.65 * t) / long) * Math.min(1, (long - t) * 30); }), 900), 0, 0.05); for (let q = 0; q < long - 0.4; q += 0.25) add(tick, q, 0.3, (q * 4) % 2 ? 0.4 : -0.4); }
    else for (let b = 0; b * BEAT < long - 0.05; b++) {
      const x = a + b * BEAT, c = (bar + (b >> 2)) % 4, chord = chords[c]!, ending = i === last && b * BEAT >= long - 1.2; if (ending) break;
      if (b % 4 === 0) add(pads[c]!, x, 0.016); add(kick, x, soft ? 0.42 : 0.72); if (b % 2 && !soft) add(clap, x, 0.42); add(hat, x + 0.25, soft ? 0.1 : 0.2, 0.2);
      for (const h of soft ? [0.25] : [0.125, 0.25, 0.375]) add(basses[c]!, x + h, 0.11); for (const [k, n] of (b % 2 ? [1, 3, 2, 4] : [2, 4, 3, 1]).entries()) if (!soft || !(k % 2)) add(plucks.get(chord[n]!)!, x + k * 0.125, 0.032, [-0.5, 0.5, -0.25, 0.25][k]);
    }
    if (!quiet) bar += Math.ceil(long / BEAT / 4);
    add(boom, a, i ? 0.6 : 0.4); if (i < last) add(rise, a + long - 0.5, 0.5, i % 2 ? 0.25 : -0.25);
    if (d?.kind === 'pile') landings(Math.min(6, s.assets.length), long).forEach((x, k) => { add(kick, a + x, 0.55 + 0.05 * k); add(pass, a + x - 0.18, 0.35, k % 2 ? 0.5 : -0.5); add(chime[k % 3]!, a + x, 0.05, k % 2 ? 0.5 : -0.5); });
    if (d?.kind === 'search') { const q = d.parts[0] ?? '', go = Math.min(1.75, 0.45 + q.length * 0.06); [...q].forEach((_, k) => add(tick, a + 0.4 + ((go - 0.4) * (k + 1)) / q.length, 0.45, noise() * 0.3)); add(tick, a + go + 0.15, 1); d.parts.slice(1, 4).forEach((_, k) => add(chime[k]!, a + go + 0.7 + k * 0.25, 0.11, (k - 1) * 0.5)); }
    if (d?.kind === 'card') { const pop = Math.min(0.75, long * 0.35); add(tick, a + pop, 1.2); add(chime[3]!, a + pop + 0.5, 0.12); }
    if (d?.kind === 'ring') turns(d.parts.length + (s.headline ? 1 : 0), long).forEach((x, k) => { if (k) { add(pass, a + x - 0.2, 0.4); add(kick, a + x, 0.4); } });
    if (d?.kind === 'mark') { for (let k = 0; k < 6; k++) add(tick, a + 0.15 + k * 0.06, 0.6, noise() * 0.6); add(tick, a + 2, 1.1); add(chime[1]!, a + 2.02, 0.12); add(chime[3]!, a + 2.1, 0.1); }
  });
  let top = 1e-6; for (let i = 0; i < N; i++) { const g = Math.min(1, (N - i) / (SR * 0.5)); L[i] = Math.tanh(L[i]! * 1.2) * g; R[i] = Math.tanh(R[i]! * 1.2) * g; top = Math.max(top, Math.abs(L[i]!), Math.abs(R[i]!)); }
  const k = 0.86 / top; return { rate: SR, left: L.map((v) => v * k), right: R.map((v) => v * k) };
}
