import { readFileSync } from 'node:fs';
import { beforeEach, expect, test, vi } from 'vitest';

let kept: Record<string, string> = {};
beforeEach(() => { kept = {}; vi.resetModules(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } }); });
const known = async (access?: object) => { if (access) kept['filmdesk.access'] = JSON.stringify(access); return (await import('../web/src/trial.ts')).known(); };

test('only someone who was in the studio sees its menu while it opens', async () => {
  expect(await known()).toBe(false);
  expect(await known({ started: 1, signin: 'https://x' })).toBe(false);
  expect(await known({ started: 1, signin: 'https://x', pass: 'p' })).toBe(true);
  expect(await known({ started: 1 })).toBe(true);
});
test('the words for search engines are never the first thing on screen', () => {
  expect(readFileSync('scripts/site.ts', 'utf8')).toContain('class="boot-words"');
  expect(readFileSync('web/studio.html', 'utf8')).toContain('.boot-words{position:absolute');
});
