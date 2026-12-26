import { expect, test } from 'vitest';
import { complete, library } from '../src/core/typing.ts';

test('what someone typed before comes first, and only real matches show', () => {
  expect(complete('fri', ['Friday is our day'], ['Friday night. No plans yet?', 'Dinner, sorted.'])).toEqual(['Friday is our day', 'Friday night. No plans yet?']);
  expect(complete('plans', [], ['Friday night. No plans yet?'])).toEqual(['Friday night. No plans yet?']);
  expect(complete('f', ['Friday'], [])).toEqual([]);
  expect(complete('zzz', [], ['Friday'])).toEqual([]);
});
test('the library has clean lines from every sector', () => {
  const lib = library();
  expect(lib.line.length).toBeGreaterThan(500);
  expect(complete('roof', [], lib.sector)[0]).toMatch(/roof/i);
  expect(Object.values(lib).flat().join()).not.toMatch(/[*{}]/);
});
