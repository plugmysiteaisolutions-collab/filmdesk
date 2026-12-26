import { dictionary } from 'cmu-pronouncing-dictionary';
import { expect, test } from 'vitest';
import { phonemes, spell } from '../src/core/say.ts';
import { addVoice, fitScenes, lineFor } from '../src/core/voice.ts';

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
  addVoice(left, right, 1000, [{ seconds: 5 }, { seconds: 3 }], spoken);
  expect(left[2000]).toBeCloseTo(0.5 * 0.32 + 0.27, 2); expect(left[7000]).toBe(0.5);
  expect(lineFor({ voice: '', headline: '*Big* news', sub: '', visual: 'words' })).toBe('Big news.');
});
