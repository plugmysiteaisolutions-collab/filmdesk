import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const api = `http://127.0.0.1:${process.env.PORT ?? 4310}`;
// `npm run show` builds a copy of the customer site that needs no server, for showing it to someone.
export default defineConfig(({ mode }) => ({
  root: 'web', plugins: [react()], base: mode === 'show' ? './' : '/', build: { outDir: mode === 'show' ? 'show' : 'dist', emptyOutDir: true, rolldownOptions: { input: mode === 'show' ? ['web/make.html'] : ['web/index.html', 'web/make.html'] } },
  server: { port: 5173, proxy: { '/api': api, '/shop': api, '/l': api, '/mcp': api, '/oauth': api } },
  test: { root: '.', include: ['test/**/*.test.ts'] },
}));
