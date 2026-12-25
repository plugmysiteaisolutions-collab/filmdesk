import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { draftCampaign, CampaignAsk } from '../src/core/campaign.ts';
import { assess, Client, draftGrowthPlan, pipeline, planTotals, questionsFor, type Deal } from '../src/core/growth.ts';
import { PLUGMYSITE } from '../src/core/plugmysite.ts';
import { Brand } from '../src/core/schema.ts';
import { AREAS, QUESTIONS, type Size, SIZES, SOLUTIONS, solution } from '../src/core/solutions.ts';
import { flights } from '../src/render/flights.ts';
import { api } from '../src/server/api.ts';
import { Store } from '../src/server/db.ts';
import { Studio } from '../src/server/service.ts';

const brand = Brand.parse(PLUGMYSITE), sizes = Object.keys(SIZES) as Size[], of = (x: object) => ({ ...Client.parse({ name: 'Oak & Pine', ...x }), id: 'c1' });
describe('growth plans', () => {
  it('has a catalog that points only at things that exist', () => { expect(new Set(SOLUTIONS.map((s) => s.id)).size).toBe(SOLUTIONS.length); for (const q of QUESTIONS) { for (const f of q.fixes) expect(solution(f), f).toBeTruthy(); for (const z of q.sizes ?? sizes) expect(q.fixes.some((f) => solution(f)!.sizes.includes(z)), `${q.id} ${z}`).toBe(true); } for (const s of SOLUTIONS) if (s.needs) expect(solution(s.needs)).toBeTruthy(); });
  it('only recommends what fits the size, once, with a reason', () => { for (const size of sizes) { const p = draftGrowthPlan(of({ size, answers: Object.fromEntries(questionsFor(size).map((q) => [q.id, 'no'])) }), brand), items = p.phases.flatMap((x) => x.items); expect(items.length).toBeGreaterThan(3); expect(items.length).toBeLessThanOrEqual(10); expect(new Set(items.map((i) => i.solution)).size).toBe(items.length); for (const i of items) { expect(solution(i.solution)!.sizes).toContain(size); expect(i.why).not.toBe(''); } } });
  it('starts with what the client cares about', () => { const p = draftGrowthPlan(of({ answers: { site: 'no', repeat: 'no', cards: 'no' }, focus: ['grow'] }), brand); expect(AREAS[solution(p.phases[0]!.items[0]!.solution)!.area].name).toBe('Keep and grow'); });
  it('gives no score where nothing was answered', () => { const a = assess(of({ answers: { site: 'yes' } })); expect(a.areas.find((x) => x.id === 'found')!.score).toBe(100); expect(a.areas.find((x) => x.id === 'paid')!.score).toBeNull(); });
  it('adds up prices and counts what is still open', () => { expect(planTotals({ phases: [{ name: 'a', goal: '', items: [{ solution: '', name: 'x', what: '', why: '', once: 100, monthly: 5.99, free: false, days: null }, { solution: '', name: 'y', what: '', why: '', once: null, monthly: null, free: false, days: null }, { solution: '', name: 'z', what: '', why: '', once: null, monthly: null, free: true, days: null }] }] })).toEqual({ items: 3, once: 100, monthly: 5.99, open: 1 }); });
  it('shows a win rate only after five closed clients', () => { const d = (stage: string): Deal => ({ ...of({ stage }), updatedAt: '', plan: null }); expect(pipeline([d('won'), d('lost')], '2026-01-01').winRate).toBeNull(); expect(pipeline([d('won'), d('won'), d('lost'), d('lost'), d('lost'), d('new')], '2026-01-01').winRate).toBeCloseTo(0.4); });
  it('writes a complete campaign for every size', () => { for (const size of sizes) { const c = draftCampaign(brand, CampaignAsk.parse({ size, solutions: SOLUTIONS.filter((s) => s.sizes.includes(size)).slice(0, 4).map((s) => s.id) })); expect(c.emails).toHaveLength(3); expect(JSON.stringify(c)).not.toMatch(/undefined|null/); expect(c.page.intro).toContain(solution(c.ask.solutions[0]!)!.name); } });
  it('lets every flying piece finish inside its scene', () => { for (let i = 0; i < 12; i++) for (const s of [2, 4, 5.5]) for (const f of flights(i, s)) expect(f[5] + f[6]).toBeLessThanOrEqual(s + 0.01); });
});

