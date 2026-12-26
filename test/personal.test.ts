import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { api } from '../src/server/api.ts';
import { Store } from '../src/server/db.ts';
import { Personal } from '../src/server/personal.ts';
import { Studio } from '../src/server/service.ts';

const base = 'http://localhost:4310', dir = mkdtempSync(join(tmpdir(), 'personal-'));
let store: Store, app: ReturnType<typeof api>, personal: Personal, mine = '', other = '';
beforeAll(() => {
  store = new Store(dir); mine = store.createKey(store.createWorkspace('Me'), 'k').key; other = store.createKey(store.createWorkspace('Them'), 'k').key;
  personal = new Personal(join(dir, 'personal'));
  writeFileSync(join(dir, 'personal', 'pipelines.json'), JSON.stringify([{ id: 'p', name: 'P', steps: [{ name: 'make', run: 'echo hi > "$RUN_DIR/out.txt" && cat "$RUN_DIR/out.txt"' }, { name: 'ok', approve: 'Look first' }, { name: 'fail', run: 'exit 3' }] }]));
  app = api(new Studio(store, base), join(dir, 'none'), personal);
});
afterAll(() => { personal.close(); store.db.close(); rmSync(dir, { recursive: true }); });
const req = (path: string, key = mine, method = 'GET', body?: unknown, headers = {}) => app.request(`${base}${path}`, { method, headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
const until = async (status: string) => { for (let i = 0; i < 100; i++) { const r = personal.view().runs[0]!; if (r.status === status) return r; await new Promise((f) => setTimeout(f, 50)); } throw new Error(`never ${status}`); };

describe('personal automation', () => {
  it('is only for the first workspace on this computer', async () => {
    expect((await req('/api/personal', other)).status).toBe(404);
    expect((await req('/api/personal', mine, 'GET', undefined, { 'x-forwarded-for': '8.8.8.8' })).status).toBe(404);
    expect((await app.request('https://example.com/api/personal', { headers: { authorization: `Bearer ${mine}` } })).status).toBe(404);
    expect((await req('/api/personal')).status).toBe(200);
  });
  it('runs, waits for an OK, and stops on a failed step', async () => {
    expect((await req('/api/personal/p/run', mine, 'POST', {})).status).toBe(200);
    const waiting = await until('waiting');
    expect(waiting.log).toContain('hi');
    expect((await req(`/api/personal/runs/${waiting.id}/approve`, mine, 'POST', { step: 0 })).status).toBe(400);
    expect((await req(`/api/personal/runs/${waiting.id}/approve`, mine, 'POST', { step: 1 })).status).toBe(200);
    expect((await until('failed')).step).toBe(2);
  });
});
