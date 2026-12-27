import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const web = join(import.meta.dirname, '../web/public'), clips = (d: string) => readdirSync(join(web, d)).filter((f) => f.endsWith('.mp4') && !f.startsWith('._'));
/** Pages play these. A missing one shows an empty box, so run `npm run light` after adding or changing a clip. */
describe('light copies of the clips', () => {
  it.each([['real', 'real/light'], ['films/niche', 'films/light/niche'], ['films/design', 'films/light/design']])('%s has a small clip and a still for each one', (from, to) => {
    for (const f of clips(from)) { const clip = join(web, to, f), still = clip.replace(/mp4$/, 'webp'); expect(existsSync(clip), clip).toBe(true); expect(existsSync(still), still).toBe(true); expect(statSync(clip).size, clip).toBeLessThan(700_000); expect(statSync(still).size, still).toBeLessThan(60_000); }
  });
  it('has a small picture for each finished film', () => { for (const f of clips('films')) expect(existsSync(join(web, 'films/light', f.replace(/mp4$/, 'webp'))), f).toBe(true); });
});
