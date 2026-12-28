import { cpSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { foot, lostPage } from './guide-page.ts';
import { filmsOf, GUIDES, guidePages } from './guides.ts';
import { notices } from './notices.ts';
import { extraPages, head } from './pages.ts';
import { frontPage } from './prerender.ts';

/** Packs getfilmdesk.com for Vercel: the pages from `vite build --mode live`, and two small functions, for requests and for website checks. */
const root = resolve(import.meta.dirname, '..'), out = join(root, '.vercel/output'), fns = ['start', 'suggest', 'lead', 'checkout', 'site', 'site-picture', 'plan', 'unlock', 'video', 'publish', 'upload', 'research'].map((n) => join(out, `functions/api/${n}.func`));
if (fns.length > 12) throw new Error('The hosting plan allows 12 functions. Let one of them do two jobs.');
rmSync(out, { recursive: true, force: true }); for (const f of fns) mkdirSync(f, { recursive: true }); cpSync(join(root, 'web/live'), join(out, 'static'), { recursive: true }); renameSync(join(out, 'static/live.html'), join(out, 'static/index.html'));
// A film sent as a link has a page of its own, so the picture under the link is about the film and not the studio.
cpSync(join(out, 'static/studio.html'), join(out, 'static/watch.html'));
for (const [file, path, title] of [['index.html', '/', 'GetFilmdesk'], ['studio.html', '/studio', 'GetFilmdesk Studio'], ['watch.html', '/watch', 'A film made for you']] as const) { const at = join(out, 'static', file); writeFileSync(at, readFileSync(at, 'utf8').replace('</head>', () => `${path === '/watch' ? head(path, title, 'Press play to watch it. You can copy it and make it your own.').replace('content="index, follow', 'content="noindex, follow') : head(path, title)}</head>`)); }
extraPages(join(out, 'static'), GUIDES.map((g) => ({ ...g, films: filmsOf(g) }))); notices(join(out, 'static/licenses.txt'));
const fonts = readdirSync(join(out, 'static/assets')), face = (name: string, file: RegExp, more: string) => { const f = fonts.find((x) => file.test(x)); return f ? `@font-face{font-family:'${name}';src:url(/assets/${f}) format('woff2');${more};font-display:swap}` : ''; };
const type = face('Geist', /^geist-latin-wght-.*\.woff2$/, 'font-weight:100 900') + face('Instrument Serif', /^instrument-serif-latin-400-italic-.*\.woff2$/, 'font-style:italic'), guides = guidePages(join(out, 'static'), type);
// The voice engine is served from this site, so no outside script ever runs on it.
for (const f of readdirSync(join(out, 'static/assets'))) if (f.startsWith('ort-wasm')) rmSync(join(out, 'static/assets', f));
mkdirSync(join(out, 'static/ort'), { recursive: true }); for (const f of ['ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm']) cpSync(join(root, 'node_modules/@huggingface/transformers/dist', f), join(out, 'static/ort', f));
// So is the tool that cuts a person out of a picture. It works in the visitor's browser.
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync(join(root, 'node_modules/@mediapipe/tasks-vision/wasm', f), join(out, 'static/cut', f));
// Real words in the HTML for anything that does not run JavaScript. The app replaces them as soon as it starts.
const words = { 'index.html': `${await frontPage()}${foot()}`, 'studio.html': '<main class="boot-words"><h1>GetFilmdesk Studio</h1><p>Make short business videos, memes and posts in your browser, scene by scene. Try it without an account.</p><p><a href="/">About GetFilmdesk</a></p></main>', 'watch.html': '<main class="boot-words"><h1>A film made for you</h1><p>Opening the film. This needs JavaScript.</p><p><a href="/">About GetFilmdesk</a></p></main>' };
// The first picture is asked for at once, before any script has arrived.
const first = (html: string) => { const url = /\/real\/light\/[\w-]+\.webp/.exec(html)?.[0]; return url ? `<link rel="preload" as="image" href="${url}" fetchpriority="high">` : ''; };
for (const [file, html] of Object.entries(words)) { const at = join(out, 'static', file), page = readFileSync(at, 'utf8'); if (!page.includes('<div id="root"></div>')) throw new Error(`${file} has no place for its words`); writeFileSync(at, page.replace('<div id="root"></div>', () => `<div id="root">${html}</div>`).replace('</head>', () => `${first(html)}</head>`)); }
for (const fn of fns) {
  await build({ entryPoints: [join(root, 'src/site/api.ts')], outfile: join(fn, 'index.mjs'), bundle: true, platform: 'node', target: 'node22', format: 'esm', minify: true, banner: { js: "import{createRequire}from'node:module';const require=createRequire(import.meta.url);" } });
  writeFileSync(join(fn, '.vc-config.json'), JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, ...(fn.endsWith('research.func') ? { maxDuration: 60 } : fn.endsWith('video.func') ? { maxDuration: 60, supportsResponseStreaming: true } : { maxDuration: 20 }) }));
}
const csp = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; connect-src 'self' data: blob: https://vercel.com https://*.blob.vercel-storage.com https://huggingface.co https://*.huggingface.co https://*.hf.co; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
writeFileSync(join(out, 'config.json'), JSON.stringify({ version: 3, routes: [
  { src: '/(.*)', headers: { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains', 'Cross-Origin-Opener-Policy': 'same-origin-allow-popups', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Content-Security-Policy': csp, 'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()' }, continue: true },
  { src: '/assets/(.*)', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
  { src: '/(?:real|films)/(.*)', headers: { 'Cache-Control': 'public, max-age=604800' }, continue: true },
  // Addresses people type or kept that have no page of their own.
  { src: '/make/?', status: 308, headers: { Location: '/' } }, { src: '/films/?', status: 308, headers: { Location: '/video-templates' } }, { src: '/desk/?', status: 308, headers: { Location: '/studio' } }, { handle: 'filesystem' }, { src: '/(.*)', status: 404, dest: '/404.html' }],
  overrides: Object.fromEntries(['studio', 'watch', 'privacy', 'terms', ...guides.map((g) => g.slice(1))].map((n) => [`${n}.html`, { path: n, contentType: 'text/html; charset=utf-8' }])) }, null, 1));
writeFileSync(join(out, 'static/404.html'), lostPage(type));
console.log('Ready in .vercel/output');
