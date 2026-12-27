import { depthOf } from '../core/depth.ts';
import { momentOf } from '../core/dna.ts';
import type { Scene } from '../core/schema.ts';
import { driveScore } from './drive.ts';
import { passes } from './flights.ts';

/** Original music and sound effects, built from the film's own timing. No samples, so there is nothing to license. */
export function score(scenes: Pick<Scene, 'visual' | 'seconds' | 'items'>[], immersive = false) {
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
  const k = 28200 / 32767 / top; return { rate: SR, left: L.map((v) => v * k), right: Rt.map((v) => v * k) };
}

/** Written on a scene, it holds the music back while that scene plays. */
export const STOP = 'music: stop';
/** For the film titles look, and any film that names its music: the scene where the trouble ends, which is the first one with a light tone. Other films get none. */
export function turnOf(style: string, scenes: (Pick<Scene, 'tone'> & Partial<Pick<Scene, 'items'>>)[]): number | undefined {
  if (scenes.some((s) => depthOf(s.items ?? []))) return 0;
  if (!style.startsWith('cinema') && !scenes[0]?.items?.some((x) => x.startsWith('music: ') && x !== STOP)) return undefined;
  return Math.max(0, scenes.findIndex((s) => s.tone === 'light'));
}
/**
 * Quiet music for real footage. A clock and a low note until scene `turn`, then piano and a slow pulse, and one long chord to end on.
 * Also made from the timing alone, with no samples.
 */
