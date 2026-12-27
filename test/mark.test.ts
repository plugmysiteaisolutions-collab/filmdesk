import { beforeEach, expect, test, vi } from 'vitest';

let kept: Record<string, string> = {}, team = false;
beforeEach(() => {
  kept = {}; team = false; vi.resetModules();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } });
  vi.stubGlobal('dispatchEvent', () => true);
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ admin: team })));
});
const DAY = 864e5, mark = async (access: object, film?: { site: string }) => { kept['filmdesk.access'] = JSON.stringify({ started: Date.now(), ...access }); return (await import('../web/src/local/mark.ts')).needMark(film); };

test('the free trial carries the mark, signed in or not', async () => {
  expect(await mark({})).toBe(true);
  expect(await mark({ signin: 'x', pass: 'p', kind: 'trial', until: Date.now() + DAY })).toBe(true);
});
test('paid access makes clean files, until it ends', async () => {
  expect(await mark({ kind: 'paid', until: Date.now() + DAY })).toBe(false);
  expect(await mark({ signin: 'x', pass: 'p', kind: 'paid', until: Date.now() + DAY })).toBe(false);
  expect(await mark({ kind: 'paid', until: Date.now() - DAY })).toBe(true);
});
test('a bought website ad is clean, also during the free week', async () => {
  expect(await mark({ ad: Date.now() + DAY })).toBe(false);
  expect(await mark({ ad: Date.now() - DAY })).toBe(true);
  expect(await mark({}, { site: 'https://example.com' })).toBe(false);
});
test('our own team makes clean files', async () => { team = true; expect(await mark({ signin: 'x', pass: 'p', kind: 'trial', until: Date.now() + DAY })).toBe(false); });
