import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NoObjectGeneratedError } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { writeFilm } from '../src/ai/write.ts';
import { envChoice } from '../src/ai/provider.ts';
import { Brand, Brief } from '../src/core/schema.ts';
import { api } from '../src/server/api.ts';
import { Store } from '../src/server/db.ts';
import { Studio } from '../src/server/service.ts';

const base = 'http://localhost:4310', dir = mkdtempSync(join(tmpdir(), 'studio-')); let store: Store, app: ReturnType<typeof api>, a = '', b = '', wsA = '';
beforeAll(() => { store = new Store(dir); wsA = store.createWorkspace('A'); a = store.createKey(wsA, 'k').key; b = store.createKey(store.createWorkspace('B'), 'k').key; app = api(new Studio(store, base), join(dir, 'none')); });
afterAll(() => { store.db.close(); rmSync(dir, { recursive: true }); });
const req = (path: string, key = a, method = 'GET', body?: unknown, headers = {}) => app.request(`${base}${path}`, { method, headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
const json = async (r: Response | Promise<Response>) => (await r).json();
const brand = { name: 'Bright Air', what: 'AC repair, heat pumps, duct cleaning', industry: 'hvac', action: 'Book a visit' };

describe('api', () => {
  it('needs a key, and keeps workspaces apart', async () => {
    expect((await req('/api/films', '')).status).toBe(401); expect((await req('/api/films', 'ps_wrong')).status).toBe(401);
    await req('/api/brand', a, 'PUT', brand); const { film } = await json(req('/api/films', a, 'POST', { structure: 'faq' }));
    expect((await req(`/api/films/${film.id}`)).status).toBe(200); expect((await req(`/api/films/${film.id}`, b)).status).toBe(404); expect(await json(req('/api/films', b))).toEqual([]);
    expect((await req('/api/posts', b, 'POST', { title: 'x', channel: 'tiktok', date: '2026-01-01', filmId: film.id })).status).toBe(404);
  });
  it('keeps posts worth answering per workspace, and only once each', async () => {
    const url = 'https://x.com/a/status/12345'; const s = await json(req('/api/spots', a, 'POST', { url, said: 'Anyone know a good AC person?' })); expect(s.state).toBe('todo');
    expect((await req('/api/spots', a, 'POST', { url })).status).toBe(409); expect((await req(`/api/spots/${s.id}`, a, 'PUT', { url, state: 'sent', sent: '2026-12-26' })).status).toBe(200);
    expect((await json(req('/api/reach', a))).spots).toHaveLength(1); expect((await json(req('/api/reach', b))).spots).toEqual([]); expect((await req(`/api/spots/${s.id}`, b, 'DELETE')).status).toBe(404);
    expect((await req('/api/spots', a, 'POST', { url: 'javascript:alert(1)' })).status).toBe(400); expect((await req(`/api/spots/${s.id}`, a, 'DELETE')).status).toBe(200);
  });
  it('stops one edit from silently replacing another', async () => { const { film } = await json(req('/api/films', a, 'POST', { structure: 'offer' })), { id, updatedAt: _, ...d } = film; expect((await req(`/api/films/${id}`, a, 'PUT', d)).status).toBe(200); expect((await req(`/api/films/${id}`, a, 'PUT', d)).status).toBe(409); });
  it('signs in with a cookie and refuses writes from other sites', async () => {
    const r = await req('/api/login', '', 'POST', { key: a }), cookie = r.headers.get('set-cookie')!; expect(cookie).toMatch(/HttpOnly/); expect(cookie).toMatch(/SameSite=Strict/); const c = { cookie: cookie.split(';')[0]! };
    expect((await req('/api/brand', '', 'GET', undefined, c)).status).toBe(200);
    expect((await app.request(`${base}/api/logout`, { method: 'POST', headers: { ...c, origin: 'https://evil.example', 'content-type': 'text/plain' }, body: 'x' })).status).toBeGreaterThanOrEqual(400);
  });
  it('counts clicks on tracked links, but not from bots', async () => {
    const p = await json(req('/api/posts', a, 'POST', { title: 'Tune-up', channel: 'instagram', date: '2026-01-01', destination: 'https://example.com/book?x=1' })), path = new URL(p.link).pathname;
    const go = (ua: string) => app.request(base + path, { headers: { 'user-agent': ua } }); const r = await go('Mozilla/5.0 iPhone'); expect(r.status).toBe(302); expect(r.headers.get('location')).toBe('https://example.com/book?x=1&utm_source=instagram&utm_medium=video&utm_campaign=tune-up'); await go('facebookexternalhit/1.1');
    expect((await json(req('/api/posts'))).find((x: { id: string }) => x.id === p.id).clicks).toBe(1);
    expect((await req('/api/posts', a, 'POST', { title: 'x', channel: 'tiktok', date: '2026-01-01', destination: 'javascript:alert(1)' })).status).toBe(400);
  });
  it('accepts real pictures only', async () => { const up = (x: Uint8Array<ArrayBuffer>) => app.request(`${base}/api/assets?name=a.png`, { method: 'POST', headers: { authorization: `Bearer ${a}`, 'content-type': 'application/octet-stream' }, body: x }); expect((await up(new TextEncoder().encode('<svg onload=alert(1)></svg>'))).status).toBe(400); expect((await up(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0, 0]))).status).toBe(200); });
  it('never sends an AI key back', async () => { await req('/api/ai', a, 'PUT', { provider: 'openai', model: 'm', key: 'sk-secret-value' }); expect(JSON.stringify(await json(req('/api/ai')))).not.toContain('sk-secret'); expect(JSON.stringify(store.db.prepare('SELECT data FROM docs').all())).not.toContain('sk-secret'); await req('/api/ai', a, 'DELETE'); });
  it('will not lock the owner out', async () => { const [k] = store.keys(wsA); expect((await req(`/api/keys/${k!.id}`, a, 'DELETE')).status).toBe(400); });
  it('blocks key guessing after a dozen tries', async () => { const x = api(new Studio(store, base)); let last = 0; for (let i = 0; i < 14; i++) last = (await x.request(`${base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"key":"ps_no"}' })).status; expect(last).toBe(429); });
});
describe('assistants', () => {
  const rpc = (key: string, method: string, params: object) => app.request(`${base}/mcp`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  it('lists tools and runs them inside the right workspace', async () => {
    expect((await json(rpc(a, 'tools/list', {}))).result.tools.length).toBeGreaterThan(15); const mine = await json(rpc(a, 'tools/call', { name: 'list_films', arguments: {} })), other = await json(rpc(b, 'tools/call', { name: 'list_films', arguments: {} }));
    expect(JSON.parse(mine.result.content[0].text).length).toBeGreaterThan(0); expect(JSON.parse(other.result.content[0].text)).toEqual([]); const bad = await json(rpc(b, 'tools/call', { name: 'create_film', arguments: { structure: 'faq' } })); expect(bad.result.isError).toBe(true); expect(bad.result.content[0].text).toMatch(/brand/);
  });
  it('connects with OAuth, once per code and only with the right proof', async () => {
    const no = await app.request(`${base}/mcp`, { method: 'POST' }); expect(no.status).toBe(401); expect(no.headers.get('www-authenticate')).toContain('oauth-protected-resource');
    const redirect_uri = 'https://claude.ai/api/mcp/auth_callback', reg = await json(app.request(`${base}/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: '<b>Claude', redirect_uris: [redirect_uri] }) }));
    const verifier = randomBytes(32).toString('base64url'), ask = { client_id: reg.client_id, redirect_uri, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', response_type: 'code', state: 'z' };
    const page = await app.request(`${base}/oauth/authorize?${new URLSearchParams(ask)}`); expect(await page.text()).toContain('&lt;b&gt;Claude'); expect((await app.request(`${base}/oauth/authorize?${new URLSearchParams({ ...ask, redirect_uri: 'https://evil.example/' })}`)).status).toBe(400);
    const send = (key: string) => app.request(`${base}/oauth/authorize`, { method: 'POST', headers: { origin: base, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...ask, key }) }); expect((await send('ps_bad')).status).toBe(401);
    const code = async () => new URL((await send(a)).headers.get('location')!).searchParams.get('code')!, token = (c: string, v: string) => app.request(`${base}/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code: c, code_verifier: v, client_id: reg.client_id, redirect_uri }) });
    expect((await token(await code(), 'wrong')).status).toBe(400); const good = await code(), t = await json(token(good, verifier)); expect((await rpc(t.access_token, 'tools/list', {})).status).toBe(200); expect((await token(good, verifier)).status).toBe(400);
  });
});
describe('ai writing', () => {
  const b = Brand.parse(brand), line = { headline: 'Cool air *today*', sub: '', voice: 'Cool air today.', visual: 'words', items: [], tone: 'dark' };
  const model = (texts: string[]) => { let i = 0; return new MockLanguageModelV4({ doGenerate: async () => ({ content: [{ type: 'text', text: texts[Math.min(i++, texts.length - 1)]! }], finishReason: { unified: 'stop', raw: 'stop' }, usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } }, warnings: [] }) }); };
  const good = JSON.stringify({ scenes: [line], hooks: ['x'.repeat(300)], caption: 'c', hashtags: ['#air care'] });
  it('keeps the story whole when a model returns too few scenes, and trims what is too long', async () => { const f = await writeFilm(model([good]), b, Brief.parse({ structure: 'faq' })); expect(f.scenes.length).toBe(4); expect(f.scenes[0]!.headline).toBe('Cool air *today*'); expect(f.hooks[0]!.length).toBeLessThanOrEqual(140); expect(f.hashtags).toEqual(['aircare']); });
  it('retries one bad answer, then explains', async () => { expect((await writeFilm(model(['nope', good]), b, Brief.parse({ structure: 'faq' }))).scenes.length).toBe(4); await expect(writeFilm(model(['nope']), b, Brief.parse({}))).rejects.toThrow(/usable script/); expect(NoObjectGeneratedError).toBeDefined(); });
  it('picks a model from the environment', () => { expect(envChoice({})).toBeNull(); expect(envChoice({ ANTHROPIC_API_KEY: 'k' })?.model).toBe('claude-opus-5-6'); expect(envChoice({ OPENAI_API_KEY: 'k', AI_MODEL: 'openai/some-model' })?.model).toBe('some-model'); expect(envChoice({ AI_BASE_URL: 'http://localhost:11434/v1', AI_MODEL: 'llama' })?.provider).toBe('custom'); });
});
