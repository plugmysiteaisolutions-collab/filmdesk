import { expect, test } from 'vitest';
import { SHOTS, shotPrompt } from '../src/core/shots.ts';

test('every shot makes a clean description, and nothing without a subject', () => {
  for (const s of SHOTS) {
    const p = shotPrompt({ shot: s.id, subject: 'sourdough bread.', place: '', camera: 'push', light: 'day' });
    expect(p).toContain('sourdough bread');
    expect(p).not.toMatch(/ {2}| [,.]|\.\.|undefined/);
    expect(p.length).toBeLessThan(800);
  }
  expect(shotPrompt({ shot: 'work', subject: ' ', place: 'in a shop', camera: 'push', light: 'day' })).toBe('');
});
