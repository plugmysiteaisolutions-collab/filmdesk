import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOOT } from '../src/core/guides.ts';
import { ADS } from '../src/core/realads.ts';
import type { Guide } from './guides.ts';

/** How a search page looks. The words come from `guides.ts`; the design is in the GetFilmdesk Figma file, "Search pages". */
const root = join(import.meta.dirname, '../web/src/make'), esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const CSS = readFileSync(join(root, 'guide.css'), 'utf8') + readFileSync(join(root, 'foot.css'), 'utf8');
export const foot = () => `<footer class="foot"><nav aria-label="All pages">${FOOT.map(([title, links]) => `<div><b>${title}</b><ul>${links.map(([to, name]) => `<li><a href="${to}">${name}</a></li>`).join('')}</ul></div>`).join('')}</nav><p class="footmark"><strong>GetFilmdesk</strong><span>Made by <a href="https://plugmysite.com">PlugMySite</a></span></p></footer>`;

/** The last word of a heading is set in the other typeface. A single word is left alone. */
const styled = (h: string) => { const at = h.lastIndexOf(' '); return at < 0 ? h : `${h.slice(0, at)} <em>${h.slice(at + 1)}</em>`; };
const film = (file: string, name: string, more = '') => `<a class="film${more}" href="/films/${file}.mp4?v=3" data-name="${esc(name)}" aria-label="Play ${esc(name)}"><img src="/films/light/${file}.webp" alt="${esc(`Still from the film ${name}`)}" width="360" height="640"${more.includes('mid') ? ' fetchpriority="high"' : ' loading="lazy"'}><i aria-hidden="true"></i></a>`;

const FINISHED = ADS.filter((a) => a.look || a.design || a.way).map((a) => { const dir = a.look ? 'niche' : a.design ? 'design' : 'way'; return { id: a.id, name: a.name, file: `${dir}/${a.id.slice(a.id.indexOf('-') + 1)}` }; });
/** A mix of ads that starts with the page's own, and differs from page to page. */
function mix(at: number, own: string[], n: number) {
  const first = FINISHED.filter((a) => own.includes(a.file)), kinds = ['niche/', 'design/', 'way/'].map((k) => FINISHED.filter((a) => a.file.startsWith(k) && !own.includes(a.file)));
  const rest = Array.from({ length: n }, (_, i) => { const list = kinds[i % 3]!; return list[(at * 2 + Math.floor(i / 3)) % list.length]!; }); return [...first, ...rest].slice(0, n);
}

type Kind = 'prose' | 'steps' | 'list' | 'lines' | 'table' | 'shots';
type Part = { title: string; html: string; kind: Kind; avoid: boolean };
const kindOf = (html: string): Kind => (html.includes('class="shots"') ? 'shots' : html.includes('<table') ? 'table' : html.includes('<ol') ? 'steps' : html.includes('<dl') ? 'lines' : html.includes('<ul') ? 'list' : 'prose');
const partsOf = (body: string): Part[] => body.split(/(?=<h2>)/).filter(Boolean).map((x) => { const [, title = '', html = ''] = /^<h2>([\s\S]*?)<\/h2>([\s\S]*)$/.exec(x) ?? []; if (!title) throw new Error(`A guide has words before its first heading: ${x.slice(0, 60)}`); return { title, html, kind: kindOf(html), avoid: /leave out|does not do|out of trouble/i.test(title) }; });
/** Pictures of finished examples play where they are, and open in the studio. A picture that is already a link stays one. */
const playable = (html: string) => html.replace(/<li><img src="\/films\/(\w+)\/([\w-]+)\.jpg" alt="([^"]*)"[^>]*>([\s\S]*?)<\/li>/g, (_, dir: string, id: string, alt: string, words: string) => `<li>${film(`${dir}/${id}`, alt)}${words}<a class="mine" href="/studio#films/real/${dir === 'niche' ? 'for' : dir}-${id}">Make it yours</a></li>`);
function sections(parts: Part[]) {
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!, h = `<h2>${styled(p.title)}</h2>`;
    if (p.kind === 'prose' && !p.avoid) {
      const run = [p]; while (run.length < 3 && parts[i + 1]?.kind === 'prose' && !parts[i + 1]!.avoid) run.push(parts[++i]!);
      out.push(run.length === 1 ? `<section class="split say">${h}<div>${p.html}</div></section>` : `<section class="points n${run.length}">${run.map((x) => `<div><h2>${styled(x.title)}</h2>${x.html}</div>`).join('')}</section>`);
    } else if (p.kind === 'shots') out.push(`<section class="band gallery">${h}${playable(p.html)}</section>`);
    else if (p.kind === 'steps') out.push(`<section class="band steps">${h}${p.html}</section>`);
    else out.push(`<section class="split ${p.kind}${p.avoid ? ' avoid' : ''}">${h}<div>${p.html}</div></section>`);
  }
  return out.join('');
}

