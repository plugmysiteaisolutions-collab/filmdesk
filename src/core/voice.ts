import type { Scene } from './schema.ts';

export const VOICES = [{ id: 'af_heart', name: 'Heart, woman' }, { id: 'af_bella', name: 'Bella, woman' }, { id: 'am_michael', name: 'Michael, man' }, { id: 'am_fenrir', name: 'Fenrir, man' }] as const;
export const VOICE_IDS = VOICES.map((v) => v.id);
export type Spoken = { samples: Float32Array; rate: number };

/** What the voice says in a scene: the voice line, or else the words on screen. */
export const lineFor = (s: Pick<Scene, 'voice' | 'headline' | 'sub' | 'visual'>, ownSound = false) =>
  s.voice.trim() || (ownSound && s.visual === 'footage' ? '' : [s.headline, s.sub].map((x) => x.replaceAll('*', '').trim()).filter(Boolean).map((x) => (/[.!?]$/.test(x) ? x : `${x}.`)).join(' '));

/** Gives each scene long enough for its line to be said. It never shortens a scene. */
export const fitScenes = <S extends { seconds: number }>(scenes: S[], spoken: (Spoken | null)[]): S[] =>
  scenes.map((s, i) => { const x = spoken[i]; return x ? { ...s, seconds: Math.max(s.seconds, Math.min(20, Math.ceil((x.samples.length / x.rate + 0.55) * 2) / 2)) } : s; });

/** Adds each scene's line to the soundtrack where the scene starts, and lowers what is underneath while it talks. */
export function addVoice(left: Float32Array, right: Float32Array, rate: number, scenes: { seconds: number }[], spoken: (Spoken | null)[]) {
  let at = 0;
  scenes.forEach((s, i) => {
    const x = spoken[i], start = Math.round((at + 0.25) * rate); at += s.seconds; if (!x) return;
    const n = Math.min(Math.round((x.samples.length * rate) / x.rate), left.length - start), ramp = Math.round(0.15 * rate);
    for (let k = -ramp; k < n + ramp; k++) {
      const j = start + k; if (j < 0 || j >= left.length) continue;
      const duck = 1 - 0.68 * Math.max(0, Math.min(1, (ramp + k) / ramp, (n + ramp - k) / ramp));
      const p = (k * x.rate) / rate, a = Math.floor(p), v = k >= 0 && k < n ? ((x.samples[a] ?? 0) + ((x.samples[a + 1] ?? 0) - (x.samples[a] ?? 0)) * (p - a)) * 1.35 : 0;
      left[j] = Math.max(-1, Math.min(1, left[j]! * duck + v)); right[j] = Math.max(-1, Math.min(1, right[j]! * duck + v));
    }
  });
}
