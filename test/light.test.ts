import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fromStill, ROW } from '../web/src/moments.ts';

const web = join(import.meta.dirname, '../web/public'), clips = (d: string) => readdirSync(join(web, d)).filter((f) => f.endsWith('.mp4') && !f.startsWith('._'));
/** Pages play these. A missing one shows an empty box, so run `npm run light` after adding or changing a clip. */
describe('light copies of the clips', () => {
  it.each([['real', 'real/light'], ['films/niche', 'films/light/niche'], ['films/way', 'films/light/way'], ['films/design', 'films/light/design']])('%s has a small clip and a still for each one', (from, to) => {
    for (const f of clips(from)) { const clip = join(web, to, f), still = clip.replace(/mp4$/, 'webp'); expect(existsSync(clip), clip).toBe(true); expect(existsSync(still), still).toBe(true); expect(statSync(clip).size, clip).toBeLessThan(700_000); expect(statSync(still).size, still).toBeLessThan(60_000); }
  });
  it('has a small picture for each finished film', () => { for (const f of clips('films')) expect(existsSync(join(web, 'films/light', f.replace(/mp4$/, 'webp'))), f).toBe(true); });
  it('has a short clip and a still for each film that glides across the front page', () => {
    expect(new Set(ROW).size).toBe(ROW.length);
    for (const id of ROW) { const [kind, ...name] = id.split('-'), still = join(web, 'films/light', kind === 'design' ? 'design' : kind === 'way' ? 'way' : 'niche', `${name.join('-')}.webp`), clip = join(web, 'films/light/row', `${id}.mp4`); expect(existsSync(still), still).toBe(true); expect(existsSync(clip), clip).toBe(true); expect(statSync(clip).size, clip).toBeLessThan(400_000); }
  });
  it('starts a film at the moment of its still, and leaves other clips alone', () => { expect(fromStill('/films/light/niche/homes.mp4')).toBe('/films/light/niche/homes.mp4#t=11.1'); expect(fromStill('/films/light/design/salon.mp4')).toMatch(/#t=4\.9$/); expect(fromStill('/real/light/solo.mp4')).toBe('/real/light/solo.mp4'); });
});
