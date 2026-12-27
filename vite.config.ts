import { join, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const api = `http://127.0.0.1:${process.env.PORT ?? 4310}`, here = import.meta.dirname, local = join(here, 'web/src/local');
/** For the public site: the studio's own code runs in the visitor's browser, so the parts that need a server are swapped for ones that do not. */
const inBrowser = (): Plugin => {
  const swap: Record<string, string> = { 'node:crypto': 'node/crypto.ts', 'node:fs': 'node/fs.ts', 'node:path': 'node/path.ts' }, server = ['src/ai/write.ts', 'src/ai/provider.ts', 'src/core/sitecheck.ts', 'src/server/hooks.ts', 'src/server/probe.ts'].map((f) => resolve(here, f));
  return { name: 'in-browser', enforce: 'pre', resolveId(id, from) { if (swap[id]) return join(local, swap[id]); if (id.startsWith('.') && from && server.includes(resolve(from, '..', id))) return join(local, 'ai.ts'); return id.startsWith('node:') ? this.error(`${from} brings ${id} into the browser`) : null; } };
};
// `npm run site` builds getfilmdesk.com: the front page and the studio, with no server. `npm run app` builds the same studio for the phone apps. `npm run show` builds one page for showing it to someone.
export default defineConfig(({ mode }) => {
  const live = mode === 'live', app = live && process.env.VITE_APP === '1', show = mode === 'show', page = (n: string) => join(here, 'web', n);
  return {
    worker: { format: 'es' }, root: 'web', plugins: [react(), ...(live ? [inBrowser()] : [])], base: show ? './' : '/', build: { outDir: live ? (app ? 'app' : 'live') : show ? 'show' : 'dist', emptyOutDir: true, rolldownOptions: { input: app ? { studio: page('studio.html') } : live ? { index: page('live.html'), studio: page('studio.html'), desk: page('desk.html') } : show ? [page('make.html')] : [page('index.html'), page('make.html')] } },
    server: { port: 5173, ...(live ? {} : { proxy: { '/api': api, '/shop': api, '/l': api, '/mcp': api, '/oauth': api } }) },
    test: { root: '.', include: ['test/**/*.test.ts'] },
  };
});
