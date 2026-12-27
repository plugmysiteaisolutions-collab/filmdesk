import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { extraPages, head, INDEXNOW } from '../scripts/pages.ts';
import { filmsOf, guideHtml, GUIDES } from '../scripts/guides.ts';
import { existsSync } from 'node:fs';
import { GUIDE_LINKS, TRADE_LINKS } from '../src/core/guides.ts';
import { FAQ } from '../src/core/faq.ts';
import { PACKAGES } from '../src/core/shop.ts';
import { PRICE } from '../src/site/ticket.ts';

test('search engines and assistants get the answers, the map of pages and permission to read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pages-')); extraPages(dir);
  const llms = readFileSync(join(dir, 'llms.txt'), 'utf8');
  for (const [q, a] of FAQ) { expect(llms).toContain(q); expect(head('/', 'GetFilmdesk')).toContain(JSON.stringify(a)); }
  expect(readFileSync(join(dir, 'robots.txt'), 'utf8')).toContain('Allow: /');
});

test('every page for search engines is linked, has its own words, and points at files that exist', () => {
  const paths = GUIDES.map((g) => g.path), real = new Set(['/', '/studio', '/desk', '/privacy', '/terms', ...paths]); expect([...GUIDE_LINKS, ...TRADE_LINKS].map(([p]) => p).sort()).toEqual([...paths].sort());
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

test('the prices search engines read are the prices people pay', () => {
  const said = FAQ.find(([q]) => q.startsWith('How much'))![1], tags = head('/', 'GetFilmdesk'), sold = PACKAGES.filter((p) => !p.from).map((p) => p.price);
  expect(said).toContain(`${PRICE}, paid once`); for (const p of sold) expect(said).toContain(`$${p.toLocaleString('en-US')}`); for (const p of [PRICE.slice(1), 149]) expect(tags).toContain(`"price":"${p}"`);
});
test('every page has its own picture for shared links, and it exists', () => {
  for (const p of ['/', '/studio', ...GUIDES.map((g) => g.path)]) { const url = /og:image" content="https:\/\/getfilmdesk\.com(\/share\/[\w-]+\.jpg)\?v=[0-9a-f]{8}"/.exec(head(p, 'x'))?.[1]; expect(url, p).toBeTruthy(); expect(existsSync(join(import.meta.dirname, '../web/public', url!)), url).toBe(true); }
});
test('every search page shows its films, plays them in place and carries the same bottom links', () => {
  for (const g of GUIDES) { const html = guideHtml(g); for (const f of g.films ?? []) expect(html, g.path).toContain(`href="/films/${f.file}.mp4`); expect(html, g.path).toContain('src="/pages.js"'); for (const [p] of [...GUIDE_LINKS, ...TRADE_LINKS]) expect(html.slice(html.indexOf('<footer')), `${g.path} -> ${p}`).toContain(`href="${p}"`); }
});
