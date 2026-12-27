import { z } from 'zod';
import type { Scene } from './schema.ts';

export const VOICES = [{ id: 'af_heart', name: 'Heart, woman' }, { id: 'af_bella', name: 'Bella, woman' }, { id: 'am_michael', name: 'Michael, man' }, { id: 'am_fenrir', name: 'Fenrir, man' }, { id: 'bm_george', name: 'George, British man' }, { id: 'bf_emma', name: 'Emma, British woman' }, { id: 'am_onyx', name: 'Onyx, deep voice' }, { id: 'af_nicole', name: 'Nicole, soft voice' }] as const;
export const VOICE_IDS = VOICES.map((v) => v.id);
export type Spoken = { samples: Float32Array; rate: number };

/** A recording of the customer's own voice, stored like any other file, is named by this and its id. */
export const OWN = 'own:';
/** Wording close to what California's SB 1050 gives as an example. It goes in the file and the caption, never on the picture: the owner does not want text there. */
export const AI_VOICE = 'AI voice. No human performer is depicted in the narration.';
/** A voice from the list, not somebody's own recording. */
export const isMade = (voice: string | undefined) => !!voice && !voice.startsWith(OWN);
/** Whether a made voice speaks in this film, also when it was made earlier and is stored as a sound file. */
export const madeIn = (film: { scenes: { items: string[] }[] }, voice: string | undefined) => isMade(voice) || (!!voice && film.scenes.some((s) => s.items.includes(`made voice: ${voice.slice(OWN.length)}`)));
/** The caption with the notice at the end, once, and short enough for Instagram. */
export const captionFor = (caption: string, voice: string | undefined, film: Parameters<typeof madeIn>[0] = { scenes: [] }) => (!madeIn(film, voice) || caption.includes(AI_VOICE) ? caption : [caption.trimEnd().slice(0, 2200 - AI_VOICE.length - 2), AI_VOICE].filter(Boolean).join('\n\n'));
export const VoicePick = z.string().refine((v) => v === '' || (VOICE_IDS as string[]).includes(v) || /^own:[\w-]{1,80}$/.test(v), 'Choose one of the voices.');
/** Written as a voice line, it keeps the voice quiet for that scene. */
export const PAUSE = '[pause]';
const plain = (t: string) => t.replaceAll('*', '').trim();

/** What the voice says in a scene: the voice line, or else the words on screen. */
export const lineFor = (s: Pick<Scene, 'voice' | 'headline' | 'sub' | 'visual'>, ownSound = false) =>
  s.voice.trim() === PAUSE ? '' : s.voice.trim() || (ownSound && s.visual === 'footage' ? '' : [s.headline, s.sub].map(plain).filter(Boolean).map((x) => (/[.!?]$/.test(x) ? x : `${x}.`)).join(' '));

/** A phone rings before anyone speaks, or nobody hears it. */
const lead = (s: { items?: string[] }) => (s.items?.includes('sound: ringing') ? 1.15 : 0.25);
/** Gives each scene long enough for its line to be said. It never shortens a scene. */
export const fitScenes = <S extends { seconds: number; items?: string[] }>(scenes: S[], spoken: (Spoken | null)[]): S[] =>
  scenes.map((s, i) => { const x = spoken[i]; return x ? { ...s, seconds: Math.max(s.seconds, Math.min(20, Math.ceil((x.samples.length / x.rate + 0.3 + lead(s)) * 2) / 2)) } : s; });
/** A recording runs over the whole film, so only the last scene waits for it to end. */
export const fitRecording = <S extends { seconds: number }>(scenes: S[], x: Spoken): S[] => {
  const over = x.samples.length / x.rate - scenes.reduce((n, s) => n + s.seconds, 0);
  return over > 0.2 ? scenes.map((s, i) => (i === scenes.length - 1 ? { ...s, seconds: Math.min(20, Math.ceil((s.seconds + over) * 2) / 2) } : s)) : scenes;
};

