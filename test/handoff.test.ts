import { describe, expect, it } from 'vitest';
import { Make, makeFilm, THEMES } from '../src/core/shop.ts';

describe('research desk handoff', () => {
  it('sends a film the maker accepts, opening on the chosen line', () => {
    const m = Make.parse({ story: 'food', length: 'short', colors: THEMES[0]!.colors, name: 'Corner Cup', what: 'coffee shop', action: '', edits: { open0: { headline: 'Still sleepy at three?', sub: '' } } });
    expect(makeFilm(m).scenes[0]!.headline).toContain('Still sleepy');
  });
});
