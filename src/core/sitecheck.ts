import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import { BlockList, isIP } from 'node:net';
import http from 'node:http';
import https from 'node:https';
import { type HTMLElement, parse } from 'node-html-parser';

const blocked = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) blocked.addSubnet(net, bits, 'ipv4');
const globalV6 = new BlockList(); globalV6.addSubnet('2000::', 3, 'ipv6');
const badV6 = new BlockList(); for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) badV6.addSubnet(net, bits, 'ipv6');
/** True only for addresses on the public internet, so a pasted link can never reach this server's own network. */
export const isPublic = (ip: string) => isIP(ip) === 4 ? !blocked.check(ip) : isIP(ip) === 6 ? globalV6.check(ip, 'ipv6') && !badV6.check(ip, 'ipv6') : false;

export class SiteError extends Error {}
/** What the first bytes say a picture is. */
export const pictureType = (b: Uint8Array) => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png' : String.fromCharCode(...b.slice(0, 4), ...b.slice(8, 12)) === 'RIFFWEBP' ? 'image/webp' : '');
/** Looks up a host and refuses it unless every address is public. */
export const publicLookup: NonNullable<http.RequestOptions['lookup']> = (host, opts, cb) => dnsLookup(host, { ...opts, all: true }, (err, found) => {
  const list = found as LookupAddress[];
  if (err) return cb(err, '', 4);
  if (!list.length || list.some((a) => !isPublic(a.address))) return cb(new SiteError('That address is not on the public internet.'), '', 4);
  return (opts as { all?: boolean }).all ? (cb as unknown as (e: null, a: LookupAddress[]) => void)(null, list) : cb(null, list[0]!.address, list[0]!.family);
});
const MAX = 2_000_000, PICTURE_MAX = 4_000_000;

type Want = { accept: string; type: RegExp; wrong: string; max: number; /** Stop with an error at the limit, instead of using what came in so far. */ whole?: boolean };
/** The address is checked inside the connection's own lookup, so it cannot change between the check and the request. */
function pull(raw: string, want: Want, hops = 0): Promise<{ url: string; body: Buffer; ms: number }> {
  let url: URL;
  try { url = new URL(raw); } catch { return Promise.reject(new SiteError('That does not look like a web address.')); }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || (url.port && !['80', '443'].includes(url.port))) return Promise.reject(new SiteError('Use a normal http or https web address.'));
  const literal = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(literal) && !isPublic(literal)) return Promise.reject(new SiteError('That address is not on the public internet.'));
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).get(url, {
      headers: { 'user-agent': 'PlugStudio site check', accept: want.accept, 'accept-encoding': 'identity' }, signal: AbortSignal.timeout(12_000),
      lookup: publicLookup,
    }, (res) => {
      const code = res.statusCode ?? 0, to = res.headers.location;
      if (code >= 300 && code < 400 && to) { res.destroy(); if (hops >= 4) return reject(new SiteError('That site redirects too many times.')); if (!URL.canParse(to, url)) return reject(new SiteError('That site redirects to an address that does not work.')); return pull(new URL(to, url).href, want, hops + 1).then(resolve, reject); }
      if (code >= 400) { res.destroy(); return reject(new SiteError(`The site answered with error ${code}.`)); }
      if (!want.type.test(res.headers['content-type'] ?? '')) { res.destroy(); return reject(new SiteError(want.wrong)); }
      const parts: Buffer[] = []; let size = 0;
      res.on('data', (c: Buffer) => { size += c.length; if (size > want.max) { res.destroy(); if (want.whole) reject(new SiteError('That picture is too large.')); else done(); } else parts.push(c); });
      const done = () => resolve({ url: url.href, body: Buffer.concat(parts), ms: Date.now() - started });
      res.on('end', done); res.on('error', reject);
    });
    req.on('error', (e) => reject(e instanceof SiteError ? e : new SiteError(e.name === 'TimeoutError' || e.name === 'AbortError' ? 'The site took too long to answer.' : 'We could not reach that site.')));
  });
}

export const fetchPublic = async (raw: string) => { const { url, body, ms } = await pull(raw, { accept: 'text/html,application/xhtml+xml', type: /html/i, wrong: 'That link is not a web page.', max: MAX }); return { url, html: body.toString('utf8'), ms }; };
/** One picture from a public website. The bytes decide what it is, not the name or the header. SVG is left out, because it can carry scripts. */
export async function fetchPicture(raw: string): Promise<Uint8Array> {
  const { body } = await pull(raw, { accept: 'image/jpeg,image/png,image/webp', type: /^(image\/|application\/octet-stream|binary\/)/i, wrong: 'That link is not a picture.', max: PICTURE_MAX, whole: true });
  if (!pictureType(body)) throw new SiteError('That picture is not a JPG, PNG or WebP.'); return body;
}

