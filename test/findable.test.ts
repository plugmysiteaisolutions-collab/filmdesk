import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { extraPages, head, INDEXNOW } from '../scripts/pages.ts';
import { filmsOf, guideHtml, GUIDES } from '../scripts/guides.ts';
import { existsSync } from 'node:fs';
import { GUIDE_LINKS, TRADE_LINKS } from '../src/core/guides.ts';
import { FAQ } from '../src/core/faq.ts';

test('search engines and assistants get the answers, the map of pages and permission to read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pages-')); extraPages(dir);
  const llms = readFileSync(join(dir, 'llms.txt'), 'utf8');
  for (const [q, a] of FAQ) { expect(llms).toContain(q); expect(head('/', 'GetFilmdesk')).toContain(JSON.stringify(a)); }
  expect(readFileSync(join(dir, 'robots.txt'), 'utf8')).toContain('Allow: /');
});

test('every page for search engines is linked, has its own words, and points at files that exist', () => {
  const paths = GUIDES.map((g) => g.path), real = new Set(['/', '/studio', '/privacy', '/terms', ...paths]); expect([...GUIDE_LINKS, ...TRADE_LINKS].map(([p]) => p).sort()).toEqual([...paths].sort());
  for (const k of ['title', 'about', 'h1', 'lead'] as const) expect(new Set(GUIDES.map((g) => g[k])).size, k).toBe(GUIDES.length);
  for (const g of GUIDES) {
    const html = guideHtml(g); expect(html).toContain(`<link rel="canonical" href="https://getfilmdesk.com${g.path}">`); expect(html).not.toContain('noindex'); const words = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length; expect(words, g.path).toBeGreaterThan(300); expect(html.match(/<h1/g)).toHaveLength(1); expect(html).not.toMatch(/undefined|NaN/); expect(`${g.title} | GetFilmdesk`.length, g.title).toBeLessThanOrEqual(65); expect(g.about.length, g.path).toBeLessThanOrEqual(160);
    for (const [, d] of html.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)) expect(() => JSON.parse(d!)).not.toThrow();
    for (const [, found] of html.matchAll(/(?:href|src|poster)="(\/[^"]*)"/g)) { const to = found!.split('?')[0]; expect(/\.\w+$/.test(to!) ? existsSync(join(import.meta.dirname, '../web/public', to!)) : real.has(to!.split('#')[0]!), `${g.path} -> ${to}`).toBe(true); }
  }
  const dir = mkdtempSync(join(tmpdir(), 'map-')); extraPages(dir, GUIDES.map((g) => ({ ...g, films: filmsOf(g) }))); const map = readFileSync(join(dir, 'sitemap.xml'), 'utf8'); expect(map).not.toMatch(/privacy|terms/); for (const p of ['/', '/studio', ...paths]) expect(map).toContain(`<loc>https://getfilmdesk.com${p}</loc>`);
});

test('the sitemap names every film that is on a page, once, and only films that exist', () => {
  const dir = mkdtempSync(join(tmpdir(), 'films-')); extraPages(dir, GUIDES.map((g) => ({ ...g, films: filmsOf(g) }))); const map = readFileSync(join(dir, 'sitemap.xml'), 'utf8');
  expect([...map.matchAll(/<video:video>/g)].length).toBe(GUIDES.reduce((n, g) => n + (g.films?.length ?? 0), 0));
  for (const [, at] of map.matchAll(/https:\/\/getfilmdesk\.com(\/films\/[^<]+)/g)) expect(existsSync(join(import.meta.dirname, '../web/public', at!)), at).toBe(true);
  expect(map).not.toMatch(/&(?!#\d+;)/); expect(readFileSync(join(dir, `${INDEXNOW}.txt`), 'utf8')).toBe(INDEXNOW);
});
