import { describe, expect, it } from 'vitest';
import { captioned, cutFilm, sentenced, type Word } from '../src/core/cuts.ts';
import { check, direct, DirectAsk } from '../src/core/direct.ts';
import { beatOf, beats, behindOf, lettered, momentOf, rolesOf, standing, starred, struck, suits, zoomAt } from '../src/core/dna.ts';
import { TALKS } from '../src/core/dna-talks.ts';
import { format } from '../src/core/formats.ts';
import { insertOf } from '../src/core/inserts.ts';
import { Brand } from '../src/core/schema.ts';
import { styled } from '../src/core/styles.ts';
import { cuesFrom, dress, sentencesOf, templateOf, tokens } from '../src/core/talk.ts';
import { addMoments } from '../src/render/music.ts';
import { sceneHtml } from '../src/render/stage.ts';
import HEARD from './heard.json' with { type: 'json' };

const cut = (text: string, pace = 0.55) => { const words: Word[] = text.split(' ').map((t, i) => ({ text: t, from: i * pace, to: i * pace + pace * 0.75 })); return captioned(words, words.length * pace + 1); };
const GYM = TALKS.find((t) => t.id === 'gym')!, brand = Brand.parse({ name: 'Northline' });

describe('what each sentence does', () => {
  it('agrees with the labels written by hand', () => { for (const held of [false, true]) { let ok = 0, n = 0; for (const t of TALKS.filter((x) => !!x.held === held)) { const got = rolesOf(sentencesOf(cut(t.text)).map((s) => s.text)); expect(got).toHaveLength(t.roles.length); got.forEach((r, i) => { n++; if (t.roles[i]!.split('/').includes(r)) ok++; }); } expect(ok / n).toBeGreaterThan(0.9); } });
  it('does not take "did not" for a contrast', () => { expect(rolesOf(['Our week got better.', 'We did not hire anyone.'])[1]).not.toBe('contrast'); });
  it('skips the small talk before the opening line', () => { expect(rolesOf(['Um, okay, so.', 'Your roof is leaking.'])).toEqual(['plain', 'hook']); expect(rolesOf([])).toEqual([]); });
  it('lets the director correct it', () => { expect(rolesOf(['Hello there friend.', 'We bake bread.'], { 1: 'point' })[1]).toBe('point'); });
});

describe('captions that follow the script', () => {
  const pieces = cut(GYM.text), roles = rolesOf(sentencesOf(pieces).map((s) => s.text)), items = beats(pieces, roles), shown = lettered(pieces, items);
  it('counts the steps in order', () => { expect(items.map(beatOf).filter((b) => b?.role === 'steps').map((b) => b!.n).filter((n, i, a) => n !== a[i - 1])).toEqual([1, 2, 3]); expect(beatOf(beats(cut('You need a hose, a bucket and twenty minutes.'), ['steps'])[0]!)).toEqual({ role: 'steps', n: 0 }); });
  it('keeps a very short sentence with the one before it when someone talks fast', () => { const p = cut('First, warm up your hips. Then rest.', 0.3); expect(sentencesOf(p)).toHaveLength(1); expect(beats(p, ['steps']).map(beatOf).every((b) => b?.role === 'steps')).toBe(true); });
  it('never changes what was said, or how many words there are', () => { shown.forEach((p, i) => { expect(tokens(p.text.replaceAll('*', ''))).toEqual(tokens(pieces[i]!.text)); expect(p.text.split(/\s+/)).toHaveLength(pieces[i]!.text.split(/\s+/).length); }); });
  it('shows a number as a figure', () => { expect(starred('You need twelve minutes', 'number')).toBe('You need *12* minutes'); expect(starred('We made $1,200 today', 'number')).toBe('We made *$1,200* today'); });
  it('strikes the wrong side only', () => { expect(struck('Not the water, the gas.')).toEqual([1, 3]); expect(starred('Not the water, the gas.', 'contrast')).toBe('Not the water, *the gas.*'); expect(struck('The page was ugly, not the idea.')).toEqual([5, 7]); expect(struck('All good')).toBeNull(); });
  it('leaves a moment with a card alone', () => { const own = dress(pieces, templateOf('stat-cards')!, cuesFrom(pieces)), out = beats(pieces, roles, own); out.forEach((x) => { if (insertOf(x)) expect(beatOf(x)).toBeNull(); }); expect(out.some((x) => insertOf(x))).toBe(true); });
  it('draws each format, and nothing extra without one', () => {
    const film = cutFilm({ clip: 'c', pieces: shown, items, style: 'captions-box', title: '', voice: '', end: null }, brand), html = film.scenes.map((s) => sceneHtml(s, styled(brand, film), format('reel'), (x) => x));
    for (const r of ['hook', 'number', 'steps', 'ask']) expect(html.some((h) => h.includes(` bt bt-${r}`))).toBe(true); expect(html.join('')).toContain('class="bn"');
    const plain = cutFilm({ clip: 'c', pieces, style: 'captions-box', title: '', voice: '', end: null }, brand); expect(sceneHtml(plain.scenes[0]!, brand, format('reel'), (x) => x)).not.toContain(' bt ');
  });
});