export type SiteItem = { ok: boolean; label: string; detail: string };
const flat = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/[\p{Extended_Pictographic}\uFE0F\u200B-\u200D\u2190-\u21FF]/gu, ' ').replace(/\s+/g, ' ').trim();
/** Words from separate parts of a button or price tag, with a space between them. */
const joined = (e: HTMLElement): string => flat(e.childNodes.map((n) => (n.nodeType === 1 ? joined(n as HTMLElement) : n.text)).join(' '));
/** Colors every WordPress page lists, whether it uses them or not. */
const PRESET = new Set(['#f78da7', '#cf2e2e', '#ff6900', '#fcb900', '#7bdcb5', '#00d084', '#8ed1fc', '#0693e3', '#abb8c3', '#9b51e0']);
const DULL = /^(home|about( us)?|contact( us)?|menu|hours|gallery|faqs?|blog|news|reviews?|testimonials?|newsletter|subscribe|follow us|location|get in touch|services|our (services|work|team|story|menu)|what we do|why (choose )?us|quick links|links|legal|company|resources|products?|features|pricing|navigation|search|cart|related|share|frequently asked.*|sign(ing)? (in|up).*|log ?in.*|.*\b(your order|my orders|your cart|hiring|careers|gift cards?|opening times|top cities|table of contents)\b.*|trusted by.*|you may also.*|what (our )?(customers|clients|people).*)[:!.]?$/i;
/** What an ad can use from the page: its pictures, logo, headings and offers, all exactly as written there. */
function forAd(root: HTMLElement, at: URL, schema: string, meta: (n: string) => string) {
  const abs = (u: string) => { if (!u.trim()) return ''; try { const x = new URL(flat(u).replace(/&amp;/g, '&'), at); return /^https?:$/.test(x.protocol) && !/\.(svg|gif|ico)$/i.test(x.pathname) ? x.href : ''; } catch { return ''; } };
  const biggest = (set: string) => set.split(/,\s+|,(?=https?:|\/)/).map((x) => x.trim().split(/\s+/)).map(([u, w]) => ({ u: u ?? '', w: parseFloat(w ?? '1') || 1 })).sort((a, b) => b.w - a.w)[0]?.u ?? '';
  const attr = (e: HTMLElement, ...names: string[]) => names.map((n) => e.getAttribute(n) ?? '').find((v) => v && !v.startsWith('data:')) ?? '';
  /** The heading in the same card as a picture, such as the product's name. A part of the page with several pictures or headings says nothing about one of them. */
  const beside = (i: HTMLElement): string => { let e = i.parentNode as HTMLElement | null; for (let k = 0; e && k < 7; k++, e = e.parentNode as HTMLElement | null) { const h = e.querySelectorAll?.('h2,h3,h4,h5') ?? []; if (!h.length) continue; const said = [...new Set(h.map((x) => flat(x.structuredText)).filter(Boolean))]; return said.length === 1 && e.querySelectorAll('img').length <= 3 && said[0]!.length <= 60 && !DULL.test(said[0]!) ? said[0]! : ''; } return ''; };
  const imgs = root.querySelectorAll('img').map((i) => { const alt = i.getAttribute('alt') ?? '', about = [i.getAttribute('src'), alt.length < 50 ? alt : '', i.getAttribute('class'), i.getAttribute('id')].join(' '); return { url: abs(biggest(attr(i, 'srcset', 'data-srcset')) || attr(i, 'data-src', 'data-lazy-src', 'src')), alt: flat(i.getAttribute('alt') ?? '').slice(0, 120), near: beside(i), logo: /logo|brand-?mark/i.test(about), own: !!(i.closest('header') || i.closest('nav') || ['/', at.origin, `${at.origin}/`].includes(i.closest('a')?.getAttribute('href') ?? '-')), small: [i.getAttribute('width'), i.getAttribute('height')].some((n) => n && /^\d+$/.test(n) && Number(n) < 200) || /icon|sprite|avatar|badge|pixel|flag|payment|spinner|placeholder|captcha/i.test(about) }; });
  const behind = [...root.querySelectorAll('[style]').map((e) => e.getAttribute('style') ?? ''), ...root.querySelectorAll('style').map((s) => s.text)].flatMap((s) => [...s.matchAll(/background(?:-image)?\s*:[^;}]*url\(\s*(?:&quot;|["'])?([^"')&]+)/gi)].map((m) => ({ url: abs(m[1]!), alt: '', logo: /logo/i.test(m[1]!), small: /icon|sprite|pattern|arrow/i.test(m[1]!) })));
  const share = [meta('og:image'), meta('twitter:image')].filter(Boolean).map((u) => ({ url: abs(u), alt: '', logo: /logo/i.test(u), small: false, share: true }));
  // The same picture is often listed in several sizes.
  const seen = new Set<string>(), key = (u: string) => { const x = new URL(u), inner = x.searchParams.get('url'); return (inner ?? x.pathname).replace(/[-_]\d{2,4}x\d{2,4}(?=\.\w+$)/, '').toLowerCase(); };
  const pictures = [...share, ...imgs, ...behind].filter((p) => { if (!p.url || p.logo || p.small) return false; const k = key(p.url); return !seen.has(k) && !!seen.add(k); }).slice(0, 12).map((p) => ({ url: p.url, alt: p.alt, near: (p as { near?: string }).near ?? '', share: 'share' in p }));
  const listed = /"logo"\s*:\s*(?:"([^"]+)"|\{[^}]*?"url"\s*:\s*"([^"]+)")/.exec(schema);
  const icon = (rel: RegExp) => root.querySelectorAll('link').filter((l) => rel.test(l.getAttribute('rel') ?? '')).map((l) => l.getAttribute('href') ?? '');
  // A logo further down the page often belongs to a customer or a partner.
  const logos = [...new Set([...imgs.filter((i) => i.logo && i.own).map((i) => i.url), abs((listed?.[1] ?? listed?.[2] ?? '').replaceAll('\\/', '/')), ...icon(/apple-touch-icon/i).map(abs)])].filter(Boolean).slice(0, 4);
  const main = root.querySelectorAll('h2,h3').filter((h) => !h.closest('footer') && !h.closest('nav') && !h.closest('dialog')).map((h) => flat(h.structuredText)).filter((t) => t.length >= 6 && t.length <= 60 && !DULL.test(t) && !/cookie|privacy|©/i.test(t));
  const offers = root.querySelectorAll('h1,h2,h3,h4,p,li,a,button,span,strong').filter((e) => !e.closest('footer') && e.querySelectorAll('p,li,div').length === 0).map(joined).filter((t) => t.length >= 6 && t.length <= 80 && /[a-z]{4}|[a-z]{2,} [a-z]{2,}/i.test(t.replace(/\b(from|only|usd)\b/gi, '')) && (t.match(/\$/g)?.length ?? 0) < 2 && /\$\s?\d[\d.,]*(?![\d.,]*\s?(?:[mbk]\b|million|billion))|\b\d{1,2}% off\b|\bfree (\w+ )?(quote|estimate|trial|consultation|delivery|shipping|check|visit|class|demo)\b/i.test(t));
  const asks = root.querySelectorAll('a,button').map(joined).filter((t) => t.length >= 4 && t.length <= 32 && /^(book|call|order|buy|start|schedule|reserve|shop|try|request|get (a|your|started)|join|visit|see)\b/i.test(t) && !/\b(roles?|jobs?|careers?|policy|cookies?|terms)\b/i.test(t));
  const town = /"addressLocality"\s*:\s*"([^"]{2,60})"/.exec(schema)?.[1] ?? '';
  // Facts an ad can lean on: figures that count something, how long they have been going, ratings.
  const PROOF = /\b\d[\d,.]*\s?(?:k|m|million|thousand)?\+?\s+(?:[\w-]+\s+){0,2}(?:years?|customers?|clients?|reviews?|projects?|homes?|teams?|compan(?:y|ies)|business(?:es)?|users?|downloads?|stars?|famil(?:y|ies)|patients?|students?|members?|jobs?|orders?|countries|cities|locations?|restaurants?|stores?|hours?|minutes?|days?)\b|\bsince (?:19|20)\d\d\b|\b\d\.\d\s?(?:\/|out of|stars?)|\b\d{1,3}(?:\.\d+)?%(?! off)|\b\d+x\b/i;
  const proof = root.querySelectorAll('h1,h2,h3,h4,p,li,span,strong,div,dd').filter((e) => !e.closest('footer') && !e.closest('nav') && !e.closest('blockquote') && e.childNodes.length <= 7 && e.querySelectorAll('p,li,div,h2,h3,h4').length <= 2).map(joined).filter((t) => t.length >= 6 && t.length <= 110 && /[a-z]{3}/i.test(t) && PROOF.test(t) && !/©|copyright|cookie|\$\s?\d|days? ago|min(?:ute)?s? read|terms|\b(?:business )?days?\b.*\b(?:return|refund|shipping)\b/i.test(t) && !DULL.test(t));
  // Only words the page itself marks as someone's review.
  const quotes = [...root.querySelectorAll('blockquote,q'), ...root.querySelectorAll('[class*="testimonial"],[class*="Testimonial"],[class*="review"],[class*="Review"],[itemprop="reviewBody"]')].flatMap((e) => {
    const inner = e.rawTagName?.toLowerCase() === 'blockquote' || e.getAttribute('itemprop') ? (e.querySelector('p') ?? e) : e.querySelector('blockquote,q,p'), text = inner ? joined(inner).replace(/^["“”']+|["“”']+$/g, '').trim() : ''; if (text.length < 20 || text.length > 260 || text.split(' ').length < 5) return [];
    const box = e.rawTagName?.toLowerCase() === 'blockquote' ? (e.parentNode as HTMLElement) : e, who = [box?.querySelector?.('cite,figcaption,[class*="author"],[class*="Author"],[class*="name"],[itemprop="author"]')].map((x) => (x ? joined(x) : '')).find((x) => x && x.length <= 60 && !text.includes(x)) ?? ''; return [{ text, who }];
  });
  // Pages of the same site that say more about the business.
  const more = [...new Set(root.querySelectorAll('a').flatMap((a) => { const href = abs(a.getAttribute('href') ?? ''), said = joined(a); if (!href) return []; const u = new URL(href); u.hash = ''; u.search = ''; return u.origin === at.origin && u.pathname !== at.pathname && u.pathname !== '/' && u.pathname.length < 80 && /\b(about|services?|pricing|prices|menu|reviews?|testimonials?|customers|features?|how it works|products?|why)\b/i.test(`${said} ${u.pathname.replace(/[-_/]/g, ' ')}`) && !/blog|news|login|sign|cart|careers|jobs|privacy|terms|policy/i.test(u.pathname) ? [u.href] : []; }))].slice(0, 3);
  const one = (l: string[], n: number) => [...new Map(l.map((x) => [x.toLowerCase(), x])).values()].slice(0, n);
  return { pictures, logos, points: one(main, 12), offers: one(offers, 5), asks: one(asks, 4), town: flat(town), proof: one(proof, 24).filter((t, _, all) => !all.some((o) => o !== t && t.includes(o))).slice(0, 8), quotes: [...new Map(quotes.map((q) => [q.text.toLowerCase(), q])).values()].slice(0, 6), more };
}
export function readSite(html: string, address: string) {
  const root = parse(html, { blockTextElements: { script: true, style: true } }), at = new URL(address);
  const meta = (n: string) => root.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.getAttribute('content')?.trim() ?? '';
  const title = root.querySelector('title')?.text.trim() ?? '', description = meta('description') || meta('og:description');
  const h1 = root.querySelectorAll('h1').map((h) => h.text.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const schema = root.querySelectorAll('script[type="application/ld+json"]').map((s) => s.text).join(' ');
  const css = root.querySelectorAll('style').map((s) => s.text).join(' ') + root.querySelectorAll('[style]').map((e) => e.getAttribute('style')).join(' ');
  const found = forAd(root, at, schema, meta);
  root.querySelectorAll('script,style,noscript,svg,template').forEach((e) => e.remove());
  const text = (root.querySelector('body') ?? root).structuredText.replace(/\s+/g, ' ').trim();
  const links = root.querySelectorAll('a').map((a) => ({ href: a.getAttribute('href') ?? '', text: a.text.replace(/\s+/g, ' ').trim() }));
  const buttons = [...links.map((l) => l.text), ...root.querySelectorAll('button').map((b) => b.text.trim())];
  const has = (re: RegExp) => buttons.some((t) => re.test(t));
  const images = root.querySelectorAll('img'), noAlt = images.filter((i) => i.getAttribute('alt') === undefined).length;
  const video = !!root.querySelector('video') || root.querySelectorAll('iframe').some((f) => /youtube|vimeo|wistia/.test(f.getAttribute('src') ?? ''));
  const item = (ok: boolean, label: string, good: string, bad: string): SiteItem => ({ ok, label, detail: ok ? good : bad });
  const items = [
    item(at.protocol === 'https:', 'Secure address', 'Visitors see a secure connection.', 'Browsers may warn visitors. Turn on HTTPS.'),
    item(title.length >= 15 && title.length <= 65, 'Search title', `"${title}"`, title ? `"${title}" is ${title.length} characters. Aim for 15 to 65, with what you do and where.` : 'There is no title for search results.'),
    item(description.length >= 50 && description.length <= 170, 'Search description', 'It is a good length.', description ? `It is ${description.length} characters. Aim for 50 to 170.` : 'Search results have nothing to show under your name.'),
    item(h1.length >= 1, 'Clear main heading', `"${h1[0] ?? ''}"`, 'Tell visitors what you do in one main heading.'),
    item(!!meta('viewport'), 'Fits phones', 'The page is set up for phones.', 'The page is not set up for phone screens.'),
    item(has(/\b(book|call|quote|buy|order|start|contact|schedule|reserve|get)\b/i), 'A clear next step', 'There is a button that asks people to act.', 'Add one obvious button, such as Book now or Get a quote.'),
    item(links.some((l) => /^(tel|sms):/i.test(l.href)), 'Tap to call', 'Phone visitors can call in one tap.', 'Make your phone number a link people can tap.'),
    item(/"@type"\s*:\s*"[^"]*(Business|Organization|Store|Restaurant|Service|Dentist|Contractor)/i.test(schema), 'Business details for search', 'Search engines can read your business details.', 'Add business details (schema) so search can show hours and location.'),
    item(!!meta('og:image'), 'Preview image', 'Shared links show a picture.', 'Shared links show no picture.'),
    item(video, 'Video on the page', 'There is video on this page.', 'There is no video here. A short website header film would fit.'),
    item(!noAlt, 'Images described', 'Every image has a description.', `${noAlt} of ${images.length} images have no description for search and screen readers.`),
  ];
  const seen = new Map<string, number>();
  for (const m of css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) { let h = m[1]!.toLowerCase(); if (h.length === 3) h = [...h].map((c) => c + c).join(''); const v = [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); if (Math.max(...v) - Math.min(...v) > 40 && !PRESET.has(`#${h}`)) seen.set(`#${h}`, (seen.get(`#${h}`) ?? 0) + 1); }
  const theme = meta('theme-color').toLowerCase();
  return {
    ...found, url: address, title, description, heading: h1[0] ?? '', text: text.slice(0, 8000), items, score: Math.round((items.filter((x) => x.ok).length / items.length) * 100),
    colors: [...new Set([...(/^#[0-9a-f]{6}$/.test(theme) && !/^#(f[a-f0-9]){3}$|^#(0[0-9a-f]){3}$/.test(theme) ? [theme] : []), ...[...seen].sort((a, b) => b[1] - a[1]).map(([c]) => c)])].slice(0, 6),
    name: meta('og:site_name') || title.split(/\s[|–—-]\s/)[0]!.trim(),
  };
}
export type SiteReport = ReturnType<typeof readSite>;
export const checkSite = async (url: string) => { const page = await fetchPublic(/^https?:\/\//i.test(url) ? url : `https://${url}`); return readSite(page.html, page.url); };
/** The first page, and up to three more that say what the business does, what it costs or what people think of it. */
export async function studySite(url: string): Promise<SiteReport & { words: string }> {
  const first = await checkSite(url), rest = (await Promise.all(first.more.map((u) => fetchPublic(u).then((p) => readSite(p.html, p.url)).catch(() => null)))).filter((x) => x !== null), all = [first, ...rest];
  const join = (f: (r: SiteReport) => string[], n: number) => [...new Map(all.flatMap(f).map((x) => [x.toLowerCase(), x])).values()].slice(0, n), pics = new Map(all.flatMap((r) => r.pictures).map((p) => [p.url, p]));
  return { ...first, points: join((r) => r.points, 16), offers: join((r) => r.offers, 6), asks: join((r) => r.asks, 4), proof: join((r) => r.proof, 8), quotes: [...new Map(all.flatMap((r) => r.quotes).map((q) => [q.text, q])).values()].slice(0, 6), pictures: [...pics.values()].slice(0, 14),
    words: all.map((r, i) => `${i ? `\n\nPage ${new URL(r.url).pathname}` : ''}\n${r.title}. ${r.description}\n${r.text.slice(0, i ? 5000 : 8000)}`).join('').trim().slice(0, 24_000) };
}
