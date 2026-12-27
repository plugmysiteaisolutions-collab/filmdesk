import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

/** The front page's real words as HTML, so search engines and AI assistants can read it without running JavaScript. */
export async function frontPage(): Promise<string> {
  // The only browser things the page asks about while drawing its first frame. Nothing moves in a saved copy.
  Object.assign(globalThis, { matchMedia: () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) });
  const vite = await createServer({ mode: 'live', logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
  try {
    const [{ FrontPage }, { InfoContext, site }] = await Promise.all([vite.ssrLoadModule('/src/make/Landing.tsx'), vite.ssrLoadModule('/src/make/api.ts')]);
    return renderToStaticMarkup(createElement(InfoContext, { value: await site.info() }, createElement(FrontPage)));
  } finally { await vite.close(); }
}