describe('what listening writes down', () => {
  // Two of our own test scripts, spoken by a computer voice and heard by the model the site uses.
  const heard = (HEARD as unknown as [string, number, number][][]).map((l) => l.map(([text, from, to]) => ({ text, from, to })));
  it('puts sentence ends back where the voice paused', () => {
    const [a, b] = heard.map((l) => sentencesOf(captioned(sentenced(l), l.at(-1)!.to + 1)).map((s) => s.text)); expect(a).toHaveLength(10); expect(b).toHaveLength(8);
    expect(a![3]).toBe('First, warm up your hips.'); expect(a![6]).toBe('Not a hard workout, a short one.'); expect(a![8]).toBe('What stops you today?'); expect(rolesOf(a!)).toEqual(['hook', 'problem', 'number', 'steps', 'steps', 'steps', 'contrast', 'number', 'question', 'ask']);
  });
  it('changes no word and no time', () => { for (const l of heard) { const s = sentenced(l); expect(s.map((w) => tokens(w.text))).toEqual(l.map((w) => tokens(w.text))); expect(s.map((w) => [w.from, w.to])).toEqual(l.map((w) => [w.from, w.to])); } });
  it('leaves a normal sentence and a list alone', () => { const w = (t: string) => t.split(' ').map((text, i) => ({ text, from: i * 0.6, to: i * 0.6 + 0.3 })); for (const t of ['Bring a hose, a bucket and a lamp.', 'I like it, you like it.']) expect(sentenced(w(t)).map((x) => x.text).join(' ')).toBe(t); });
});

describe('the director and the captions', () => {
  const pieces = cut('Most teams answer too late. We reply in nine minutes. What would you do?');
  it('takes a caption job only where the words allow it', () => { const { roles, faults } = check([{ sentence: 0, caption: 'problem' }, { sentence: 0, caption: 'question' }, { sentence: 2, caption: 'number' }, { sentence: 9, caption: 'ask' }], pieces); expect(roles).toEqual({ 0: 'problem' }); expect(faults).toHaveLength(3); });
  it('asks for them', async () => { let system = ''; await direct(DirectAsk.parse({ template: 'stat-cards', lines: sentencesOf(pieces) }), templateOf('stat-cards')!, async (s) => { system = s; return '[]'; }); expect(system).toContain('"caption":"hook|problem'); });
});

it('suggests designs from what is said, each with a reason', () => { const fits = suits(cut(GYM.text), 'Gym and personal training'); expect(fits.length).toBeGreaterThan(0); expect(templateOf(fits[0]!.id)!.group).toBe('Health and fitness'); for (const f of fits) expect(f.why).not.toBe(''); });

describe('the word that matters', () => {
  const said = (items: string[], headline: string, seconds = 2) => ({ items: ['hold', ...items], headline, seconds });
  it('is found from when it was said', () => {
    expect(momentOf(said(['said: 0.10 0.40 0.90 1.20', 'beat: number'], 'We saved *12* hours'))).toMatchObject({ role: 'number', at: 0.9 });
    expect(momentOf(said(['said: 0.10 0.40 0.90 1.20', 'beat: question'], 'Do you *know* why?'))!.at).toBe(0.1);
    expect(momentOf(said(['beat: point'], 'Keep it *short*'))!.at).toBe(0.1); expect(momentOf(said([], 'Just talking'))).toBeNull();
  });
  it('brings the picture closer there, and never before', () => { const m = momentOf(said(['said: 0.10 0.40 0.90 1.20', 'beat: number'], 'We saved *12* hours')); expect(zoomAt(m, 0.8)).toBe(1); expect(zoomAt(m, 1.5)).toBeCloseTo(1.13); expect(zoomAt(null, 1)).toBe(1); });
  it('is heard at the right second, without clipping, and only there', () => {
    const L = new Float32Array(48_000 * 4).fill(0.9), R = L.slice(), quiet = new Float32Array(48_000 * 4), s = [said([], 'Just talking'), said(['said: 0.10 0.40 0.90 1.20', 'beat: number'], 'We saved *12* hours')];
    addMoments(L, R, 48_000, s); expect(L.reduce((n, v) => Math.max(n, Math.abs(v)), 0)).toBeLessThanOrEqual(0.951); addMoments(quiet, quiet.slice(), 48_000, s); const first = quiet.findIndex((v) => Math.abs(v) > 0.001) / 48_000; expect(first).toBeGreaterThan(2.89); expect(first).toBeLessThan(2.95);
  });
});

describe('words behind the person', () => {
  const piece = (text: string, more = {}) => ({ from: 0, to: 2, text, ...more }), on = (r: string) => [`beat: ${r}`];
  it('takes the key words of an opening, a point or a number, and never two in a row', () => {
    const out = standing([piece('We lost *$4,000* a month'), piece('It is *simple.*'), piece('Keep it *short.*'), piece('Do you *know?*')], [on('number'), on('point'), on('point'), on('question')]).map(behindOf); expect(out).toEqual(['$4,000', '', 'SHORT', '']);
  });
  it('leaves covers, cards and long phrases alone', () => expect(standing([piece('*Hello*', { cover: 'a' }), piece('*This one is far too long to fit*'), piece('Plain')], [on('hook'), on('hook'), []]).map(behindOf)).toEqual(['', '', '']));
  it('keeps the caption quiet only where the words can stand', () => {
    const b = Brand.parse({ name: 'Northline' }), film = cutFilm({ clip: 'c', pieces: [{ from: 0, to: 2, text: 'We lost *$4,000*' }], items: [['beat: number', 'behind: $4,000']], style: 'captions', title: '', voice: '', end: null }, b), draw = (back?: { html: string; shade: boolean }) => sceneHtml(film.scenes[0]!, styled(b, film), format('reel'), (x) => x, back);
    expect(draw({ html: '', shade: true })).toContain('data-words="$4,000"'); expect(draw({ html: '', shade: true })).not.toContain('bt-number'); expect(draw()).toContain('bt-number'); expect(draw()).not.toContain('canvas');
  });
});
