import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { adFilm, mark, tidyFilm } from '../src/core/ad.ts';
import { lastSlot, nextSlot, STARTER_TOPICS, Topic } from '../src/core/autopilot.ts';
import { EVERY_SIZE, fromBlueprint } from '../src/core/blueprint.ts';
import { checkFilm } from '../src/core/checks.ts';
import { PLUGMYSITE } from '../src/core/plugmysite.ts';
import { Brand, Film } from '../src/core/schema.ts';
import { type Size, SIZES, SOLUTIONS } from '../src/core/solutions.ts';
import { api } from '../src/server/api.ts';
import { Store } from '../src/server/db.ts';
import { type Render, Studio } from '../src/server/service.ts';

const brand = Brand.parse(PLUGMYSITE), sizes = Object.keys(SIZES) as Size[];
const ad = (size: Size, solutions: string[], turn = 0, length: 'full' | 'short' = 'full') => adFilm(brand, { name: 'x', size, solutions, offer: '', action: '', caption: '', length, formats: ['reel'], turn });
describe('ad scripts', () => {
  it('passes every check for every solution and size', () => { for (const size of sizes) for (const s of SOLUTIONS.filter((x) => x.sizes.includes(size))) for (const length of ['full', 'short'] as const) { const t = tidyFilm(ad(size, [s.id], 0, length), brand); expect(t.left, `${s.id} ${size}`).toEqual([]); } });
  it('keeps the original ad order and shows each area once', () => { const f = ad('enterprise', ['website', 'concierge', 'integrations', 'automation', 'kpi']), roles = f.scenes.map((s) => s.role); expect([...new Set(roles)]).toEqual(['Hype', 'Credibility', 'Bold claim', 'Premise', 'Problem', 'Demo', 'Objections', 'Outro']); expect(roles.filter((r) => r === 'Demo')).toHaveLength(4); expect(f.scenes.at(-1)!.headline).toBe('Plug in *your business.*'); });
  it('opens differently each time', () => { const first = [0, 1, 2].map((n) => ad('small', ['website', 'booking'], n).scenes[0]!.headline); expect(new Set(first).size).toBe(3); });
  it('never alternates into two scenes of the same tone', () => { const s = ad('multi', ['website', 'payments']).scenes; for (let i = 1; i < s.length; i++) expect(s[i]!.tone).not.toBe(s[i - 1]!.tone); });
  it('marks the end of a line', () => { expect(mark('You can take cards everywhere you sell.')).toBe('You can take cards *everywhere you sell.*'); expect(mark('Sold')).toBe('Sold'); });
  it('fixes reading time, stars, missing content and length, and reports the rest', () => {
    const f = ad('small', ['website']), bad = Film.parse({ ...f, scenes: [{ ...f.scenes[0]!, headline: 'one two three four five six seven *eight nine ten', seconds: 1 }, { ...f.scenes[1]!, visual: 'footage' }, { ...f.scenes[2]!, visual: 'review', items: [] }, { ...f.scenes[3]!, headline: 'Used by 900 customers' }] });
    const t = tidyFilm(bad, brand); expect(t.film.scenes).toHaveLength(3); expect(t.film.scenes[0]!.seconds).toBeGreaterThanOrEqual(4); expect(t.film.scenes[0]!.headline).not.toContain('*'); expect(t.film.scenes[1]!.visual).toBe('words'); expect(t.left).toHaveLength(1); expect(t.left[0]).toContain('900 customers');
    const long = tidyFilm(Film.parse({ ...f, brief: { ...f.brief, formats: ['short'] }, scenes: f.scenes.map((s) => ({ ...s, seconds: 9 })) }), brand); expect(checkFilm(long.film, brand).filter((c) => /works up to/.test(c.text))).toEqual([]);
  });
});
describe('weekly slot', () => {
  it('finds the slot before and after now', () => { const fri = new Date(2026, 11, 25, 15, 0); expect(lastSlot(fri, 1, 6)).toEqual(new Date(2026, 11, 21, 6)); expect(nextSlot(fri, 1, 6)).toEqual(new Date(2026, 11, 28, 6)); expect(lastSlot(fri, 5, 16)).toEqual(new Date(2026, 11, 18, 16)); expect(lastSlot(fri, 5, 15)).toEqual(fri); });
  it('starts with topics that exist and fit', () => { for (const t of STARTER_TOPICS.map((x) => Topic.parse(x))) for (const id of t.solutions) expect(SOLUTIONS.find((s) => s.id === id)?.sizes, id).toContain(t.size); });
});

