import { describe, expect, it } from 'vitest';
import { cutFilm, DRIFT, lasts, MADE, SAID } from '../src/core/cuts.ts';
import { beats, lettered, rolesOf } from '../src/core/dna.ts';
import { format } from '../src/core/formats.ts';
import { LOOKS } from '../src/core/presets.ts';
import { LETTERING } from '../src/core/realads.ts';
import { closing, cuesFrom, dress, sentencesOf, TEMPLATES } from '../src/core/talk.ts';
import { AI_VOICE, captionFor, madeIn } from '../src/core/voice.ts';
import { linesOf, MANY, type Pic, tooMuch, worded, wordsOf } from '../src/core/worded.ts';
import { sceneHtml } from '../src/render/stage.ts';
import { styled } from '../src/core/styles.ts';
import { Brand } from '../src/core/schema.ts';

const brand = Brand.parse({ name: 'Northline' });
const photo = (text: string, id = 'p1'): Pic => ({ id, still: true, text }), clip = (text: string, seconds: number, id = 'v1'): Pic => ({ id, still: false, seconds, text });
const tone = (seconds: number) => ({ rate: 1000, samples: Float32Array.from({ length: seconds * 1000 }, (_, i) => (i < 200 || i > seconds * 1000 - 200 ? 0 : 0.5)) });

describe('words over any picture', () => {
  it('reads one line for each sentence and each new line, and keeps numbers whole', () => {
    expect(linesOf('It costs $4.99 today. Is it good?\nYes\n\n!!')).toEqual(['It costs $4.99 today.', 'Is it good?', 'Yes']);
    expect(linesOf(Array(90).fill('word').join(' ')).every((l) => l.split(' ').length <= 40)).toBe(true);
  });
  it('fills the whole time, without gaps, and loses no word', () => {
    const text = 'We open at six every single morning, rain or shine. Bring *a friend* and the first class is free. See you there', { pieces, sound } = worded([photo(text), clip('One short clip that has to run for longer than it is, so it starts again.', 3), photo('')]);
    expect(sound).toBeNull(); expect(pieces[0]!.from).toBe(0); pieces.slice(1).forEach((p, i) => expect(p.from).toBeCloseTo(pieces[i]!.to, 5));
    expect(pieces.filter((p) => p.pic!.id === 'p1' && p.text).map((p) => p.text).join(' ')).toBe(text);
    for (const p of pieces) { expect(p.to - p.from).toBeGreaterThanOrEqual(1); expect(p.to - p.from).toBeLessThanOrEqual(20); if (!p.pic!.still) expect(p.pic!.at).toBeLessThan(3); if (p.text) expect(p.said).toHaveLength(p.text.split(' ').length); }
  });
  it('keeps a highlight that runs over two captions', () => {
    const { pieces } = worded([photo('What if the *whole office* ate together?')]); expect(pieces.length).toBeGreaterThan(1); for (const p of pieces) expect(p.text.split('*').length % 2).toBe(1); expect(pieces.map((p) => p.text).join(' ')).toContain('*whole* *office*');
  });
  it('moves a photo once through all its captions', () => {
    const { pieces } = worded([photo('First we listen to you. Then we draw a plan. Then we build it.')]), runs = pieces.map((p) => p.pic!.run); expect(runs[0]![0]).toBe(0); expect(runs.at(-1)![1]).toBeCloseTo(1); runs.slice(1).forEach((r, i) => expect(r[0]).toBeCloseTo(runs[i]![1]));
    const film = cutFilm({ clip: 'p1', pieces, style: 'captions-sing', title: '', voice: '', end: null }, brand), html = sceneHtml(film.scenes[1]!, brand, format('reel'), (id) => id); expect(film.scenes[1]!.items.some((i) => i.startsWith(DRIFT))).toBe(true); expect(html).toContain(`data-push="${runs[1]!.map((x) => x.toFixed(3)).join(' ')}"`);
  });
  it('puts the words where the made voice says them', () => {
    const w = wordsOf('Hello there everyone.', 5, tone(3)); expect(w[0]!.from).toBeCloseTo(5.2, 1); expect(w.at(-1)!.to).toBeCloseTo(7.8, 1);
    const { pieces, sound } = worded([photo('Hello there everyone. And goodbye.')], [[tone(3), tone(2)]]); expect(sound!.samples.length / sound!.rate).toBeCloseTo(lasts(pieces), 1); expect(pieces.find((p) => p.text.startsWith('And'))!.from).toBeCloseTo(3.12, 1);
  });
  it('fits long words in one film, or says it does not', () => {
    const { pieces } = worded(Array.from({ length: 6 }, (_, i) => photo(Array(6).fill('This line has nine words that people can read.').join(' '), `p${i}`))); expect(pieces.length).toBeLessThanOrEqual(MANY); expect(tooMuch(pieces)).toBe('');
    expect(tooMuch(worded(Array.from({ length: 20 }, (_, i) => photo(Array(12).fill('This line has nine words that people can read.').join(' '), `p${i}`))).pieces)).toContain('fewer words'); expect(tooMuch([])).not.toBe('');
  });
  it('says so when a made voice speaks, also after it is stored as a file', () => {
    const { pieces } = worded([photo('Hello there.')]), film = cutFilm({ clip: 'p1', pieces, style: 'captions', title: '', voice: 'v9', made: true, end: null }, brand), own = cutFilm({ clip: 'p1', pieces, style: 'captions', title: '', voice: 'v9', end: null }, brand);
    expect(film.scenes[0]!.items).toContain(`${MADE}v9`); expect(madeIn(film, film.narrator)).toBe(true); expect(captionFor('Hi', film.narrator, film)).toContain(AI_VOICE);
    expect(madeIn(film, 'own:another')).toBe(false); expect(madeIn(own, own.narrator)).toBe(false); expect(captionFor('Hi', own.narrator, own)).toBe('Hi');
  });
  it('draws every caption look and every design on a photo and on a clip', () => {
    const { pieces } = worded([photo('What stops you today? We cut the wait from 9 days to 2 hours.'), clip('First, tell us what is broken. Then send a photo.', 2)]);
    for (const look of [...LOOKS, ...LETTERING].map((l) => l.id)) for (const t of [undefined, ...TEMPLATES]) {
      if (t && look !== t.look) continue; const items = beats(pieces, rolesOf(sentencesOf(pieces).map((s) => s.text)), t ? dress(pieces, t, cuesFrom(pieces)) : undefined), film = cutFilm({ clip: 'p1', pieces: lettered(pieces, items), items, ...(t ? { endItems: closing(t) } : {}), style: look, accent: t?.accent ?? '', title: '', voice: '', end: { text: 'Call *us*', small: 'x' } }, brand);
      for (const f of ['reel', 'square'].map((x) => format(x))) for (const s of film.scenes) { const html = sceneHtml(s, styled(brand, film), f, (id) => `/${id}`); expect(html).not.toMatch(/undefined|NaN/); if (s.visual === 'footage' && s.assets[0] === 'p1') expect(html).toContain('/p1'); }
      expect(film.scenes.filter((s) => s.headline && s.visual === 'footage').every((s) => s.items.some((i) => i.startsWith(SAID)))).toBe(true);
    }
  });
});
