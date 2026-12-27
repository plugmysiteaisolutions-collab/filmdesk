import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Serves .vercel/output the way Vercel does, so the packed site can be tried before it goes live. */
const out = resolve(import.meta.dirname, '../.vercel/output'), fixed = join(out, 'static'), config = JSON.parse(readFileSync(join(out, 'config.json'), 'utf8')) as { routes: Array<{ src?: string; headers?: Record<string, string>; continue?: boolean }> };
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.xml': 'application/xml' }, fns = new Map<string, (req: unknown, res: unknown) => void>();
for (const n of ['start', 'suggest', 'lead', 'site', 'site-picture', 'plan', 'unlock', 'video', 'publish', 'upload', 'research']) fns.set(`/api/${n}`, ((await import(pathToFileURL(join(out, `functions/api/${n}.func/index.mjs`)).href)) as { default: (req: unknown, res: unknown) => void }).default);
const port = Number(process.env.PORT ?? 4330);
createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname); for (const r of config.routes) if (r.continue && r.src && new RegExp(`^${r.src}$`).test(path)) for (const [k, v] of Object.entries(r.headers ?? {})) res.setHeader(k, v);
  const fn = fns.get(path); if (fn) return fn(req, res); const file = resolve(join(fixed, path === '/' ? 'index.html' : ['/studio', '/desk', '/privacy', '/terms'].includes(path) ? `${path}.html` : path)), ok = file.startsWith(fixed) && existsSync(file) && statSync(file).isFile();
  res.statusCode = ok ? 200 : 404; res.setHeader('content-type', TYPES[extname(ok ? file : '.html')] ?? 'application/octet-stream'); res.end(readFileSync(ok ? file : join(fixed, '404.html')));
}).listen(port, () => console.log(`http://localhost:${port}`));
