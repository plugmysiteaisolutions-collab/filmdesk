import { expect, test } from 'vitest';
import { safeRecord } from '../src/core/restore.ts';

test('a backup cannot smuggle markup in through colors or fonts', () => {
  expect(safeRecord({ brand: { colors: { ink: '#000000', paper: '#ffffff' }, font: 'outfit', name: 'A <b> Co' } })).toBe(true);
  expect(safeRecord({ brand: { colors: { ink: '"><a href=//x>' } } })).toBe(false);
  expect(safeRecord({ list: [{ font: 'x" onload="y' }] })).toBe(false);
});
