import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { LANDINGS, landingPages } from '../scripts/landing.ts';
import { extraPages, head } from '../scripts/pages.ts';
import { FAQ } from '../src/core/faq.ts';

test('search engines and assistants get the answers, the map of pages and permission to read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pages-')); extraPages(dir);
  const llms = readFileSync(join(dir, 'llms.txt'), 'utf8');
  for (const [q, a] of FAQ) { expect(llms).toContain(q); expect(head('/', 'Filmdesk')).toContain(JSON.stringify(a)); }
  expect(readFileSync(join(dir, 'robots.txt'), 'utf8')).toContain('Allow: /');
});

test('every page people search for can be read whole, and only useful pages are on the map', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pages-')); extraPages(dir); landingPages(dir); const map = readFileSync(join(dir, 'sitemap.xml'), 'utf8'); expect(map).not.toMatch(/privacy|terms/);
  for (const l of LANDINGS) {
    const html = readFileSync(join(dir, `${l.path}.html`), 'utf8'); expect(l.title.length, l.path).toBeLessThanOrEqual(60); expect(l.description.length, l.path).toBeLessThanOrEqual(160); expect(map).toContain(`/${l.path}<`);
    expect(html).toContain(`<link rel="canonical" href="https://getfilmdesk.com/${l.path}">`); expect(html).not.toContain('noindex'); expect(html.match(/<h1>/g)).toHaveLength(1);
    for (const m of html.matchAll(/(?:src|poster)="(\/films[^"]+)"/g)) expect(existsSync(join(import.meta.dirname, '../web/public', m[1]!)), m[1]).toBe(true);
  }
});
