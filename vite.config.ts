import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const api = `http://127.0.0.1:${process.env.PORT ?? 4310}`;
export default defineConfig({
  root: 'web', plugins: [react()], build: { outDir: 'dist', emptyOutDir: true },
  server: { port: 5173, proxy: { '/api': api, '/l': api, '/mcp': api, '/oauth': api } },
  test: { root: '.', include: ['test/**/*.test.ts'] },
});
