import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Brand, Film, type Post } from '../src/core/schema.ts';
import { isExact, LONGEST, pickLines, reviewCard, reviewDays, reviewFilm, type Said, shown } from '../src/core/reviews.ts';
import { cardHtml } from '../src/render/card.ts';
import { Store } from '../src/server/db.ts';
import { Studio } from '../src/server/service.ts';

const brand = Brand.parse({ name: 'Harbor Plumbing', what: 'Emergency plumbing and heating repairs', action: 'Call or text us' });
const long = 'We called at 7 on a Sunday with water coming through the kitchen ceiling, and “Luis” was here in 40 minutes. He fixed it, cleaned up, and charged exactly what he said 😀. Señora Peña next door uses them too!\nWould call again.';
const said = (x: Partial<Said> = {}): Said => ({ text: long, name: 'Dana R.', from: 'google', line: pickLines(x.text ?? long, brand.what)[0]!, mayUse: true, ...x });
let W = '';
const studio = () => { const store = new Store(mkdtempSync(join(tmpdir(), 'reviews-'))), s = new Studio(store, 'http://x'); W = store.createWorkspace('A'); s.saveBrand(W, brand); return s; };
const ask = (reviews: Said[], more = {}) => ({ reviews, start: '2026-12-28', channels: ['instagram', 'facebook'], ...more });

test('every suggested part is in the review as written, short enough, and never cut inside a word', () => {
  const endless = `${'really good work and they were kind to our old dog '.repeat(9)}the end`, texts = [long, endless, 'Great!', 'Great job, 10/10. Will use again', `Honestly ${'x'.repeat(200)} fine. Lovely people.`];
  for (const t of texts) { const lines = pickLines(t, brand.what); expect(lines.length).toBeGreaterThan(0); for (const l of lines) { expect(t).toContain(l); expect(isExact(t, l)).toBe(true); expect(l.length).toBeLessThanOrEqual(LONGEST); } }
  expect(isExact('They were unhelpful at first', 'helpful at first')).toBe(false);
  expect(shown({ text: endless, line: pickLines(endless)[0]! })).toMatch(/…$/);
});
test('changed words, a missing name, no permission and a seventh review are refused', () => {
  const s = studio(), go = (r: object, more = {}) => () => s.makeReviewPosts(W, ask([{ ...said(), ...r } as Said], more));
  expect(go({ line: 'He charged less than he said' })).toThrow(/exact part/);
  expect(go({ name: ' ' })).toThrow(/Add who wrote it/);
  expect(go({ mayUse: false })).toThrow(/Tick the box/);
  expect(go({ text: '' })).toThrow(/Paste the review first/);
  expect(go({}, { channels: [] })).toThrow(/at least one place/);
  expect(() => s.makeReviewPosts(W, ask(Array.from({ length: 7 }, (_, i) => said({ text: `${long} ${i}` }))))).toThrow(/six at a time/);
  expect(s.films(W)).toHaveLength(0); expect(s.posts(W)).toHaveLength(0);
});
test('three reviews make three videos, three pictures and posts on the right days, across a new year', () => {
  const s = studio(), three = ['One. ', 'Two. ', 'Three. '].map((x, i) => said({ text: x + long, name: `Person ${i}` })), { made } = s.makeReviewPosts(W, ask(three));
  expect(made).toHaveLength(3); expect(s.films(W)).toHaveLength(3); expect(s.cards(W)).toHaveLength(3);
  const posts = s.posts(W); expect(posts).toHaveLength(12);
  for (const c of ['instagram', 'facebook']) expect(posts.filter((p) => p.channel === c).map((p) => p.date)).toEqual(['2026-12-28', '2026-12-31', '2027-01-04', '2027-01-07', '2027-01-11', '2027-01-14']);
  expect(posts.every((p) => p.status === 'planned' && !!p.filmId !== !!p.cardId)).toBe(true);
  expect(reviewDays({ start: '2026-12-28', everyDays: 14 }, 1).video).toBe('2027-01-11');
});
test('the same review is not made twice, and nothing is saved when one of several is a repeat', () => {
  const s = studio(); s.makeReviewPosts(W, ask([said()]));
  expect(() => s.makeReviewPosts(W, ask([said({ text: `New. ${long}` }), said()]))).toThrow(/already made posts/);
  expect(s.films(W)).toHaveLength(1); expect(s.posts(W)).toHaveLength(4);
});
test('the video and picture hold the words, the name and the place, with no made voice', () => {
  const r = said(), film = reviewFilm(r, brand, 'light'), html = cardHtml(reviewCard(r, brand, 'light'), brand, () => '');
  expect(film.scenes[0]).toMatchObject({ headline: `“${shown(r)}”`, sub: 'Dana R., Google review' });
  expect(film.narrator + film.scenes.map((x) => x.voice).join('')).toBe('');
  expect(html).toContain('Dana'); expect(JSON.stringify(film) + html).not.toMatch(/five stars|Paste a real/i);
  const odd = said({ text: 'Rated 5* <b>best</b> plumber in town', line: 'Rated 5* <b>best</b> plumber in town' });
  expect(cardHtml(reviewCard(odd, brand, 'bold'), brand, () => '')).toContain('&#60;b&#62;best&#60;/b&#62;');
  expect(Film.parse(reviewFilm(odd, brand, 'bold')).scenes[0]!.headline).toBe('“Rated 5∗ <b>best</b> plumber in town”');
});
test('deleting a picture keeps its posts, and posts from before pictures could be linked still save', () => {
  const s = studio(), { made } = s.makeReviewPosts(W, ask([said()])); s.removeCard(W, made[0]!.cardId);
  expect(s.posts(W).filter((p) => p.cardId)).toHaveLength(0); expect(s.posts(W)).toHaveLength(4);
  const old = s.store.put(W, 'post', 'old', { filmId: '', title: 'Old', channel: 'x', date: '2026-01-01', caption: '', destination: '', status: 'planned' } as unknown as Post);
  expect(s.savePost(W, { ...old, title: 'Still fine' }, 'old').cardId).toBe('');
});
test('the longest part still fits in the video', () => {
  const text = 'abcd '.repeat(60).trim(), line = pickLines(text)[0]!; expect(line.length).toBeGreaterThan(125);
  expect(reviewFilm(said({ text, line }), brand, 'dark').scenes[0]!.headline).toBe(`“${line}…”`);
});
