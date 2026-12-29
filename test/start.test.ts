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
test('a sign-in link this browser did not ask for is used only after a yes', async () => {
  const pass = `FDP.${btoa(JSON.stringify({ v: 1, e: 'someone@example.com', k: 'paid', exp: Date.now() + 1e9 })).replaceAll('=', '')}.${'a'.repeat(43)}`;
  for (const [yes, signing, taken, asks] of [[false, '', false, 1], [true, '', true, 1], [false, '1', true, 0]] as const) {
    kept = { 'filmdesk.access': JSON.stringify({ started: 1 }) }; vi.resetModules(); const visit: Record<string, string> = signing ? { 'signing-in': signing, back: '#films/one' } : {}, said: string[] = [];
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => visit[k] ?? null, removeItem: (k: string) => { delete visit[k]; } }); vi.stubGlobal('confirm', (t: string) => { said.push(t); return yes; });
    let at = ''; vi.stubGlobal('history', { replaceState: (_: null, __: string, to: string) => { at = to; } }); vi.stubGlobal('location', { hash: `#pass=${pass}`, pathname: '/studio', search: '' }); vi.stubGlobal('fetch', async () => Promise.reject(new Error()));
    const t = await import('../web/src/trial.ts'); await t.arrive();
    expect(t.proof().pass).toBe(taken ? pass : ''); expect(said).toEqual(asks ? ['Open the studio as someone@example.com?'] : []); expect(at).toBe(signing ? '/studio#films/one' : '/studio');
  }
});
test('someone whose studio is already open under the same email is not asked again', async () => {
  const exp = Date.now() + 1e9, pass = (e: string, sign: string) => `FDP.${btoa(JSON.stringify({ v: 1, e, k: 'trial', exp })).replaceAll('=', '')}.${sign.repeat(43)}`;
  for (const [who, asks] of [['me@example.com', 0], ['someone@example.com', 1]] as const) {
    kept = { 'filmdesk.access': JSON.stringify({ started: 1, signin: 'https://x', pass: pass('me@example.com', 'a'), kind: 'trial', until: 1 }) }; vi.resetModules(); const said: string[] = [];
    vi.stubGlobal('sessionStorage', { getItem: () => null, removeItem: () => {} }); vi.stubGlobal('confirm', (t: string) => { said.push(t); return false; });
    vi.stubGlobal('history', { replaceState: () => {} }); vi.stubGlobal('location', { hash: `#pass=${pass(who, 'b')}`, pathname: '/studio', search: '' }); vi.stubGlobal('fetch', async () => Promise.reject(new Error()));
    const t = await import('../web/src/trial.ts'); await t.arrive();
    expect(said.length, who).toBe(asks); expect(t.proof().pass).toBe(pass('me@example.com', asks ? 'a' : 'b'));
  }
});
