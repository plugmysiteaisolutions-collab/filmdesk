import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { checkFilm } from '../src/core/checks.ts';
import { format } from '../src/core/formats.ts';
import { ADS, endLine, linesFor, LETTERING, realAd, type Script } from '../src/core/realads.ts';
import { Brand } from '../src/core/schema.ts';
import { structure } from '../src/core/structures.ts';
import { styled } from '../src/core/styles.ts';
import { VOICE_IDS } from '../src/core/voice.ts';
import { filmScore, turnOf } from '../src/render/music.ts';
import { sceneHtml } from '../src/render/stage.ts';

const brand = Brand.parse({ name: 'Oakline Repairs', action: 'Book online' }), HOME = ADS.find((a) => a.id === 'home')!, SHOTS = HOME.shots, SCRIPTS = HOME.scripts, clips = Object.fromEntries(ADS.flatMap((a) => a.shots).map((s) => [s.id, `id-${s.id}`]));
const ad = (s: Script, style = LETTERING[0]!.id, which = 'home') => realAd({ ad: which, script: s.id, lines: linesFor(s, brand), end: endLine(s, brand), style, clips }, brand);
const dir = join(import.meta.dirname, '../web/public/real');

describe('Real footage ads', () => {
  it('has a line for every shot, a real story type, and nothing to fix, in every script of every ad', () => {
    for (const a of ADS) for (const s of a.scripts) { expect(s.lines, s.id).toHaveLength(a.shots.length); expect(structure(s.tale).id).toBe(s.tale); expect(checkFilm(ad(s, 'cinema', a.id), brand).filter((c) => c.level === 'fix'), s.id).toEqual([]); }
  });
  it('uses the customer’s own words, name and clips', () => {
    const film = realAd({ ad: 'home', script: 'own', lines: SHOTS.map((_, i) => ({ text: `Line ${i}`, small: '' })), end: { text: 'Come by', small: 'Oakline Repairs' }, style: 'cinema', clips }, brand);
    expect(film.scenes.map((s) => s.headline)).toEqual([...SHOTS.map((_, i) => `Line ${i}`), 'Come by']); expect(film.scenes.slice(0, -1).map((s) => s.assets[0])).toEqual(SHOTS.map((s) => `id-${s.id}`));
  });
  it('puts only their own words on the last card', () => { for (const a of ADS) for (const s of a.scripts) expect(ad(s, 'cinema', a.id).scenes.at(-1)!.sub).toBe(endLine(s, brand).small); });
  it('keeps the captions low, and draws no shade over a shot without words', () => {
    const film = ad(SCRIPTS[0]!), look = styled(brand, film), f = format('reel'), src = () => 'x';
    expect(sceneHtml(film.scenes[0]!, look, f, src)).toContain(`top:${f.h * 0.56}px`); expect(sceneHtml({ ...film.scenes[0]!, headline: '', sub: '' }, look, f, src)).not.toContain('linear-gradient(transparent');
  });
  it('holds the music back until the trouble ends', () => {
    for (const a of ADS) expect(turnOf('cinema', ad(a.scripts[0]!, 'cinema', a.id).scenes)).toBe(a.shots.findIndex((x) => x.id === a.turn));
    const film = ad(SCRIPTS[0]!), turn = turnOf(film.style, film.scenes)!; expect(turnOf('studio', film.scenes)).toBeUndefined();
    const { left, rate } = filmScore(film.scenes, turn), at = film.scenes.slice(0, turn).reduce((n, s) => n + s.seconds, 0), loud = (a: number, b: number) => Math.sqrt(left.slice(a * rate, b * rate).reduce((n, v) => n + v * v, 0) / ((b - a) * rate));
    expect(left.length).toBe(Math.round(film.scenes.reduce((n, s) => n + s.seconds, 0) * rate)); expect(left.every(Number.isFinite)).toBe(true); expect(loud(at + 0.5, at + 3)).toBeGreaterThan(loud(1, 3));
  }, 30_000);
  it('ships every clip, small enough to load, with its source', () => {
    const credits = readFileSync(join(dir, 'CREDITS.md'), 'utf8');
    const all = ADS.flatMap((a) => a.shots); expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    for (const s of all) { expect(existsSync(join(dir, s.file)), s.file).toBe(true); expect(statSync(join(dir, s.file)).size).toBeLessThan(4_000_000); expect(credits).toContain(s.file); }
  });
  it('drops the sound made for a clip once the customer puts their own in its place', () => {
    const s = SCRIPTS[0]!, film = realAd({ ad: 'home', script: s.id, lines: linesFor(s, brand), end: endLine(s, brand), style: 'cinema', clips: { ...clips, tap: 'mine' }, own: ['tap'] }, brand);
    expect(film.scenes[0]!.assets).toEqual(['mine']); expect(film.scenes[0]!.items).toEqual([]); expect(film.scenes[1]!.items).toEqual(['sound: ringing']);
  });
  it('gives every concept its own music, and holds it back where the joke needs quiet', () => {
    for (const a of ADS.filter((x) => x.mood && !x.design)) {
      const film = ad(a.scripts[0]!, 'cinema', a.id), { left, rate } = filmScore(film.scenes, turnOf('cinema', film.scenes)!); expect(film.scenes[0]!.items, a.id).toContain(`music: ${a.mood}`); expect(left.every(Number.isFinite), a.id).toBe(true); if (a.narrator || !a.look) expect(VOICE_IDS, a.id).toContain(a.narrator);
      let at = 0; for (const s of film.scenes) { if (s.items.includes('music: stop') && !s.items.some((x) => x.startsWith('sound'))) expect(left.slice((at + 0.1) * rate, (at + s.seconds - 0.1) * rate).reduce((m, v) => Math.max(m, Math.abs(v)), 0), `${a.id} ${s.id}`).toBeLessThan(0.001); at += s.seconds; }
    }
  }, 60_000);
  it('has a still for every clip, so nobody waits in front of an empty box', () => { for (const s of ADS.flatMap((a) => a.shots)) expect(existsSync(join(dir, s.file.replace('mp4', 'jpg'))), s.file).toBe(true); });
});