export function filmScore(scenes: (Pick<Scene, 'seconds' | 'items'> & Partial<Pick<Scene, 'headline' | 'assets'>>)[], turn: number) {
  if (scenes.some((s) => depthOf(s.items))) return driveScore(scenes.map((s) => ({ headline: '', assets: [], ...s })));
  const SR = 44100, TAU = Math.PI * 2, starts = scenes.reduce<number[]>((a, s) => [...a, a.at(-1)! + s.seconds], [0]), T = starts.at(-1)!, N = Math.round(T * SR), L = new Float32Array(N), R = new Float32Array(N);
  let seed = 11; const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; }, hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const make = (sec: number, f: (t: number) => number) => Float32Array.from({ length: Math.round(sec * SR) }, (_, i) => f(i / SR));
  const add = (s: Float32Array, at: number, g: number, pan = 0) => { const o = Math.round(at * SR), l = g * Math.sqrt(1 - pan), r = g * Math.sqrt(1 + pan); for (let i = Math.max(0, -o); i < s.length && o + i < N; i++) { L[o + i]! += s[i]! * l; R[o + i]! += s[i]! * r; } };
  const notes = new Map<number, Float32Array>(), piano = (m: number) => { let n = notes.get(m); if (!n) notes.set(m, (n = make(3.2, (t) => { let v = 0; for (let k = 1; k < 8; k++) v += (Math.sin(TAU * hz(m) * k * t * (1 + 0.0002 * k * k)) * Math.exp(-t * (0.9 + k * 0.75))) / k ** 1.7; return v * Math.min(1, t / 0.006) * Math.min(1, (3.2 - t) / 0.3); }))); return n; };
  const strings = (chord: number[], sec: number) => make(sec, (t) => { let v = 0; for (const m of chord) for (const d of [0.997, 1.003]) for (let k = 1; k < 4; k++) v += Math.sin(TAU * hz(m) * d * k * t + m + k) / k ** 2; return (v * Math.min(1, t / 0.9) * Math.min(1, (sec - t) / 0.9)) / chord.length; });
  const last = starts[scenes.length - 1]!, mood = scenes[0]!.items.find((x) => x.startsWith('music: ') && x !== STOP)?.slice(7) ?? '', beat = 60 / (mood === 'jaunty' ? 116 : 92), drop = starts[turn]!;
  const pluck = (m: number) => { const p = Math.round(SR / hz(m)), out = make(1.1, () => 0); for (let i = 0; i < p; i++) out[i] = noise(); for (let i = p; i < out.length; i++) out[i] = 0.4975 * (out[i - p]! + out[i - p + (i % p ? -1 : 0)]!); return out.map((v, i) => v * Math.exp((-i / SR) * 2)); };
  const hit = make(2.4, (t) => Math.sin(TAU * (36 * t + 4 * (1 - Math.exp(-t * 9)))) * Math.exp(-t * 2)), brass = make(1.8, (t) => { let v = 0; for (const m of [33, 40, 45]) for (let k = 1; k < 9; k++) v += Math.sin(TAU * hz(m) * k * t + m) / k; return Math.tanh(v * 0.5) * Math.min(1, t / 0.03) * Math.exp(-t * 1.8); });
  if (mood === 'jaunty') {
    // A ukulele that has never had a bad day.
    const ch = [[60, 64, 67, 72], [55, 59, 67, 71], [57, 60, 64, 69], [53, 60, 65, 69]], strums = new Map(ch.flat().map((m) => [m, pluck(m)])), clap = make(0.09, (t) => noise() * Math.exp(-t * 60));
    for (let k = 0; (k * beat) / 2 < last; k++) {
      const at = (k * beat) / 2, c = ch[(k >> 3) % 4]!; if ([0, 3, 4, 6, 7].includes(k % 8)) c.forEach((m, i) => add(strums.get(m)!, at + (k % 2 ? 3 - i : i) * 0.012, 0.1, (i - 1.5) * 0.15));
      if (k % 8 === 2 || k % 8 === 6) add(clap, at, 0.07); if (k % 8 === 0) add(piano(c[0]! - 24), at, 0.2);
    }
  } else if (mood === 'pulse') {
    // A soft electronic loop. It stays out of the way of a voice, so there are no hits on the cuts.
    const step = 60 / 112 / 4, ch = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], bell = (m: number) => make(0.4, (t) => (Math.sin(TAU * hz(m) * t + 1.6 * Math.exp(-t * 14) * Math.sin(TAU * hz(m) * 2 * t))) * Math.exp(-t * 9) * Math.min(1, t / 0.003));
    const kick = make(0.3, (t) => Math.sin(TAU * (46 * t + 5 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11)), hat = make(0.04, (t) => (noise() - noise()) * Math.exp(-t * 110)), bells = new Map(ch.flat().map((m) => [m, bell(m + 12)])), low = new Map(ch.map((c) => [c[0]!, make(step * 3, (t) => Math.tanh(1.6 * Math.sin(TAU * hz(c[0]! - 24) * t) + 0.5 * Math.sin(TAU * hz(c[0]! - 12) * t)) * Math.exp(-t * 5) * Math.min(1, t / 0.004))]));
    for (let k = 0; k * step < last - 0.1; k++) {
      const at = k * step, s = k % 16, c = ch[(k >> 4) % 4]!; if (s === 0) add(strings(c, Math.min(step * 16 + 0.5, T - at)), at, 0.07);
      if (s % 4 === 0) add(kick, at, 0.3); if (s % 4 === 2) add(hat, at, 0.05, 0.3); if ([0, 3, 6, 10, 12].includes(s)) add(low.get(c[0]!)!, at, 0.16); if ([0, 2, 5, 7, 8, 11, 13, 14].includes(s)) add(bells.get(c[(k * 3) % 4]!)!, at, 0.075, s % 2 ? 0.4 : -0.4);
    }
  } else if (mood === 'nature' || mood === 'calm') {
    const slow = mood === 'calm' ? [[48, 55, 60, 64], [45, 52, 57, 60], [41, 53, 57, 60], [43, 50, 59, 62]] : [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 61]];
    const bowl = (m: number) => make(4, (t) => (Math.sin(TAU * hz(m) * t) + 0.3 * Math.sin(TAU * hz(m) * 2.76 * t) * Math.exp(-t * 3)) * Math.exp(-t * 1.1) * Math.min(1, t / 0.01));
    for (let b = 0; b * 6 < last; b++) { const c = slow[b % 4]!, at = b * 6; add(strings(c, Math.min(7.4, T - at)), at, 0.2); [c[2]!, c[3]!, c[1]! + 12].forEach((m, i) => add(mood === 'calm' ? bowl(m + 12) : piano(m + 12), at + 1 + i * 1.5, mood === 'calm' ? 0.05 : 0.09, (i - 1) * 0.4)); }
    // Birds.
    if (mood === 'nature') for (let at = 0.4; at < last - 1; at += 4.5) for (let k = 0, u = at; k < 5; k++, u += 0.13) { const f0 = 3300 + 700 * noise(), bend = 5000 * noise(); add(make(0.09, (t) => Math.sin(TAU * (f0 + bend * t) * t) * Math.sin((Math.PI * t) / 0.09) ** 2), u, 0.025, 0.5); }
  } else {
  // Before the turn: a held low note that slowly grows, a clock, and one lonely piano note on each cut.
  if (drop > 0) {
    add(make(drop + 0.3, (t) => (Math.sin(TAU * hz(33) * t) + 0.5 * Math.sin(TAU * hz(40) * t + Math.sin(t))) * Math.min(1, t / 0.8) * (0.4 + (0.6 * t) / drop) * Math.min(1, (drop + 0.3 - t) / 0.3)), 0, 0.045);
    const tick = make(0.05, (t) => (noise() * 0.5 + Math.sin(TAU * 2300 * t)) * Math.exp(-t * 130)), tock = make(0.05, (t) => (noise() * 0.5 + Math.sin(TAU * 1700 * t)) * Math.exp(-t * 130));
    for (let q = 0, i = 0; q < drop - 0.35; q += 0.5, i++) add(i % 2 ? tock : tick, q, mood === 'crime' ? 0.2 : 0.09, i % 2 ? 0.2 : -0.2);
    // A phone speaker can't play the low note, so the crime story also gets a walking bass and dark strings it can.
    if (mood === 'crime') for (let b = 0; b * 4 < drop - 0.5; b++) { const c = [[57, 60, 64], [53, 57, 60], [50, 57, 62], [52, 56, 62]][b % 4]!, at = b * 4; add(strings(c, Math.min(4.6, drop + 0.2 - at)), at, 0.12); [0, 7, 12, 7].forEach((n, i) => { if (at + i < drop - 0.4) add(pluck(c[0]! - 12 + n), at + i, 0.3); }); }
    starts.slice(0, turn).forEach((a, i) => { add(piano([57, 60, 59, 64][i % 4]!), a + 0.05, 0.11); if (mood === 'trailer') { add(hit, a, 0.5); add(brass, a, 0.12); } else if (mood === 'crime' && !i) add(hit, a + 0.1, 0.5); });
  }
  // After it: warm chords, a rising pattern and a soft pulse, until the last card.
  const chords = [[53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 67]];
  const thump = make(0.35, (t) => Math.sin(TAU * (44 * t + 4 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 10));
  for (let b = 0; drop + b * beat * 4 < last - 0.2; b++) {
    const at = drop + b * beat * 4, c = chords[b % 4]!, long = Math.min(beat * 4 + 0.9, T - at); add(strings(c, long), at, 0.13); add(piano(c[0]! - 12), at, 0.24);
    [0, 2, 1, 3, 2, 3, 1, 2].forEach((n, i) => { const u = at + (i * beat) / 2; if (u < last - 0.1) add(piano(c[n]! + 12), u, 0.13, i % 2 ? 0.35 : -0.35); });
    for (let i = 0; i < 4; i++) if (at + i * beat < last - 0.1) add(thump, at + i * beat, i % 2 ? 0.16 : 0.3);
  }
  }
  // A joke needs the music to stop.
  scenes.forEach((s, i) => { if (!s.items.includes(STOP)) return; const a = Math.round(starts[i]! * SR), b = Math.min(N, Math.round(starts[i + 1]! * SR)); for (let k = a; k < b; k++) { const g = Math.max(0, 1 - (k - a) / (0.06 * SR)); L[k]! *= g; R[k]! *= g; } });
  // What the pictures would sound like. A shot names its sound in its first item, and loses it when the clip is swapped.
  const drip = make(0.22, (t) => Math.sin(TAU * (620 * t + 900 * t * t * 9)) * Math.exp(-t * 26) * Math.min(1, t / 0.002)), ring = make(1.5, (t) => (Math.sin(TAU * 440 * t) + Math.sin(TAU * 480 * t)) * Math.min(1, t / 0.02, (1.5 - t) / 0.02)), touch = make(0.05, (t) => noise() * Math.exp(-t * 150)), chime = make(1.4, (t) => (Math.sin(TAU * hz(84) * t) + 0.4 * Math.sin(TAU * hz(91) * t)) * Math.exp(-t * 4.5) * Math.min(1, t / 0.004));
  let water = 0; const pour = make(1.7, (t) => { water += 0.12 * (noise() - water); return water * (0.7 + 0.3 * Math.sin(TAU * (5 + t) * t)) * Math.min(1, t / 0.25, (1.7 - t) / 0.4); });
  let fat = 0, spit = 0; const sizzle = make(2.2, (t) => { const n = noise(); fat += 0.3 * (n - fat); spit = noise() > 0.9992 ? 1 : spit * 0.994; return (n - fat) * (0.35 + spit) * Math.min(1, t / 0.12, (2.2 - t) / 0.8); });
  const hum = make(0.7, (t) => Math.tanh(3 * Math.sin(TAU * 155 * t)) * (0.7 + 0.3 * Math.sin(TAU * 27 * t)) * Math.min(1, t / 0.02, (0.7 - t) / 0.03));
  const bell = make(1.6, (t) => (Math.sin(TAU * 2093 * t) + 0.5 * Math.sin(TAU * 2093 * 2.76 * t) * Math.exp(-t * 6)) * Math.exp(-t * 3.5) * Math.min(1, t / 0.002)), tape = make(0.75, (t) => noise() * (0.55 + 0.45 * Math.sin(TAU * (60 + 90 * t) * t)) * Math.min(1, t / 0.03, (0.75 - t) / 0.03) * (0.4 + t));
  scenes.forEach((s, i) => {
    const a = starts[i]!, sound = s.items.find((x) => x.startsWith('sound: '));
    if (sound === 'sound: drip') for (const at of [0.15, 1.05, 1.95]) if (at < s.seconds) add(drip, a + at, 0.3);
    if (sound === 'sound: ringing') add(ring, a + 0.05, 0.15);
    if (sound === 'sound: booked') { add(touch, a + 0.5, 0.2); add(touch, a + 0.95, 0.2); add(chime, a + 1.35, 0.13); }
    if (sound === 'sound: pouring') add(pour, a + 0.1, 0.35);
    if (sound === 'sound: sizzle') add(sizzle, a + 0.1, 0.16);
    if (sound === 'sound: bell') { add(bell, a + 0.35, 0.09, 0.3); add(bell, a + 0.52, 0.06, 0.3); }
    if (sound === 'sound: typing') [0.2, 0.33, 0.42, 0.6, 0.71, 0.95, 1.35, 1.44, 1.58, 1.8].forEach((at, k) => add(touch, a + at, 0.09 + 0.03 * (k % 3), k % 2 ? 0.15 : -0.1));
    if (sound === 'sound: buzz') for (const at of [0.3, 1.5]) add(hum, a + at, 0.22);
    if (sound === 'sound: tape') add(tape, a + 0.5, 0.2);
  });
  const home = [48, 55, 60, 64, 67, 72]; add(strings(home, T - last), last, 0.2); home.forEach((m, i) => add(piano(m), last + i * 0.05, 0.2, (i % 3 - 1) * 0.3));
  let top = 1e-6; const fade = Math.min(1.2, T / 4) * SR; for (let i = 0; i < N; i++) { const g = Math.min(1, (N - i) / fade); L[i]! *= g; R[i]! *= g; top = Math.max(top, Math.abs(L[i]!), Math.abs(R[i]!)); }
  const k = 0.84 / top; return { rate: SR, left: L.map((v) => v * k), right: R.map((v) => v * k) };
}