/** Something said, and the second it starts. */
export type Talk = { at: number; spoken: Spoken };
export function talkOf(scenes: { seconds: number; items?: string[] }[], spoken: (Spoken | null)[]): Talk[] {
  let at = 0; return scenes.flatMap((s, i) => { const from = at + lead(s), x = spoken[i]; at += s.seconds; return x ? [{ at: from, spoken: x }] : []; });
}
/** Splits a recording where the speaker pauses, so the music can come back up in between. It also evens out how loud it is. */
export function phrases({ samples, rate }: Spoken): Talk[] {
  const w = Math.round(rate * 0.05), n = Math.floor(samples.length / w), loud = Array.from({ length: n }, (_, i) => { let e = 0; for (let k = i * w; k < (i + 1) * w; k++) e += samples[k]! ** 2; return Math.sqrt(e / w); });
  const top = [...loud].sort((a, b) => b - a)[Math.floor(n * 0.05)] ?? 0; if (top < 0.002) return [];
  const gate = top * 0.12, gain = Math.min(8, 0.2 / top), out: Talk[] = []; let from = -1, last = -1;
  const keep = () => { const a = Math.max(0, (from - 3) * w), b = Math.min(samples.length, (last + 5) * w); out.push({ at: a / rate, spoken: { rate, samples: samples.slice(a, b).map((x) => Math.max(-1, Math.min(1, x * gain))) } }); };
  for (let i = 0; i < n; i++) { if (loud[i]! < gate) continue; if (from >= 0 && i - last > 12) { keep(); from = i; } if (from < 0) from = i; last = i; }
  if (from >= 0) keep(); return out;
}

/** The loudest the soundtrack gets with a voice in it, about 2 dB below full. */
export const PEAK = 0.8;
/** Adds what is said to the soundtrack, and lowers what is underneath while it talks. */
export function addVoice(left: Float32Array, right: Float32Array, rate: number, talk: Talk[]) {
  for (const { at, spoken: x } of talk) {
    const start = Math.round(at * rate);
    const n = Math.min(Math.round((x.samples.length * rate) / x.rate), left.length - start), ramp = Math.round(0.15 * rate);
    for (let k = -ramp; k < n + ramp; k++) {
      const j = start + k; if (j < 0 || j >= left.length) continue;
      const duck = 1 - 0.68 * Math.max(0, Math.min(1, (ramp + k) / ramp, (n + ramp - k) / ramp));
      const p = (k * x.rate) / rate, a = Math.floor(p), v = k >= 0 && k < n ? ((x.samples[a] ?? 0) + ((x.samples[a + 1] ?? 0) - (x.samples[a] ?? 0)) * (p - a)) * 1.35 : 0;
      left[j] = left[j]! * duck + v; right[j] = right[j]! * duck + v;
    }
  }
  if (talk.length) settle(left, right);
}
/** Everything is turned down together when it gets too loud, so phones and apps have room and nothing is cut off. */
function settle(left: Float32Array, right: Float32Array) {
  let top = 0; for (const side of [left, right]) for (const v of side) top = Math.max(top, Math.abs(v));
  if (top > PEAK) for (const side of [left, right]) for (let i = 0; i < side.length; i++) side[i] = side[i]! * (PEAK / top);
}

/** Adds the clips' own sound, evened out, and drops the music low while each one plays. A clip without any sound leaves the music alone. */
export function addClips(left: Float32Array, right: Float32Array, rate: number, clips: Talk[]) {
  for (const { at, spoken: { samples, rate: own } } of clips) {
    const w = Math.max(1, Math.round(own * 0.05)), loud: number[] = []; let peak = 0;
    for (let i = 0; i + w <= samples.length; i += w) { let e = 0; for (let k = i; k < i + w; k++) { e += samples[k]! ** 2; peak = Math.max(peak, Math.abs(samples[k]!)); } loud.push(Math.sqrt(e / w)); }
    const top = loud.sort((a, b) => b - a)[Math.floor(loud.length * 0.05)] ?? 0; if (peak < 0.004) continue;
    // Never more than four times louder, or the hiss of a quiet room becomes the soundtrack.
    const gain = Math.min(4, 0.18 / Math.max(top, 0.001), PEAK / peak), start = Math.round(at * rate), n = Math.min(Math.round((samples.length * rate) / own), left.length - start), ramp = Math.round(0.15 * rate), edge = Math.round(0.02 * rate);
    for (let k = -ramp; k < n + ramp; k++) {
      const j = start + k; if (j < 0 || j >= left.length) continue;
      const duck = 1 - 0.85 * Math.max(0, Math.min(1, (ramp + k) / ramp, (n + ramp - k) / ramp)), p = (k * own) / rate, a = Math.floor(p);
      const v = k >= 0 && k < n ? ((samples[a] ?? 0) + ((samples[a + 1] ?? 0) - (samples[a] ?? 0)) * (p - a)) * gain * Math.min(1, k / edge, (n - k) / edge) : 0;
      left[j] = left[j]! * duck + v; right[j] = right[j]! * duck + v;
    }
  }
  if (clips.length) settle(left, right);
}
