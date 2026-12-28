import { readFileSync } from 'node:fs';
import { beforeEach, expect, test, vi } from 'vitest';

let kept: Record<string, string> = {};
beforeEach(() => { kept = {}; vi.resetModules(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } }); });
const start = async (access: object, plan: object | null = { signin: 'https://x' }) => {
  kept['filmdesk.access'] = JSON.stringify(access); const asked: string[] = [];
  vi.stubGlobal('location', { hash: '', pathname: '/studio', search: '' }); vi.stubGlobal('dispatchEvent', (e: Event) => !!asked.push(e.type));
  vi.stubGlobal('fetch', async (url: string) => (plan && url === '/api/plan' ? Response.json(plan) : Promise.reject(new Error())));
  const t = await import('../web/src/trial.ts'); return { t, asked, state: (await t.arrive()).state };
};

test('the studio opens for someone new, and asks them to sign up only when they make a video', async () => {
  const { t, asked, state } = await start({ started: 1 });
  expect(state).toBe('open'); expect(asked).toEqual([]);
  expect(t.needAccess).toThrow('Sign up free'); expect(asked).toEqual([t.ASK]);
});
test('it still opens for someone new when the site does not answer', async () => { expect((await start({ started: 1, signin: 'https://x' }, null)).state).toBe('open'); });
test('a trial that ended stays ended', async () => {
  const { t, asked, state } = await start({ started: 1, signin: 'https://x', kind: 'trial', until: 1, pass: 'old' });
  expect(state).toBe('over'); expect(t.needAccess).toThrow('trial has ended'); expect(asked).toEqual([]);
});
test('the words for search engines are never the first thing on screen', () => {
  expect(readFileSync('scripts/site.ts', 'utf8')).toContain('class="boot-words"');
  expect(readFileSync('web/studio.html', 'utf8')).toContain('.boot-words{position:absolute');
});