const ICONS = '<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">', BAR = '<header class="bar"><a class="brand" href="/"><i aria-hidden="true"></i>GetFilmdesk</a><nav aria-label="Main"><a href="/video-ads">Ads</a><a href="/video-templates">Templates</a><a href="/video-effects">Effects</a><a href="/#prices">Prices</a></nav><a class="btn dark" href="/studio"><span class="long">Open the studio</span><span class="short">Studio</span></a></header>';
/** An address that does not exist. It has the site's own menu and finished ads to go on with, instead of an empty page. */
export const lostPage = (font: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">${ICONS}<title>Page not found | GetFilmdesk</title><style>${font}${CSS}</style><script type="module" src="/pages.js"></script></head><body>${BAR}
<main id="main"><section class="hero"><div><h1>${styled('We could not find that page')}</h1><p class="lead">The address may be old or mistyped. Everything we make is one step away.</p><p class="acts" style="display:flex;flex-wrap:wrap;gap:10px"><a class="btn" href="/studio">Open the studio</a><a class="btn dark" href="/video-templates">See the templates</a></p></div>
<div class="fan">${mix(0, [], 3).map((f, i) => film(f.file, f.name, [' mid', ' left', ' right'][i])).join('')}</div></section></main>${foot()}</body></html>`;

export function guidePage(g: Guide, o: { /** Its place in the list, so neighbours show different ads. */ at: number; near: Guide[]; font: string; tags: string }): string {
  const films = g.films ?? [], own = films.map((f) => f.file), pool = mix(o.at, [], 9).filter((a) => !own.includes(a.file)), three = [...films.map((f) => ({ file: f.file, name: f.name })), ...pool].slice(0, 3), parts = partsOf(g.body);
  const row = mix(o.at, own, 12), real = g.go[1].includes('films/real'), trade = g.path.startsWith('/video-ads/'), gallery = parts.some((p) => p.kind === 'shots');
  const still = (x: Guide) => x.films?.[0]?.file ?? mix(o.at + x.path.length, [], 1)[0]!.file;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${ICONS}<title>${esc(g.title)} | GetFilmdesk</title><meta name="description" content="${esc(g.about)}">${o.tags}<style>${o.font}${CSS}</style><script type="module" src="/pages.js"></script></head><body><a class="skip" href="#main">Skip to content</a>
${BAR}
<main id="main"><section class="hero"><div><p class="crumb"><a href="/">GetFilmdesk</a>${trade ? '<a href="/video-ads">Video ads</a>' : ''}<span>${esc(g.short)}</span></p><h1>${styled(esc(g.h1))}</h1><p class="lead">${esc(g.lead)}</p><p class="acts"><a class="btn" href="${g.go[1]}">${esc(g.go[0])}</a></p><p class="fine">${esc(g.cost ?? 'Try it without an account. Sign up for 7 free days of videos. It runs in your browser.')}</p></div>
<div class="fan">${three.map((f, i) => film(f.file, f.name, [' mid', ' left', ' right'][i])).join('')}<p>Example: <span class="now">${esc(three[0]!.name)}</span></p></div></section>
${films.length > 3 ? `<section class="band gallery"><h2>Watch all <em>${films.length}</em></h2><ul>${films.map((f) => `<li>${film(f.file, f.name)}<b>${esc(f.name)}</b><span>${esc(f.about)}</span></li>`).join('')}</ul></section>` : ''}
${gallery ? '' : `<section class="band pickrow"><div class="over"><h2>${real ? 'Start from one of these' : 'Or start from a finished ad'}</h2><a href="/studio#films/real">See all ${ADS.length} ads</a><span><button type="button" value="-1" aria-label="Earlier ads">←</button><button type="button" value="1" aria-label="More ads">→</button></span></div><ul>${row.map((a) => `<li><a href="/studio#films/real/${a.id}"><video data-src="/films/light/${a.file}.mp4" poster="/films/light/${a.file}.webp" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video><b>${esc(a.name)}</b></a></li>`).join('')}</ul></section>`}
${sections(parts)}
<section class="split asked"><h2>Questions</h2><div>${g.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>
<nav class="next" aria-label="Read next"><h2>Read next</h2><ul>${o.near.map((n) => `<li><a href="${n.path}"><img src="/films/light/${still(n)}.webp" alt="" width="84" height="112" loading="lazy"><span><b>${esc(n.path.startsWith('/video-ads/') ? `Video ads: ${n.short}` : n.short)}</b>${esc(n.about.split(/[.:] /)[0]!.replace(/\.$/, ''))}.</span></a></li>`).join('')}</ul></nav>
<section class="last"><h2>See it with your name on it.</h2><a class="btn dark" href="${g.go[1]}">${esc(g.go[0])}</a></section></main>${foot()}</body></html>`;
}
