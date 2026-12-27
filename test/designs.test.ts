import { describe, expect, it } from 'vitest';
import { checkFilm } from '../src/core/checks.ts';
import { faceOfClip } from '../src/core/designs.ts';
import { FORMATS } from '../src/core/formats.ts';
import { cardOn, layOf } from '../src/core/inserts.ts';
import { ADS, endLine, linesFor, realAd } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';
import { styled } from '../src/core/styles.ts';
import { templateOf, TEMPLATES } from '../src/core/talk.ts';
import { filmScore, turnOf } from '../src/render/music.ts';
import { sceneHtml } from '../src/render/stage.ts';

const brand = Brand.parse({ name: 'Oakline', action: 'Book online' }), edits = ADS.filter((a) => a.design);
const made = (ad: (typeof ADS)[number], design: string | undefined, script = 0, own: string[] = []) => { const s = ad.scripts[script]!, t = templateOf(design ?? ''); return realAd({ ad: ad.id, ...(design ? { design } : {}), script: s.id, lines: linesFor(s, brand), end: endLine(s, brand), style: t?.look ?? 'cinema', accent: t?.accent ?? '', own, clips: Object.fromEntries(ad.shots.map((x) => [x.id, x.id])) }, brand); };

describe('designs on real footage', () => {
  it('has one finished edit for every design, with nothing to fix in it', () => {
    expect(edits.map((a) => a.design)).toEqual(TEMPLATES.map((t) => t.id)); expect(new Set(edits.map((a) => a.sample)).size).toBe(edits.length);
    for (const a of edits) for (const k of [0, 1]) expect(checkFilm(made(a, a.design, k), brand).filter((c) => c.level === 'fix'), `${a.id} ${k}`).toEqual([]);
  });
  it('opens on the picture, and ends on the name and the button', () => {
    for (const a of edits) { const f = made(a, a.design); expect(['away', 'corner'], a.id).not.toContain(layOf(f.scenes[0]!.items)!.lay); expect(cardOn(f.scenes.at(-1)!)?.kind, a.id).toBe('end'); }
  });
  it('puts any footage ad in any design, and draws every word in every shape', () => {
    for (const [i, a] of ADS.entries()) { const t = TEMPLATES[i % TEMPLATES.length]!, f = made(a, t.id), wear = styled(brand, f);
      for (const s of f.scenes) for (const shape of FORMATS) { const html = sceneHtml(s, wear, shape, (id) => `at/${id}`), said = cardOn(s)?.parts.join(' ') || s.headline; for (const w of said.replace(/[*]/g, '').split(/\s+/).filter((x) => /^[a-z]+$/i.test(x))) expect(html.toLowerCase(), `${a.id} ${t.id} ${s.id} ${shape.id} ${w}`).toContain(w.toLowerCase()); } }
  });
  it('leaves an ad without a design as it was, and does not guess the face in someone’s own picture', () => {
    const a = edits[0]!, id = a.shots[0]!.id; expect(made(a, undefined).scenes.every((s) => !layOf(s.items))).toBe(true);
    expect(made(a, a.design).scenes[0]!.items).toContain(`face: ${faceOfClip(a.shots[0]!.file)!.toFixed(2)}`); expect(made(a, a.design, 0, [id]).scenes[0]!.items).toContain('face: 0.36');
  });
  it('does not count up to a time of day', () => {
    const f = made(edits.find((a) => a.design === 'front-desk')!, 'front-desk'), html = sceneHtml(f.scenes[1]!, styled(brand, f), FORMATS[0]!, (id) => id); expect(html).toContain('10:30'); expect(html).not.toContain('data-how="count"');
  });
  it('has music under every kind of design', () => {
    for (const a of edits.filter((x, i) => x.mood && edits.findIndex((y) => y.mood === x.mood) === i)) { const f = made(a, a.design); expect(f.scenes[0]!.items, a.id).toContain(`music: ${a.mood}`); expect(filmScore(f.scenes, turnOf(f.style, f.scenes)!).left.every(Number.isFinite), a.id).toBe(true); }
  }, 60_000);
});
