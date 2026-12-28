import { describe, expect, it } from 'vitest';
import { CARD, cutsOf, fitTo, halve, isExtra, LENGTHS, LONGEST, MOST, type Row, SHORTEST, TINY, trim, turnAt } from '../src/core/length.ts';
import { CLIP, speedFor } from '../src/core/pace.ts';
import { ADS, endLine, linesFor, lineSaid, realAd } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';

const brand = Brand.parse({ name: 'Oakline Repairs' }), not = () => false;
const rowsOf = (a: (typeof ADS)[number]): Row[] => { const lines = linesFor(a.scripts[0]!, brand); return cutsOf(a).map((c, pos) => ({ ...c, line: lines[pos]!, say: lineSaid(lines[pos]!), pos })); };
const total = (r: Row[]) => r.reduce((n, x) => n + x.seconds, 0);

describe('the length of an ad', () => {
  it('reaches every length with every ad, and no clip runs past its end', () => {
    for (const a of ADS) for (const to of LENGTHS) { const { rows } = fitTo(a, rowsOf(a), [], to - 3.5, not); expect(total(rows), `${a.id} ${to}`).toBe(to - 3.5); for (const r of rows) { expect(r.seconds).toBeLessThanOrEqual(4); expect(r.seconds).toBeGreaterThanOrEqual(SHORTEST); } expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length); }
  });
  it('keeps the first shot, the turn and the last one when it gets shorter', () => {
    for (const a of ADS) { const was = rowsOf(a), { rows } = fitTo(a, was, [], 6.5, not); expect(rows[0]!.key).toBe(was[0]!.key); expect(rows.at(-1)!.key).toBe(was.at(-1)!.key); if (rows.length > 2) expect(rows[turnAt(a, rows)]!.shot.id).toBe(a.turn); }
  });
  it('brings back what was left out, with the words someone wrote', () => {
    const a = ADS.find((x) => x.id === 'home')!, was = rowsOf(a).map((r, i) => ({ ...r, line: { text: `Mine ${i}`, small: '' } })), short = fitTo(a, was, [], 6.5, not); expect(short.rows.length).toBeLessThan(was.length);
    expect(fitTo(a, short.rows, short.spare, 41.5, not).rows.filter((r) => !isExtra(r.key)).map((r) => r.line.text)).toEqual(was.map((r) => r.line.text));
  });
  it('builds a film from any order, with a clip used twice', () => {
    const a = ADS.find((x) => x.id === 'home')!, all = fitTo(a, rowsOf(a), [], 56.5, not).rows, cuts = [...all.slice(1), all[0]!, { ...all[1]!, key: 'x999-copy' }], clips = Object.fromEntries(cuts.map((c) => [c.shot.id, `id-${c.shot.id}`]));
    const film = realAd({ ad: a.id, script: a.scripts[0]!.id, lines: cuts.map((c) => c.line), end: endLine(a.scripts[0]!, brand), style: 'cinema', clips, cuts, product: { asset: 'screen', text: 'Look' } }, brand);
    expect(film.scenes).toHaveLength(cuts.length + 2); expect(new Set(film.scenes.map((s) => s.id)).size).toBe(film.scenes.length); expect(film.scenes.filter((s) => s.visual === 'footage').every((s) => s.assets[0]?.startsWith('id-'))).toBe(true);
  });
});

describe('changes made by hand', () => {
  const a = ADS.find((x) => x.id === 'home')!, first = rowsOf(a)[0]!, base: Row = { ...first, seconds: 3 };
  it('makes a shot longer than its clip by slowing it down, and stops at half speed', () => {
    expect(trim(base, 'end', 100, CLIP).seconds).toBe(8); expect(trim(base, 'end', 100, 0).seconds).toBe(LONGEST); expect(trim(base, 'end', -100, CLIP).seconds).toBe(TINY);
    expect(speedFor(4, 0, CLIP)).toBeUndefined(); expect(speedFor(8, 0, CLIP)).toBe(0.5); expect(speedFor(8, 0, 0)).toBeUndefined();
  });
  it('starts later in the clip when it is shortened from the left', () => {
    expect(trim(base, 'start', 1, CLIP)).toMatchObject({ seconds: 2, from: 1 }); expect(trim({ ...base, from: 1, seconds: 2 }, 'start', -5, CLIP)).toMatchObject({ seconds: 3, from: 0 }); expect(trim(base, 'start', 1, 0)).not.toHaveProperty('from');
  });
  it('cuts a shot in two that play on as one', () => {
    const two = halve({ ...base, seconds: 4 }, 1.5, CLIP, 'x1-b')!; expect(two.map((r) => [r.seconds, r.from ?? 0])).toEqual([[1.5, 0], [2.5, 1.5]]); expect(two[1].line.text).toBe(''); expect(halve(base, 0.4, CLIP, 'x')).toBeNull();
  });
  it('makes a film of three minutes with cards, own videos and slowed clips', () => {
    const rows = [{ ...base, seconds: 8 }, { ...base, key: 'x1-card', shot: CARD, seconds: 3, line: { text: 'Just *words*', small: '' } }, { ...base, key: 'x2-own', shot: { id: 'own', file: '', name: 'Your own', seconds: 3 }, seconds: 60, from: 5 }, ...Array.from({ length: MOST - 3 }, (_, i) => ({ ...base, key: `x9${i}-c`, seconds: 3 }))];
    const film = realAd({ ad: a.id, script: a.scripts[0]!.id, lines: rows.map((r) => r.line), end: endLine(a.scripts[0]!, brand), style: 'cinema', clips: { 'x2-own': 'mine' }, own: ['x2-own'], runs: { 'x2-own': 40 }, cuts: rows, product: { asset: 'p', text: 'Look' } }, brand);
    expect(film.scenes[0]).toMatchObject({ seconds: 8, speed: 0.5 }); expect(film.scenes[1]).toMatchObject({ visual: 'words', headline: 'Just *words*' }); expect(film.scenes[2]).toMatchObject({ assets: ['mine'], from: 5, speed: 0.583 }); expect(film.brief.seconds).toBe(180);
  });
});
