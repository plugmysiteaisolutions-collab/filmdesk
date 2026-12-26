import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** Packs the customer site into one page, web/show/index.html, with the short clips beside it. It needs no server and sends nothing. */
const dir = resolve(import.meta.dirname, '../web/show'), read = (f: string) => readFileSync(join(dir, f)), data = (f: string, type: string) => `data:${type};base64,${read(f).toString('base64')}`;
const html = read('make.html').toString(), js = /src="\.\/(assets\/[^"]+\.js)"/.exec(html)![1]!, css = /href="\.\/(assets\/[^"]+\.css)"/.exec(html)![1]!;
// Only Latin letters travel with the copy. Other alphabets fall back to the reader's own fonts.
const style = read(css).toString().replace(/@font-face\{[^}]*\}/g, (f) => (/cyrillic|greek|vietnamese/.test(f) ? '' : f.replace(/url\(\.?\/?(?:assets\/)?([^)]+\.woff2)\)/g, (_, n: string) => `url(${data(`assets/${n}`, 'font/woff2')})`).replace(/,\s*url\([^)]*\.woff\)\s*format\([^)]*\)/g, '')));
const pictures: Record<string, string> = {}, clips = join(dir, 'clips');
for (const id of readdirSync(join(dir, 'demo'))) for (const f of readdirSync(join(dir, 'demo', id))) if (f.endsWith('.jpg')) pictures[`${id}/${f}`] = data(`demo/${id}/${f}`, 'image/jpeg');
  else { mkdirSync(clips, { recursive: true }); writeFileSync(join(clips, `${id}.mp4`), read(`demo/${id}/${f}`)); pictures[`${id}/${f}`] = `./clips/${id}.mp4`; }
const about = 'A website where a small business builds its own launch film. Visitors pick one of six story types, type their words, choose colors and a budget, and watch a live vertical video draft change. Shows made-up example businesses, package prices, monthly plans and a sample order page. A copy for looking around that sends nothing.';
writeFileSync(join(dir, 'index.html'), html.replace(/<script[^>]*src=[^>]*><\/script>|<link rel="(?:stylesheet|modulepreload)"[^>]*>/g, '').replace('</title>', () => `</title>\n<meta name="claude:search" content="${about}">`).replace('</head>', () => `<style>${style}</style>\n</head>`).replace('</body>', () => `<script>globalThis.DEMO=${JSON.stringify(pictures)}</script>\n<script type="module">${read(js).toString().replaceAll('</script', '<\\/script')}</script>\n</body>`));
for (const f of ['assets', 'demo', 'make.html']) if (existsSync(join(dir, f))) rmSync(join(dir, f), { recursive: true });
