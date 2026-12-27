import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { checkFilm } from '../src/core/checks.ts';
import { format } from '../src/core/formats.ts';
import { guessFrom, PRESETS, presetFor } from '../src/core/presets.ts';
import { Brand } from '../src/core/schema.ts';
import { draftFromSite, MOST, pictureKey, siteFilm, star } from '../src/core/sitead.ts';
import { fetchPicture, pictureType, readSite } from '../src/core/sitecheck.ts';
import { styled } from '../src/core/styles.ts';
import { sceneHtml } from '../src/render/stage.ts';
import { Store } from '../src/server/db.ts';
import { Studio } from '../src/server/service.ts';
import handler from '../src/site/api.ts';

const PAGE = `<title>Braid Bakery | Berkeley</title><meta property="og:image" content="/share.jpg"><meta name="theme-color" content="#ffffff">
<style>.a{color:#cf2e2e}.b{color:#0b543b}.hero{background:url('/hero.webp')}</style>
<script type="application/ld+json">{"@type":"Bakery","logo":"https:\\/\\/x.com\\/l.png","address":{"addressLocality":"Berkeley"}}</script>
<nav><h3>Not this heading</h3><img src="/logo.png" alt="Our logo"></nav><h1>Artisan babka, made from scratch.</h1><h2>🍞 Triple Chocolate</h2><h2>Contact us</h2><h2>What is in the box?</h2><h3>Lemon Poppyseed</h3>
<img src="/a-300x200.jpg" srcset="/a-300x200.jpg 300w, /a-1200x800.jpg 1200w" alt="Babka"><img src="/a-600x400.jpg"><img src="/icon-cart.png"><img src="/x.svg"><img src="data:image/png;base64,AA"><img src="/partner.png" alt="Partner logo"><img src="/tiny.jpg" width="40">
<p>Free delivery over $30</p><a href="/x"><b>Box of six</b><i>$24</i></a><p>We raised $6M this year</p><a href="/order">Order now →</a><footer><h2>Footer heading</h2></footer>`;
const read = (html = PAGE) => readSite(html, 'https://www.braid.example/shop');
const shot = (picture: string, text = 'Triple *Chocolate*') => ({ picture, text });
const ask = { name: 'Braid Bakery', website: 'https://braid.example/', shots: [shot('p1')], confirmed: true as const };

describe('reading a website for an ad', () => {
  const r = read();
  it('finds each picture once, in its largest size, and leaves out icons and logos', () => { expect(r.pictures).toEqual([{ url: 'https://www.braid.example/share.jpg', alt: '', near: '', share: true }, { url: 'https://www.braid.example/a-1200x800.jpg', alt: 'Babka', near: '', share: false }, { url: 'https://www.braid.example/hero.webp', alt: '', near: '', share: false }]); expect(r.logos).toEqual(['https://www.braid.example/logo.png', 'https://x.com/l.png']); });
  it('keeps the page’s own words', () => { expect(r.points).toEqual(['Triple Chocolate', 'What is in the box?', 'Lemon Poppyseed']); expect(r.offers).toEqual(['Free delivery over $30', 'Box of six $24']); expect(r.asks).toEqual(['Order now']); expect(r.town).toBe('Berkeley'); });
  it('knows the name beside a picture, and does not guess', () => {
    const r = read('<h1>Fresh every day.</h1><h2>Our breads</h2><ul><li><a><img src="/1.jpg"></a><div><h3>Lemon Poppyseed</h3></div></li><li><a><img src="/2.jpg"></a><div><h3>Triple Chocolate</h3></div></li></ul><section><img src="/3.jpg"></section>');
    expect(r.pictures.map((p) => p.near)).toEqual(['Lemon Poppyseed', 'Triple Chocolate', '']); expect(draftFromSite(r).lines).toEqual(['Our breads']);
  });
  it('leaves out white, and colors every WordPress page lists', () => expect(r.colors).toEqual(['#0b543b']));
  it('drafts from what is there, with questions last', () => { const d = draftFromSite(r); expect(d.name).toBe('Braid Bakery'); expect(d.openings[0]).toBe('Artisan babka, made from scratch.'); expect(d.lines).toEqual(['Triple Chocolate', 'Lemon Poppyseed', 'What is in the box?']); expect(d.address).toBe('braid.example'); });
  it('still gives a start for an empty page', () => { const d = draftFromSite(readSite('<div id="root"></div>', 'https://app.example/')); expect(d.name).toBe('app.example'); expect(d.openings).toEqual(['Meet app.example.']); expect(d.pictures).toEqual([]); expect(d.ends).toHaveLength(1); });
  it('shortens a long name, and never cuts a sentence in the middle', () => { const d = draftFromSite(read('<title>Freckle: A Kids Phone Built for Real-World Adventure</title><h1>Sales data for every U.S. market that you could want, from the source. And more besides that.</h1>')); expect(d.name).toBe('Freckle'); expect(d.openings).toEqual(['Sales data for every U.S. market that you could want, from the source.', 'Meet Freckle.']); });
});

