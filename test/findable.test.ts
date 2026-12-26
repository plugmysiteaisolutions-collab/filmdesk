import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { extraPages, head } from '../scripts/pages.ts';
import { FAQ } from '../src/core/faq.ts';

test('search engines and assistants get the answers, the map of pages and permission to read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pages-')); extraPages(dir);
  const llms = readFileSync(join(dir, 'llms.txt'), 'utf8');
  for (const [q, a] of FAQ) { expect(llms).toContain(q); expect(head('/', 'Filmdesk')).toContain(JSON.stringify(a)); }
  expect(readFileSync(join(dir, 'robots.txt'), 'utf8')).toContain('Allow: /');
});
