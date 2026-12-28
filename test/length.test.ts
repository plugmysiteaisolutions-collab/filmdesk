import { describe, expect, it } from 'vitest';
import { cutsOf, fitTo, isExtra, LENGTHS, type Row, SHORTEST, turnAt } from '../src/core/length.ts';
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