describe('the ad', () => {
  it('is only the words that were approved', () => {
    const f = siteFilm({ ...ask, shots: [shot('p1', 'One *line*'), { ...shot('p2', ''), whole: true }], offer: 'Free delivery', end: 'Order *now*' });
    expect(f.scenes.map((s) => [s.visual, s.headline])).toEqual([['footage', 'One *line*'], ['demo', ''], ['words', 'Free delivery'], ['words', 'Order *now*']]); expect(f.scenes.at(-1)!.sub).toBe('Braid Bakery, braid.example'); expect(f.caption).toBe('One line\n\nFree delivery\n\nOrder now: braid.example');
    for (const s of f.scenes) expect(sceneHtml(s, Brand.parse({ name: 'x' }), format('reel'), (x) => x)).toContain(s.headline.split(' ')[0]!); expect(checkFilm(f, Brand.parse({ name: 'x' })).filter((c) => c.level === 'fix')).toEqual([]);
  });
  it('can end on a light background, for a dark logo', () => { expect(siteFilm(ask).scenes.at(-1)!.tone).toBe('dark'); expect(siteFilm({ ...ask, ending: 'light' }).scenes.at(-1)!.tone).toBe('light'); });
  it('gives a longer line more time', () => { const [a, b] = siteFilm({ ...ask, shots: [shot('p1', 'Short'), shot('p2', 'A much longer line that somebody needs a moment to read')] }).scenes; expect(b!.seconds).toBeGreaterThan(a!.seconds); });
  it('needs a yes, a picture, and no more than six', () => { expect(() => siteFilm({ ...ask, confirmed: false as never })).toThrow(/Tick the box/); expect(() => siteFilm({ ...ask, shots: [] })).toThrow(); expect(() => siteFilm({ ...ask, shots: Array.from({ length: MOST + 1 }, () => shot('p')) })).toThrow(); });
  it('stars the end of a line', () => { expect(star('Fresh *bread* every single morning')).toBe('Fresh bread every *single morning*'); expect(star('Babka')).toBe('*Babka*'); expect(star('')).toBe(''); });
});

