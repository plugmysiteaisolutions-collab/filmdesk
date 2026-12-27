import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { notices } from './notices.ts';

/** Packs the studio for the phone apps. `npx cap sync` then copies web/app into the iPhone and Android projects. */
const root = resolve(import.meta.dirname, '..'), out = join(root, 'web/app');
renameSync(join(out, 'studio.html'), join(out, 'index.html'));
// The example films play from the website, so the download is half the size. Their still pictures come along.
for (const f of readdirSync(join(out, 'films'), { recursive: true, encoding: 'utf8' })) if (f.endsWith('.mp4')) rmSync(join(out, 'films', f)); rmSync(join(out, 'og.jpg'), { force: true });
const code = readdirSync(join(out, 'assets')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(out, 'assets', f), 'utf8')).join('\n');
if (existsSync(join(out, 'demo'))) for (const d of readdirSync(join(out, 'demo'))) if (!code.includes(`/demo/${d}`)) rmSync(join(out, 'demo', d), { recursive: true });
for (const f of readdirSync(join(out, 'assets'))) if (f.startsWith('ort-wasm')) rmSync(join(out, 'assets', f));
const copy = (from: string, to: string, files: string[]) => { mkdirSync(join(out, to), { recursive: true }); for (const f of files) cpSync(join(root, 'node_modules', from, f), join(out, to, f)); };
copy('@huggingface/transformers/dist', 'ort', ['ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm']); copy('@mediapipe/tasks-vision/wasm', 'cut', ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']);
notices(join(out, 'licenses.txt'));
const page = join(out, 'index.html'), site = process.env.VITE_SITE ?? 'https://getfilmdesk.com';
const csp = `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob: ${site}; font-src 'self' data:; connect-src 'self' data: blob: ${site} https://vercel.com https://*.blob.vercel-storage.com https://huggingface.co https://*.huggingface.co https://*.hf.co; worker-src 'self' blob:; object-src 'none'; base-uri 'none'`;
writeFileSync(page, readFileSync(page, 'utf8').replace('initial-scale=1', 'initial-scale=1, viewport-fit=cover').replace('</title>', () => `</title><meta http-equiv="Content-Security-Policy" content="${csp}">`));
// `TRY=1` adds a script that uses the app by itself on a simulated phone and reports to test/phone/server.ts. Never for a store.
if (process.env.TRY === '1') { cpSync(join(root, 'test/phone/drive.js'), join(out, 'drive.js')); writeFileSync(page, readFileSync(page, 'utf8').replace('</body>', () => `<script defer src="/drive.js" data-site="${site}"></script></body>`)); }
console.log('Ready in web/app');
