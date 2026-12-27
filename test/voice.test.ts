import { dictionary } from 'cmu-pronouncing-dictionary';
import { expect, test } from 'vitest';
import { phonemes, spell } from '../src/core/say.ts';
import { AI_VOICE, captionFor, addVoice, PEAK, fitRecording, fitScenes, lineFor, PAUSE, phrases, talkOf, VoicePick } from '../src/core/voice.ts';

test('figures, names and ordinary words become sounds', () => {
  expect(spell('Only $1,299.50 at 7:05, 40% off')).toContain('one thousand two hundred ninety nine dollars and fifty cents');
  expect(spell('40%')).toBe('forty percent');
  expect(phonemes('Hello, world.', dictionary)).toBe('həlˈoʊ, wˈɜːld.');
  expect(phonemes('PlugMySite', dictionary).split(' ')).toHaveLength(3);
  expect(phonemes('Zyrqo', dictionary)).not.toBe('');
});
test('scenes get long enough for their line and the music drops under it', () => {
  const spoken = [{ samples: new Float32Array(24_000 * 4).fill(0.2), rate: 24_000 }, null];
  expect(fitScenes([{ seconds: 3 }, { seconds: 3 }], spoken).map((s) => s.seconds)).toEqual([5, 3]);
  const left = new Float32Array(8000).fill(0.5), right = left.slice();
  addVoice(left, right, 1000, talkOf([{ seconds: 5 }, { seconds: 3 }], spoken));
  expect(left[2000]).toBeCloseTo(0.5 * 0.32 + 0.27, 2); expect(left[7000]).toBe(0.5);
  expect(lineFor({ voice: '', headline: '*Big* news', sub: '', visual: 'words' })).toBe('Big news.');
});
test('a pause stays quiet, even on a scene with words', () => { expect(lineFor({ voice: PAUSE, headline: 'Look at this', sub: '', visual: 'footage' })).toBe(''); });
test('a recording is split where the speaker stops, and the last scene waits for it', () => {
  const rate = 1000, samples = new Float32Array(9000); for (const [a, b] of [[1000, 2500], [5000, 8000]] as const) for (let i = a; i < b; i++) samples[i] = i % 2 ? 0.02 : -0.02;
  const said = phrases({ samples, rate }); expect(said).toHaveLength(2); expect(said[0]!.at).toBeCloseTo(0.85, 1); expect(said[1]!.at).toBeCloseTo(4.85, 1);
  // A quiet recording is lifted, and an empty one says nothing.
  expect(Math.max(...said[0]!.spoken.samples)).toBeGreaterThan(0.1); expect(phrases({ samples: new Float32Array(4000), rate })).toEqual([]);
  expect(fitRecording([{ seconds: 3 }, { seconds: 4 }], { samples, rate }).map((s) => s.seconds)).toEqual([3, 6]); expect(fitRecording([{ seconds: 9 }], { samples, rate })).toEqual([{ seconds: 9 }]);
});
test('a voice is one we offer, a recording, or none', () => { for (const v of ['', 'af_heart', 'own:abc-1']) expect(VoicePick.safeParse(v).success).toBe(true); for (const v of ['../x', 'own:../x', 'nobody']) expect(VoicePick.safeParse(v).success).toBe(false); });

test('turns everything down together when the voice makes it too loud', () => {
  const left = new Float32Array(2000).fill(0.5), right = new Float32Array(2000).fill(0.5); addVoice(left, right, 1000, [{ at: 0.5, spoken: { rate: 1000, samples: new Float32Array(500).fill(0.9) } }]);
  expect(Math.max(...left)).toBeCloseTo(PEAK, 5); expect(left[1900]).toBeLessThan(0.5);
});

test('the AI voice notice is added once, only for a made voice, and fits Instagram', () => {
  expect(captionFor('Book today', '')).toBe('Book today'); expect(captionFor('Book today', 'own:abc')).toBe('Book today');
  const c = captionFor('Book today', 'af_heart'); expect(c).toBe(`Book today\n\n${AI_VOICE}`); expect(captionFor(c, 'af_heart')).toBe(c); expect(captionFor('', 'af_heart')).toBe(AI_VOICE);
  const long = captionFor('a'.repeat(2200), 'af_heart'); expect(long.length).toBeLessThanOrEqual(2200); expect(long.endsWith(AI_VOICE)).toBe(true);
});