/** Small sounds on the word that matters: a thump under a number, a tick for each step, a swipe through the wrong side. They go in after the voice, so they are heard, and stay well under it. */
export function addMoments(left: Float32Array, right: Float32Array, rate: number, scenes: Pick<Scene, 'seconds' | 'items' | 'headline'>[]) {
  const TAU = Math.PI * 2; let seed = 5; const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const make = (sec: number, f: (t: number) => number) => Float32Array.from({ length: Math.round(sec * rate) }, (_, i) => f(i / rate) * Math.min(1, (sec - i / rate) / 0.01));
  const thump = make(0.45, (t) => Math.sin(TAU * (58 * t + 4 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9)), pop = make(0.12, (t) => Math.sin(TAU * (420 * t + 1900 * t * t)) * Math.exp(-t * 34) * Math.min(1, t / 0.002));
  const tick = make(0.06, (t) => (0.5 * noise() + Math.sin(TAU * 1500 * t)) * Math.exp(-t * 90)), chime = make(0.8, (t) => (Math.sin(TAU * 1047 * t) + 0.5 * Math.sin(TAU * 1568 * t) * Math.min(1, t / 0.07)) * Math.exp(-t * 6) * Math.min(1, t / 0.004));
  let air = 0; const swipe = make(0.24, (t) => { air += (0.12 + 0.5 * (t / 0.24)) * (noise() - air); return air * Math.sin((Math.PI * t) / 0.24) ** 2; });
  const add = (s: Float32Array, at: number, g: number) => { const o = Math.round(at * rate); for (let i = Math.max(0, -o); i < s.length && o + i < left.length; i++) { left[o + i] = Math.max(-0.95, Math.min(0.95, left[o + i]! + s[i]! * g)); right[o + i] = Math.max(-0.95, Math.min(0.95, right[o + i]! + s[i]! * g)); } };
  let from = 0; for (const s of scenes) {
    const m = momentOf(s), at = from + (m?.at ?? 0); from += s.seconds; if (!m) continue;
    if (m.role === 'number') { add(thump, at, 0.3); add(pop, at, 0.12); } else if (m.role === 'steps') { if (/^beat: steps \d/.test(s.items.find((i) => i.startsWith('beat: ')) ?? '')) add(tick, at, 0.14); else add(pop, at, 0.08); }
    else if (m.role === 'contrast') add(swipe, at + 0.1, 0.5); else if (m.role === 'question') add(pop, at, 0.12); else if (m.role === 'ask') add(chime, at, 0.07); else add(thump, at, m.role === 'problem' ? 0.26 : 0.2);
  }
}
