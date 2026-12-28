import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import { chromePath } from '../src/render/film.ts';
import { GUIDES } from './guides.ts';
import { shareOf } from './pages.ts';

/** npm run share   Draws the picture each page shows when its link is shared, 1200 by 630: its headline and stills of its films. */
const root = resolve(import.meta.dirname, '..'), web = join(root, 'web/public'), require = createRequire(import.meta.url), url = (file: string, type: string) => `url(data:${type};base64,${readFileSync(file).toString('base64')})`;
const font = (pkg: string, file: string) => url(join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file), 'font/woff2'), esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const css = `@font-face{font-family:G;src:${font('@fontsource-variable/geist', 'geist-latin-wght-normal.woff2')};font-weight:100 900}@font-face{font-family:S;src:${font('@fontsource/instrument-serif', 'instrument-serif-latin-400-italic.woff2')};font-style:italic}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#f7f7f6;color:#121212;font-family:G;overflow:hidden}.logo{position:absolute;left:60px;top:54px;display:flex;gap:14px;align-items:center;font-size:32px;font-weight:600;letter-spacing:-.03em}.logo i{width:16px;height:30px;border-radius:4px;background:#e8622c}
h1{position:absolute;left:60px;top:122px;width:530px;height:350px;display:flex;align-items:center;font-weight:600;line-height:1.04;letter-spacing:-.04em}em{font:italic 400 1.1em/1 S;letter-spacing:-.02em;color:#c2410c}p{position:absolute;left:60px;bottom:58px;font-size:27px;color:#55534e}
.f{position:absolute;border-radius:22px;background-size:cover;background-position:center;box-shadow:0 0 0 10px #f7f7f6}
.play{position:absolute;width:104px;height:104px;border-radius:50%;background:#e8622c;display:grid;place-items:center;box-shadow:0 0 0 10px #f7f7f6}.play:after{content:'';border:solid transparent;border-width:20px 0 20px 33px;border-left-color:#fff;margin-left:9px}`;
/** Fills the second place on pages with one film or none, so no two pages next to each other look the same. */
const POOL = ['way/pull', 'niche/food', 'design/yellow-tape', 'way/circle', 'niche/homes', 'way/screens', 'design/grid-paper', 'way/posts', 'niche/garden'];
const all = [{ path: '/', h1: 'Your business, in an ad that looks filmed.', stills: ['niche/food', 'way/screens', 'design/yellow-tape'] }, { path: '/watch', h1: 'Someone made you a film', stills: ['niche/garden', 'way/pull', 'niche/homes'] }, { path: '/studio', h1: 'Make your ad in the studio', stills: ['niche/software', 'way/list', 'niche/shop'] }, ...GUIDES.map((g, i) => ({ path: g.path, h1: g.h1, stills: [...(g.films ?? []).map((f) => f.file), ...[...POOL.slice(i % POOL.length), ...POOL].filter((x) => !g.films?.some((f) => f.file === x))].slice(0, 3) }))];
rmSync(join(web, 'share'), { recursive: true, force: true }); mkdirSync(join(web, 'share'), { recursive: true });
const browser = await chromium.launch({ executablePath: chromePath()!, args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] }), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const s of all) {
  const words = s.h1.split(' '), last = words.pop()!, size = Math.min(84, Math.max(48, 118 - s.h1.length * 1.05)), at = [[620, 60, 176, 313, 2], [620, 389, 176, 313, 1], [812, -40, 400, 710, 0]] as const, pic = (i: number) => url(join(web, 'films', `${s.stills[i]}.jpg`), 'image/jpeg');
  await page.setContent(`<style>${css}</style><div class="logo"><i></i>GetFilmdesk</div><h1 style="font-size:${size}px"><span>${esc(words.join(' '))} <em>${esc(last)}</em></span></h1><p>getfilmdesk.com</p>${at.map(([x, y, w, h, i]) => `<div class="f" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:${pic(i)}"></div>`).join('')}<div class="play" style="left:752px;top:470px"></div>`); await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const over = await page.evaluate(() => { const h = document.querySelector('h1')!, s = h.querySelector('span')!; let px = parseFloat(h.style.fontSize); while (px > 34 && (s.offsetHeight > 350 || s.scrollWidth > 530)) h.style.fontSize = `${(px -= 2)}px`; return px; }); if (over <= 34) console.warn(`${s.path}: the headline is very long`);
  await page.screenshot({ path: join(web, shareOf(s.path)), type: 'jpeg', quality: 86 });
}
await browser.close(); console.log(`${all.length} share pictures are ready.`);
