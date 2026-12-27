import { describe, expect, it, vi } from 'vitest';
import { Brand, Brief } from '../src/core/schema.ts';
import { draftFilm } from '../src/core/draft.ts';
import { STRUCTURES } from '../src/core/structures.ts';
import { Card, cardNotes, draftCard, SIZES, TEMPLATES, TONES } from '../src/core/cards.ts';
import { pack, unpack } from '../src/core/pack.ts';
import { dayOf, Play, PLAYBOOKS, playPosts, TOOLBOX } from '../src/core/playbooks.ts';
import { THEMES } from '../src/core/shop.ts';
import { cardHtml } from '../src/render/card.ts';
import { lead, Pace, site } from '../src/site/api.ts';

const brand = Brand.parse({ name: 'Bluebell & Co', colors: THEMES[0]!.colors }), ask = { kind: 'film', name: 'Dana', email: 'dana@example.com', text: 'Please make this film.' };
const inbox = (status = 200) => vi.fn(async (..._: Parameters<typeof fetch>) => new Response('{"staff":"secret@example.com"}', { status })), sent = (f: ReturnType<typeof inbox>) => JSON.parse(String(f.mock.calls[0]![1]!.body)) as Record<string, string>;

describe('posts and memes', () => {
  it('drafts every layout with no notes to fix, in every shape and tone', () => { for (const t of TEMPLATES) { const c = draftCard(t.id, brand); expect(Card.safeParse(c).success, t.id).toBe(true); expect(cardNotes(c), t.id).toEqual(t.picture ? ['Add your own photo. This layout needs one.'] : t.id === 'number' ? [expect.stringContaining('only a sample')] : t.id === 'review' ? ['Paste a real review, word for word.'] : t.id === 'claim' ? ['Put in your real price.'] : []); for (const size of Object.keys(SIZES) as Array<keyof typeof SIZES>) for (const tone of Object.keys(TONES) as Array<keyof typeof TONES>) expect(cardHtml({ ...c, size, tone }, brand, () => '')).toContain('data-box'); } });
  it('shows typed code as words', () => { const c = draftCard(TEMPLATES[0]!.id, brand), html = cardHtml({ ...c, lines: ['<img src=x onerror=alert(1)>', ...c.lines.slice(1)] }, brand, () => ''); expect(html).not.toContain('<img src=x'); expect(html).toContain('&#60;img'); });
});
describe('a business that gave only its name', () => {
  it('never gets sample words in a film', () => { for (const what of ['', 'Cakes']) for (const x of STRUCTURES) expect(JSON.stringify(draftFilm({ ...brand, what }, Brief.parse({ structure: x.id })).scenes), x.id).not.toMatch(/service (one|two|three)/i); });
  it('leads with the one service it named', () => { expect(JSON.stringify(STRUCTURES.map((x) => draftFilm({ ...brand, what: 'Cakes' }, Brief.parse({ structure: x.id })).scenes))).toContain('cakes near me'); });
});
describe('playbooks', () => {
  it('has steps in order, its own ids and a source or a reason', () => { for (const p of PLAYBOOKS) { expect(new Set(p.steps.map((s) => s.id)).size, p.id).toBe(p.steps.length); const days = p.steps.map((s) => s.day); expect(days, p.id).toEqual([...days].sort((a, b) => a - b)); expect(p.why.length).toBeGreaterThan(20); for (const s of p.sources) expect(s).toMatch(/^https:\/\//); } expect(new Set(TOOLBOX.map((t) => t.id)).size).toBe(TOOLBOX.length); });
  it('puts its posts on the right days', () => { expect(dayOf('2026-12-30', 3)).toBe('2027-01-01'); const p = Play.parse({ playbook: 'x-launch', start: '2026-12-26' }), posts = playPosts(p, 'example.com'); expect(posts.length).toBeGreaterThan(0); for (const x of posts) expect(x.date >= p.start).toBe(true); expect(() => Play.parse({ playbook: 'nope', start: '2026-12-26' })).toThrow(); });
});
describe('share links', () => {
  it('come back the same, and are safe in an address', async () => { const film = { title: 'Ünïcode & 🎬', scenes: Array.from({ length: 12 }, (_, i) => ({ i, words: 'You can stop' })) }, t = await pack(film); expect(t).toMatch(/^[\w-]+$/); expect(await unpack(t)).toEqual(film); });
  it('refuse damage and links that unfold to something huge', async () => { await expect(unpack('not-a-link')).rejects.toThrow('not complete'); await expect(unpack(await pack('a'.repeat(500_000)))).rejects.toThrow('not complete'); });
});
describe('requests from the site', () => {
  it('go to the inbox with a reference first', async () => { const f = inbox(), r = await lead({ ...ask, phone: '555 0100' }, f), code = (r.body as { code: string }).code; expect(code).toMatch(/^FD-[0-9A-F]{6}$/); expect(sent(f)).toEqual({ name: 'Dana', email: 'dana@example.com', phone: '555 0100', source: 'filmdesk', message: `[Filmdesk ${code}] Make this film\n\nPlease make this film.` }); expect(JSON.stringify(r)).not.toContain('secret'); });
  it('say so when the inbox refuses or is down', async () => { vi.spyOn(console, 'error').mockImplementation(() => {}); expect((await lead(ask, inbox(500))).status).toBe(502); expect((await lead(ask, inbox(429))).status).toBe(429); expect((await lead(ask, async () => { throw new Error('down'); })).status).toBe(502); });
  it('stop bad details and robots before the inbox', async () => { const f = inbox(); expect((await lead({ ...ask, email: 'nope' }, f)).status).toBe(400); expect((await lead({ ...ask, website: 'spam.example' }, f)).status).toBe(200); expect(f).not.toHaveBeenCalled(); });
  it('fit the longest message', async () => { const f = inbox(); expect((await lead({ ...ask, text: 'x'.repeat(3800) }, f)).status).toBe(200); expect(sent(f).message!.length).toBeLessThanOrEqual(4000); });
  it('slow one visitor down, not the others', () => { const p = new Pace(2, 1000); expect([p.over('a', 0), p.over('a', 1), p.over('a', 2), p.over('b', 2), p.over('a', 1500)]).toEqual([false, false, true, false, false]); });
  it('never read private addresses', async () => { for (const u of ['http://127.0.0.1/', 'http://169.254.169.254/latest/meta-data', 'http://localhost:3000', 'file:///etc/passwd']) expect((await site(u)).status, u).toBe(422); });
});