const base = 'http://localhost:4310', dir = mkdtempSync(join(tmpdir(), 'growth-')); let store: Store, app: ReturnType<typeof api>, a = '', b = '';
beforeAll(() => { store = new Store(dir); const studio = new Studio(store, base), ws = store.createWorkspace('A'); a = store.createKey(ws, 'k').key; b = store.createKey(store.createWorkspace('B'), 'k').key; studio.saveBrand(ws, { ...PLUGMYSITE, name: 'Plug <b>' }); app = api(studio, join(dir, 'none')); });
afterAll(() => { store.db.close(); rmSync(dir, { recursive: true }); });
const req = (path: string, method = 'GET', body?: unknown, key = a) => app.request(`${base}/api${path}`, { method, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), json = async (r: Response | Promise<Response>) => (await r).json();
const send = (path: string, form: Record<string, string>, origin = base) => app.request(path, { method: 'POST', headers: { origin, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() });
describe('customer pages', () => {
  it('shares a plan, records the acceptance and locks it', async () => {
    const { client } = await json(req('/clients', 'POST', { name: '<script>x</script>', size: 'enterprise', answers: { fit: 'no', cards: 'no' } })), at = `/clients/${client.id}`;
    await req(`${at}/plan/draft`, 'POST', {}); const { link } = await json(req(`${at}/plan/share`, 'POST', {})); expect((await json(req(at))).client.stage).toBe('planned');
    const page = await (await app.request(link)).text(); expect(page).toContain('Custom software'); expect(page).not.toContain('<script>x'); expect(page).not.toContain('Plug <b>'); const revision = /name="revision" value="(\d+)"/.exec(page)![1]!;
    await app.request(link); expect((await send(link, { name: 'Ana Ruiz', revision }, 'https://evil.example')).status).toBe(403); expect((await send(link, { name: '', revision })).status).toBe(400); expect((await json(req(at))).plan.status).toBe('shared');
    expect((await send(link, { name: 'Ana Ruiz', revision })).status).toBe(303); const got = await json(req(at)); expect([got.plan.status, got.plan.acceptedBy]).toEqual(['accepted', 'Ana Ruiz']);
    expect((await req(`${at}/plan`, 'PUT', got.plan)).status).toBe(409); expect((await req(`${at}/plan/draft`, 'POST', {})).status).toBe(409); expect((await req(at, 'GET', undefined, b)).status).toBe(404);
  });
  it('refuses an acceptance when the plan changed after it was opened', async () => { const { client } = await json(req('/clients', 'POST', { name: 'Oak' })), at = `/clients/${client.id}`; const { plan } = await json(req(`${at}/plan/draft`, 'POST', {})); const { link } = await json(req(`${at}/plan/share`, 'POST', {})), revision = /name="revision" value="(\d+)"/.exec(await (await app.request(link)).text())![1]!; await req(`${at}/plan`, 'PUT', { ...plan, terms: 'New terms' }); const r = await send(link, { name: 'Ana Ruiz', revision }); expect(r.status).toBe(400); expect(await r.text()).toContain('changed since'); await req(`${at}/plan/unshare`, 'POST', {}); expect((await app.request(link)).status).toBe(404); });
  it('turns a growth check into a client, and closes when turned off', async () => {
    const { link } = await json(req('/check', 'PUT', { on: true })); expect(await (await app.request(link)).text()).toContain('Enterprise'); const answers = Object.fromEntries(questionsFor('small').map((q) => [`q_${q.id}`, 'no']));
    expect((await send(link, { size: 'small', name: 'Bay Bakery', contact: 'Lee', email: 'bad', industry: 'restaurant', ...answers })).status).toBe(400);
    const r = await send(link, { size: 'small', name: 'Bay Bakery', contact: 'Lee', email: 'lee@example.com', industry: 'restaurant', stage: 'won', notes: 'x', ...answers }); expect(r.status).toBe(200); const c = (await json(req('/pipeline'))).clients.find((x: Deal) => x.name === 'Bay Bakery'); expect([c.stage, c.source, c.notes, c.answers.site]).toEqual(['new', 'Growth check', '', 'no']);
    await req('/check', 'PUT', { on: false }); expect((await app.request(link)).status).toBe(404);
  });
  it('makes a film and calendar posts from a campaign', async () => { const { campaign } = await json(req('/campaigns', 'POST', { size: 'multi', solutions: ['integrations', 'kpi'] })), { filmId } = await json(req(`/campaigns/${campaign.id}/film`, 'POST', {})), { film, checks } = await json(req(`/films/${filmId}`)); expect([...new Set(film.scenes.map((s: { role: string }) => s.role))]).toEqual(['Hype', 'Credibility', 'Bold claim', 'Premise', 'Problem', 'Demo', 'Objections', 'Outro']); expect(checks.filter((x: { text: string }) => /not in your facts/.test(x.text))).toEqual([]); expect(await json(req(`/campaigns/${campaign.id}/schedule`, 'POST', { start: '2026-03-02', channel: 'linkedin' }))).toHaveLength(campaign.posts.length); expect((await json(req(`/campaigns/${campaign.id}/film`, 'POST', {}))).filmId).toBe(filmId); });
});