const base = 'http://localhost:4310', dir = mkdtempSync(join(tmpdir(), 'autopilot-')); let store: Store, studio: Studio, app: ReturnType<typeof api>, a = '', b = '', ws = '', outcome: 'done' | 'failed' = 'done', got: { event: string; sig: string; raw: string }[] = [];
/** Finishes a render at once, so a run can be followed without Blender. */
const finish = () => { for (const r of store.list<Render>(ws, 'render').filter((x) => x.status === 'waiting')) { const { id, version: _v, updatedAt: _u, ...d } = r, files = r.quality === 'storyboard' ? ['scene-01.jpg'] : ['film.mp4', 'cover.jpg'], at = join(dir, 'files', ws, 'renders', id); mkdirSync(at, { recursive: true }); for (const f of files) writeFileSync(join(at, f), 'x'); store.put<Render>(ws, 'render', id, { ...d, status: outcome, files: outcome === 'done' ? files : [] }); } };
const hook = createServer((q, s) => { let raw = ''; q.on('data', (d) => { raw += d; }); q.on('end', () => { got.push({ event: JSON.parse(raw).event, sig: String(q.headers['x-plug-signature']), raw }); s.end(); }); });
beforeAll(async () => {
  store = new Store(dir); studio = new Studio(store, base); studio.renderer = { start: () => {}, stop: (w, id) => { const { id: _i, version: _v, updatedAt: _u, ...d } = store.get<Render>(w, 'render', id)!; store.put<Render>(w, 'render', id, { ...d, status: 'stopped' }); }, close: async () => {}, has3d: true };
  ws = store.createWorkspace('A'); a = store.createKey(ws, 'k').key; b = store.createKey(store.createWorkspace('B'), 'k').key; studio.saveBrand(ws, PLUGMYSITE); app = api(studio, join(dir, 'none')); await new Promise<void>((ok) => hook.listen(0, '127.0.0.1', ok));
});
afterAll(() => { hook.close(); store.db.close(); rmSync(dir, { recursive: true }); });
const req = async (path: string, method = 'GET', body?: unknown, key = a) => { const r = await app.request(`${base}/api${path}`, { method, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, body: (await r.json()) as any }; };
const beat = async (n = 4) => { for (let k = 0; k < n; k++) { await studio.autopilot.beat(new Date(2026, 11, 25, 12)); await new Promise((r) => setTimeout(r, 5)); } };
const ASK = { size: 'growing', solutions: ['dashboard', 'crm'], formats: ['reel', 'linkedin'], channels: ['instagram', 'linkedin'] };
describe('a run', () => {
  it('goes from an idea to videos on the calendar, stopping once for the owner', async () => {
    await req('/hook', 'PUT', { url: `http://127.0.0.1:${(hook.address() as { port: number }).port}/in` }); const { body: r } = await req('/runs', 'POST', ASK); await beat(); finish(); await beat();
    let now = (await req(`/runs/${r.id}`)).body; expect([now.status, now.step]).toEqual(['review', 'approve']); expect(now.board.files).toHaveLength(1); expect(now.videos).toHaveLength(0); expect((await req('/home')).body.waiting).toHaveLength(1);
    expect((await req(`/runs/${r.id}/approve`, 'POST', {}, b)).status).toBe(404); expect((await req(`/runs/${r.id}/approve`, 'POST', {})).status).toBe(200); await beat(); now = (await req(`/runs/${r.id}`)).body; expect(now.videos.map((v: Render) => [v.format, v.quality, v.look])).toEqual([['reel', '4k', 'immersive'], ['linkedin', '4k', 'immersive']]);
    await beat(); expect((await req(`/runs/${r.id}`)).body.videos).toHaveLength(2); finish(); await beat(); now = (await req(`/runs/${r.id}`)).body; expect(now.status).toBe('done'); expect(now.posts.length).toBeGreaterThan(3); expect(now.posts.every((p: { status: string; date: string }) => p.status === 'planned' && p.date > new Date().toISOString().slice(0, 10))).toBe(true); expect(Object.keys(now.log)).toHaveLength(7);
    await new Promise((ok) => setTimeout(ok, 60)); expect(got.map((g) => g.event)).toEqual(['run.review', 'run.done']); const secret = studio.hooks.get(ws)!.secret; expect(got[1]!.sig).toBe(`sha256=${createHmac('sha256', secret).update(got[1]!.raw).digest('hex')}`);
    const link = JSON.parse(got[1]!.raw).videos[0].url as string; expect((await app.request(link)).status).toBe(200); expect((await app.request(link.replace(/sig=.*/, 'sig=x'))).status).toBe(404); expect((await app.request(link.replace('film.mp4', 'cover.jpg'))).status).toBe(404); expect((await req(`/runs/${r.id}/approve`, 'POST', {})).status).toBe(409);
  });
  it('reports a failed step and can try it again', async () => { const { body: r } = await req('/runs', 'POST', { ...ASK, formats: ['reel'], review: false }); await beat(); outcome = 'failed'; finish(); await beat(); expect((await req(`/runs/${r.id}`)).body).toMatchObject({ status: 'failed', step: 'storyboard' }); outcome = 'done'; await req(`/runs/${r.id}/retry`, 'POST', {}); await beat(); finish(); await beat(); finish(); await beat(); expect((await req(`/runs/${r.id}`)).body.status).toBe('done'); });
  it('stops, and draws a new storyboard after the script changed', async () => {
    const { body: r } = await req('/runs', 'POST', { ...ASK, formats: ['reel'] }); await beat(); await req(`/runs/${r.id}/stop`, 'POST', {}); await beat(); let now = (await req(`/runs/${r.id}`)).body; expect([now.status, now.board.status]).toEqual(['stopped', 'stopped']); await req(`/runs/${r.id}/retry`, 'POST', {}); await beat(); finish(); await beat();
    const { film } = (await req(`/films/${(await req(`/runs/${r.id}`)).body.filmId}`)).body; film.scenes[0].headline = 'Trusted by 5000 customers'; const { id, updatedAt: _u, ...data } = film; await req(`/films/${id}`, 'PUT', data); expect((await req(`/runs/${r.id}`)).body.changed).toBe(true);
    await req(`/runs/${r.id}/redo`, 'POST', {}); await beat(); now = (await req(`/runs/${r.id}`)).body; expect([now.status, now.step]).toEqual(['review', 'check']); expect(now.fixes[0]).toContain('5000 customers'); expect((await req(`/runs/${r.id}/approve`, 'POST', {})).status).toBe(400);
  });
  it('refuses what it cannot make', async () => { expect((await req('/runs', 'POST', { ...ASK, solutions: ['nope'] })).status).toBe(400); expect((await req('/runs', 'POST', { ...ASK, formats: ['nope'] })).status).toBe(400); expect((await req('/runs', 'POST', ASK, b)).status).toBe(400); });
});
describe('blueprints', () => {
  it('ships the approved film, clean and in the original order', () => { const f = fromBlueprint(EVERY_SIZE, brand, 'x', ['reel']), t = tidyFilm(f, brand); expect(f.scenes).toHaveLength(12); expect(t.left).toEqual([]); expect(t.changed).toEqual([]); });
  it('saves a run, moves to another workspace without files, and makes the same film', async () => {
    const run = (await req('/runs')).body.runs.find((r: { status: string }) => r.status === 'done'), saved = (await req(`/runs/${run.id}/blueprint`, 'POST', { name: 'Keep' })).body; expect(saved.name).toBe('Keep'); expect(JSON.stringify(saved)).not.toContain(run.filmId);
    const file = await (await app.request(`${base}/api/blueprints/${saved.id}/blueprint.json`, { headers: { authorization: `Bearer ${a}` } })).json(); await req('/brand', 'PUT', { name: 'Other', website: 'https://other.example' }, b); const there = (await req('/blueprints', 'POST', file, b)).body; expect((await req('/blueprints', 'POST', { name: 'x' }, b)).status).toBe(400); expect((await req(`/blueprints/${saved.id}`, 'GET', undefined, b)).status).toBe(404);
    const again = (await req('/runs', 'POST', { ...ASK, blueprint: saved.id })).body; await beat(); expect((await req(`/runs/${again.id}`)).body.scenes.map((s: { headline: string }) => s.headline)).toEqual(there.film.scenes.map((s: { headline: string }) => s.headline)); expect((await req('/runs', 'POST', { ...ASK, blueprint: 'nope' })).status).toBe(404); await req(`/runs/${again.id}/stop`, 'POST', {});
  });
  it('puts in the company pictures', () => { const f = fromBlueprint(EVERY_SIZE, { ...brand, screens: { site: 'S', app: 'D', note: '' } }, 'x', ['reel']); expect(f.scenes.flatMap((s) => s.assets)).toEqual(['S', 'D']); });
});
describe('weekly runs', () => {
  it('starts once in its slot, moves through topics, and waits a week after being turned on', async () => {
    const w = { on: true, weekday: 1, hour: 6, topics: STARTER_TOPICS.slice(0, 2), make: { look: 'motion' } }, count = () => studio.autopilot.list(ws).filter((r) => r.by === 'weekly').length, at = (d: number, h = 7) => studio.autopilot.beat(new Date(2027, 0, d, h));
    studio.autopilot.saveWeekly(ws, w, new Date(2027, 0, 1)); await at(3); expect(count()).toBe(0); await at(4, 5); expect(count()).toBe(0); await at(4); await at(4, 9); await at(6); expect(count()).toBe(1); await at(12); expect(count()).toBe(2);
    expect(studio.autopilot.list(ws).filter((r) => r.by === 'weekly').map((r) => r.ask.solutions[0]).sort()).toEqual(['dashboard', 'website']); studio.autopilot.saveWeekly(ws, { ...w, on: false }); await at(19); expect(count()).toBe(2);
  });
});
describe('messages to other tools', () => {
  it('keeps a shared server away from private addresses', () => { const shared = new Studio(store, 'https://studio.example.com'); for (const u of ['http://localhost:5678/x', 'http://10.0.0.4/x', 'http://[::1]/x', 'ftp://x.com', 'nope']) expect(() => shared.hooks.save(ws, u), u).toThrow(); expect(shared.hooks.save(ws, 'https://example.com/in')?.url).toBe('https://example.com/in'); });
});
