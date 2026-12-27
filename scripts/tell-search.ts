import { GUIDES } from './guides.ts';
import { INDEXNOW, SITE } from './pages.ts';

/** Asks Bing and the search engines that share its list to read the pages again. Run it after new pages are live: `npm run tell-search`. Google reads the sitemap instead. */
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW, keyLocation: `${SITE}/${INDEXNOW}.txt`, urlList: ['/', ...GUIDES.map((g) => g.path)].map((p) => SITE + p) }) });
console.log(r.status === 200 || r.status === 202 ? 'They have the list.' : `They did not take it: ${r.status} ${await r.text()}`);
