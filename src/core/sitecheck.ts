import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import { BlockList, isIP } from 'node:net';
import http from 'node:http';
import https from 'node:https';
import { parse } from 'node-html-parser';

const blocked = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) blocked.addSubnet(net, bits, 'ipv4');
const globalV6 = new BlockList(); globalV6.addSubnet('2000::', 3, 'ipv6');
const badV6 = new BlockList(); for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) badV6.addSubnet(net, bits, 'ipv6');
/** True only for addresses on the public internet, so a pasted link can never reach this server's own network. */
export const isPublic = (ip: string) => isIP(ip) === 4 ? !blocked.check(ip) : isIP(ip) === 6 ? globalV6.check(ip, 'ipv6') && !badV6.check(ip, 'ipv6') : false;

export class SiteError extends Error {}
/** Looks up a host and refuses it unless every address is public. */
export const publicLookup: NonNullable<http.RequestOptions['lookup']> = (host, opts, cb) => dnsLookup(host, { ...opts, all: true }, (err, found) => {
  const list = found as LookupAddress[];
  if (err) return cb(err, '', 4);
  if (!list.length || list.some((a) => !isPublic(a.address))) return cb(new SiteError('That address is not on the public internet.'), '', 4);
  return (opts as { all?: boolean }).all ? (cb as unknown as (e: null, a: LookupAddress[]) => void)(null, list) : cb(null, list[0]!.address, list[0]!.family);
});
const MAX = 2_000_000;

/** The address is checked inside the connection's own lookup, so it cannot change between the check and the request. */
export function fetchPublic(raw: string, hops = 0): Promise<{ url: string; html: string; ms: number }> {
  let url: URL;
  try { url = new URL(raw); } catch { return Promise.reject(new SiteError('That does not look like a web address.')); }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || (url.port && !['80', '443'].includes(url.port))) return Promise.reject(new SiteError('Use a normal http or https web address.'));
  const literal = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(literal) && !isPublic(literal)) return Promise.reject(new SiteError('That address is not on the public internet.'));
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).get(url, {
      headers: { 'user-agent': 'PlugStudio site check', accept: 'text/html,application/xhtml+xml', 'accept-encoding': 'identity' }, signal: AbortSignal.timeout(12_000),
      lookup: publicLookup,
    }, (res) => {
      const code = res.statusCode ?? 0, to = res.headers.location;
      if (code >= 300 && code < 400 && to) { res.destroy(); if (hops >= 4) return reject(new SiteError('That site redirects too many times.')); return fetchPublic(new URL(to, url).href, hops + 1).then(resolve, reject); }
      if (code >= 400) { res.destroy(); return reject(new SiteError(`The site answered with error ${code}.`)); }
      if (!/html/i.test(res.headers['content-type'] ?? '')) { res.destroy(); return reject(new SiteError('That link is not a web page.')); }
      const parts: Buffer[] = []; let size = 0;
      res.on('data', (c: Buffer) => { size += c.length; if (size > MAX) { res.destroy(); done(); } else parts.push(c); });
      const done = () => resolve({ url: url.href, html: Buffer.concat(parts).toString('utf8'), ms: Date.now() - started });
      res.on('end', done); res.on('error', reject);
    });
    req.on('error', (e) => reject(e instanceof SiteError ? e : new SiteError(e.name === 'TimeoutError' || e.name === 'AbortError' ? 'The site took too long to answer.' : 'We could not reach that site.')));
  });
}

export type SiteItem = { ok: boolean; label: string; detail: string };
export function readSite(html: string, address: string) {
  const root = parse(html, { blockTextElements: { script: true, style: true } }), at = new URL(address);
  const meta = (n: string) => root.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.getAttribute('content')?.trim() ?? '';
  const title = root.querySelector('title')?.text.trim() ?? '', description = meta('description') || meta('og:description');
  const h1 = root.querySelectorAll('h1').map((h) => h.text.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const schema = root.querySelectorAll('script[type="application/ld+json"]').map((s) => s.text).join(' ');
  const css = root.querySelectorAll('style').map((s) => s.text).join(' ') + root.querySelectorAll('[style]').map((e) => e.getAttribute('style')).join(' ');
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
  for (const m of css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) { let h = m[1]!.toLowerCase(); if (h.length === 3) h = [...h].map((c) => c + c).join(''); const v = [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); if (Math.max(...v) - Math.min(...v) > 40) seen.set(`#${h}`, (seen.get(`#${h}`) ?? 0) + 1); }
  const theme = meta('theme-color').toLowerCase();
  return {
    url: address, title, description, heading: h1[0] ?? '', text: text.slice(0, 8000), items, score: Math.round((items.filter((x) => x.ok).length / items.length) * 100),
    colors: [...new Set([...(/^#[0-9a-f]{6}$/.test(theme) ? [theme] : []), ...[...seen].sort((a, b) => b[1] - a[1]).map(([c]) => c)])].slice(0, 6),
    name: meta('og:site_name') || title.split(/\s[|–—-]\s/)[0]!.trim(),
  };
}
export type SiteReport = ReturnType<typeof readSite>;
export const checkSite = async (url: string) => { const page = await fetchPublic(/^https?:\/\//i.test(url) ? url : `https://${url}`); return readSite(page.html, page.url); };
