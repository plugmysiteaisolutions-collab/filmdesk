import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { everySize, format, FORMATS, seat, sizeOf, SIZES, shape } from '../src/core/formats.ts';
import { Store } from '../src/server/db.ts';
import { type Render, Studio } from '../src/server/service.ts';

describe('every size', () => {
  it('covers every place a film can go', () => { const have = new Set(SIZES.map((s) => shape(format(s.id)))); expect(have.size).toBe(4); for (const f of FORMATS) { expect(have.has(shape(f)), f.id).toBe(true); expect(shape(format(sizeOf(f.id).id))).toBe(shape(f)); } });
  it('keeps the format that was picked', () => { expect(everySize('tiktok')).toEqual(['tiktok', 'feed', 'square', 'x']); expect(everySize('youtube')).toEqual(['reel', 'feed', 'square', 'youtube']); expect(everySize('')).toEqual(['reel', 'feed', 'square', 'x']); });
  it('shows a tall clip whole in a wide frame, and fills the frame otherwise', () => {
    const wide = seat(1920, 1080, 1080, 1920)!; expect(wide.width).toBeCloseTo(607.5); expect(wide.x).toBeGreaterThan(1920 * 0.5); expect(wide.x + wide.width).toBeLessThanOrEqual(1920 * 0.96);
    const square = seat(1080, 1080, 1080, 1920)!; expect(square.x + square.width / 2).toBeCloseTo(540);
    for (const [W, H, w, h] of [[1080, 1920, 1080, 1920], [1080, 1920, 1920, 1080], [1080, 1350, 1080, 1920], [1920, 1080, 1920, 1080], [1920, 1080, 1600, 1200], [1920, 1080, 0, 0]] as const) expect(seat(W, H, w, h)).toBeNull();
  });
});

describe('in the studio', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sizes-')), store = new Store(dir), studio = new Studio(store, 'http://localhost'), ws = store.createWorkspace('A'), started: string[] = []; afterAll(() => { store.db.close(); rmSync(dir, { recursive: true }); });
  studio.renderer = { has3d: false, start: (_w: string, id: string) => { started.push(id); }, stop() {} } as never;
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array(20).fill(0)]), a = studio.addAsset(ws, 'a.png', png).id;
  const film = studio.makeSiteAd(ws, { name: 'Braid', website: 'https://braid.example', shots: [{ picture: a, text: 'Hi' }], confirmed: true });
  it('queues the same film four times, in order', () => {
    const made = studio.renderEvery(ws, { filmId: film.id, look: 'motion', quality: 'final', voice: '' }); expect(made.map((r) => r.format)).toEqual(['reel', 'feed', 'square', 'x']); expect(started).toEqual(made.map((r) => r.id));
    const kept = made.map((r) => store.get<Render>(ws, 'render', r.id)!); expect(new Set(kept.map((r) => JSON.stringify(r.film))).size).toBe(1); expect(kept.every((r) => r.quality === 'final')).toBe(true);
  });
  it('needs a film', () => expect(() => studio.renderEvery(ws, { filmId: 'nope' })).toThrow());
});
