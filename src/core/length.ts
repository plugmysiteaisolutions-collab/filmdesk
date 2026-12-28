import { type Ad, ADS, type Line, lineSaid, type Shot } from './realads.ts';

/** One shot as it is used in an ad. The same clip can be used more than once, so each use has its own key. */
export type Cut = { key: string; shot: Shot; seconds: number };
export type Row = Cut & { line: Line; say: string; /** Where it stood in the finished edit, so a shot that was left out can go back. */ pos: number };
/** The lengths people ask for, the last card included. */
export const LENGTHS = [10, 15, 30, 45, 60];
export const SHORTEST = 1.5, MOST = 24;
/** Our clips are four seconds long and would start again after that. Someone's own picture or video can stay longer. */
export const longest = (own: boolean) => (own ? 15 : 4);
export const cutsOf = (ad: Ad): Cut[] => ad.shots.map((shot) => ({ key: shot.id, shot, seconds: shot.seconds }));
/** The shot where the trouble ends. Without it, the middle of the film. */
export const turnAt = (ad: Ad, cuts: Pick<Cut, 'shot'>[]) => { const i = cuts.findIndex((c) => c.shot.id === ad.turn); return i < 0 ? Math.floor((cuts.length - 1) / 2) : i; };

/** Every clip once, without the sound made for the edit it comes from. */
export const LIBRARY: Shot[] = [...new Map(ADS.flatMap((a) => a.shots).map((s) => [s.file, s])).values()].map(({ sound: _s, music: _m, ...s }) => s);
const TOGETHER = ADS.map((a) => new Set(a.shots.map((s) => s.file)));
/** Clips that go with these ones first: the ones we cut together most often. */
export function near(cuts: Pick<Cut, 'shot'>[]): Shot[] {
  const used = new Set(cuts.map((c) => c.shot.file)), score = (f: string) => TOGETHER.reduce((n, t) => n + (t.has(f) ? [...used].filter((u) => t.has(u)).length : 0), 0) - (used.has(f) ? 1000 : 0);
  return LIBRARY.map((s) => ({ s, n: score(s.file) })).sort((a, b) => b.n - a.n).map((x) => x.s);
}
/** Lines that are true for any business. They hold the place until someone writes their own. */
export const FILL = ['Here is *how it works*', 'First, *tell us what you need*', 'Then *we get to work*', 'Any questions? *Ask us.*', 'Still *not sure?*', 'Come and *see for yourself*', 'One thing *at a time*', 'This is *what we do*', 'Save this *for later*', 'Know someone *who needs this?*'];
let made = 0;
export const newKey = (shot: Shot) => `x${++made}-${shot.id}`;
export const isExtra = (key: string) => /^x\d+-/.test(key);

const half = (n: number) => Math.round(n * 2) / 2, sum = (r: { seconds: number }[]) => r.reduce((n, x) => n + x.seconds, 0);
/**
 * Makes the shots last `seconds` together. A shorter film leaves out shots from the middle and keeps them in `spare` with their words.
 * A longer one puts those back first, then adds clips that fit.
 */
export function fitTo(ad: Ad, given: Row[], spare: Row[], seconds: number, own: (key: string) => boolean): { rows: Row[]; spare: Row[] } {
  let rows = [...given], left = [...spare]; const target = half(Math.max(SHORTEST * 2, seconds)), was = sum(rows);
  if (target < was) while (rows.length > 2 && (rows.length * 2 > target || sum(rows) * 0.6 > target)) {
    const turn = turnAt(ad, rows), can = rows.map((_, i) => i).filter((i) => i > 0 && i < rows.length - 1 && i !== turn), mid = (rows.length - 1) / 2;
    const out = can.filter((i) => isExtra(rows[i]!.key)).at(-1) ?? (can.length ? can : rows.map((_, i) => i).filter((i) => i > 0 && i < rows.length - 1)).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]!;
    left.push(rows[out]!); rows = rows.filter((_, i) => i !== out);
  }
  if (target > was) while (rows.length < MOST - 2 && (rows.length < Math.round(target / 3.2) || rows.reduce((n, r) => n + longest(own(r.key)), 0) < target)) {
    const back = [...left].sort((a, b) => a.pos - b.pos)[0];
    if (back) { left = left.filter((x) => x !== back); const i = rows.findIndex((r) => r.pos > back.pos); rows.splice(i < 0 ? rows.length : i, 0, back); continue; }
    const shot = near(rows)[0]!, text = FILL.find((t) => !rows.some((r) => r.line.text === t)) ?? '', line = { text, small: '' }, end = rows.at(-1)!;
    rows.splice(rows.length - 1, 0, { key: newKey(shot), shot, seconds: 3, line, say: lineSaid(line), pos: end.pos - 0.5 });
  }
  const scale = target / sum(rows), fit = rows.map((r) => ({ ...r, seconds: Math.min(longest(own(r.key)), Math.max(SHORTEST, half(r.seconds * scale))) }));
  // Rounding leaves half seconds over. They go to the shots that can take them, the last one first.
  for (let k = 0; k < 200 && sum(fit) !== target; k++) { const up = sum(fit) < target, can = fit.filter((r) => (up ? r.seconds + 0.5 <= longest(own(r.key)) : r.seconds - 0.5 >= SHORTEST)); if (!can.length) break; const r = can.sort((a, b) => (up ? a.seconds - b.seconds : b.seconds - a.seconds))[0]!; r.seconds += up ? 0.5 : -0.5; }
  return { rows: fit, spare: left };
}