describe('a look for each kind of business', () => {
  it('guesses from the clearest text first', () => { expect(draftFromSite(read()).niche).toBe('restaurant'); expect(guessFrom(['Gursha Ethiopian Kitchen']).id).toBe('restaurant'); expect(guessFrom(['Bay Kitchens and Baths']).id).toBe('construction'); expect(guessFrom(['Northwind', 'Software for clinics']).id).toBe('saas'); expect(guessFrom(['Essence Jiu-Jitsu', 'A school for all levels']).id).toBe('fitness'); expect(guessFrom(['Zed', 'Hello']).id).toBe('other'); });
  it('sets lettering and music, and lets a person change the lettering', () => {
    const f = siteFilm({ ...ask, niche: 'fitness', accent: '#c8ff4d' }); expect(f).toMatchObject({ style: 'captions-bold', accent: '#c8ff4d' }); expect(f.scenes[0]!.items).toEqual(['music: pulse']); expect(f.scenes[1]!.items).toEqual(['logo']);
    expect(siteFilm({ ...ask, niche: 'fitness', style: 'cinema' }).style).toBe('cinema'); expect(siteFilm(ask)).toMatchObject({ style: 'cinema-clean', accent: '' }); expect(() => siteFilm({ ...ask, niche: 'nope' })).toThrow();
  });
  it('can wear every one of them', () => { for (const p of PRESETS) expect(siteFilm({ ...ask, niche: p.id }).style, p.id).toBe(p.look); });
  it('keeps the logo on the last card in every lettering', () => { const b = Brand.parse({ name: 'x', logo: 'mark' }); for (const p of PRESETS) expect(sceneHtml(siteFilm({ ...ask, niche: p.id }).scenes.at(-1)!, styled(b, { style: p.look, ownColors: true }), format('reel'), (x) => x), p.id).toContain('src="mark"'); });
  it('knows a saved business', () => { expect(presetFor({ name: 'A', what: 'We fix cars', industry: 'dental' }).id).toBe('dental'); expect(presetFor({ name: 'A', what: 'We fix cars', industry: 'other' }).id).toBe('auto'); });
});

describe('pictures from a website', () => {
  it('goes by the bytes', () => { expect(pictureType(new Uint8Array([0xff, 0xd8, 0xff, 0]))).toBe('image/jpeg'); expect(pictureType(new TextEncoder().encode('RIFF0000WEBPVP8 '))).toBe('image/webp'); expect(pictureType(new TextEncoder().encode('<svg onload=alert(1)>'))).toBe(''); });
  it('never reaches a private address', async () => { for (const u of ['http://127.0.0.1/a.png', 'http://localhost/a.png', 'http://169.254.169.254/latest', 'file:///etc/passwd', 'https://example.com:22/a.png']) await expect(fetchPicture(u), u).rejects.toThrow(); });
  it('has a different key for a different address', () => { expect(pictureKey('https://a.example/1.jpg')).not.toBe(pictureKey('https://a.example/2.jpg')); expect(pictureKey('x')).toMatch(/^[0-9a-f]{16}$/); });
  it('is only handed out on our own site, with an answer people can read', async () => {
    const get = async (url: string, headers = {}) => { const res = { statusCode: 0, body: '', setHeader() {}, end(b: unknown) { this.body = String(b); } }; await handler({ url, method: 'GET', headers: { host: 'x', ...headers } } as never, res as never); return res; };
    expect((await get('/api/site-picture?url=https://example.com/a.png')).statusCode).toBe(403); const own = { 'sec-fetch-site': 'same-origin' }; expect((await get('/api/site-picture', own)).statusCode).toBe(400);
    const r = await get('/api/site-picture?url=http://127.0.0.1/a.png', own); expect(r.statusCode).toBe(422); expect(r.body).toContain('public internet');
  });
});

describe('in the studio', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sitead-')), store = new Store(dir), studio = new Studio(store, 'http://localhost'), ws = store.createWorkspace('A'); afterAll(() => { store.db.close(); rmSync(dir, { recursive: true }); });
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array(20).fill(0)]), id = studio.addAsset(ws, 'a.png', png).id;
  it('starts a new business from the website', () => { const f = studio.makeSiteAd(ws, { ...ask, shots: [shot(id)], logo: id, end: 'Order *now*' }); expect(studio.film(ws, f.id).scenes[0]!.assets).toEqual([id]); expect(studio.brand(ws)).toMatchObject({ name: 'Braid Bakery', logo: id, action: 'Order now' }); });
  it('leaves a saved business alone unless asked', () => { studio.saveBrand(ws, { ...studio.brand(ws)!, offer: 'Mine' }); studio.makeSiteAd(ws, { ...ask, name: 'Other', shots: [shot(id)] }); expect(studio.brand(ws)!.name).toBe('Braid Bakery'); studio.makeSiteAd(ws, { ...ask, name: 'Other', shots: [shot(id)], keep: true }); expect(studio.brand(ws)).toMatchObject({ name: 'Other', offer: 'Mine' }); });
  it('refuses a picture that is not in this studio', () => expect(() => studio.makeSiteAd(ws, ask)).toThrow());
});
