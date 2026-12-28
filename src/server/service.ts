import { PAUSE, VoicePick } from '../core/voice.ts';
import { randomUUID } from 'node:crypto';
import { story, storyFilm, type Version } from '../core/shop.ts';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { adIdeas, AiError, brandFromSite, explainResults, reviseScene, writeFilm, writePlan } from '../ai/write.ts';
import { tokenCost } from '../core/cost.ts';
import { envChoice, languageModel, metered, PROVIDERS, type ModelChoice } from '../ai/provider.ts';
import { analyse, latest, parseResultsCsv } from '../core/analysis.ts';
import { checkFilm, score } from '../core/checks.ts';
import { draftFilm, draftPlan, formatFor } from '../core/draft.ts';
import { INDUSTRIES } from '../core/industries.ts';
import { everySize, FORMATS } from '../core/formats.ts';
import { Brand, Brief, Film, Post, Result, type Saved } from '../core/schema.ts';
import { IdeasAsk } from '../core/adideas.ts';
import { draftFromSite, pictureKey, SiteAdAsk, siteFilm } from '../core/sitead.ts';
import { checkSite, fetchPicture, readSite, studySite, type SiteReport } from '../core/sitecheck.ts';
import { STRUCTURES, structure } from '../core/structures.ts';
import { shotFor } from '../core/filming.ts';
import { workflow } from '../core/workflows.ts';
import { Growth } from './growth.ts';
import { LOOKS } from '../core/looks.ts';
import { Autopilot } from './autopilot.ts';
import { Hooks } from './hooks.ts';
import { ShopDesk } from './shop.ts';
import { Card } from '../core/cards.ts';
import { reviewCard, reviewFilm, reviewPosts, ReviewsAsk, WORKFLOW as REVIEW } from '../core/reviews.ts';
import { Play, playbook, playPosts } from '../core/playbooks.ts';
import { Finder, Spot } from '../core/reach.ts';
import { Kept, learn, NoteAsk } from '../core/rhythm.ts';
import type { Store } from './db.ts';

/** What the studio needs from its storage. A server keeps it in a database, the live site in the visitor's browser. */
export type Keep = Omit<Store, 'db'>;

/** A message that is safe and useful to show to the person. */
export class UserError extends Error { constructor(message: string, readonly status: 400 | 402 | 404 | 409 | 429 = 400) { super(message); } }

export type Asset = { name: string; type: string; ext: string; size: number };
export const RenderAsk = z.object({ filmId: z.string(), format: z.string(), look: z.enum(LOOKS).default('3d'), quality: z.enum(['storyboard', 'draft', 'final', '4k']).default('draft'), music: z.boolean().default(true), sound: z.boolean().default(false), voice: VoicePick.default(''), /** Frames a second. Only the maker in the browser uses it. */ fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).optional() });
export type RenderAsk = z.infer<typeof RenderAsk>;
export const EveryAsk = RenderAsk.extend({ /** The format on screen. The others are added to it. */ format: z.string().default('') });
export type Render = RenderAsk & { title: string; status: 'waiting' | 'running' | 'done' | 'failed' | 'stopped'; done: number; total: number; note: string; left?: number; tries?: number; /** Made on the free trial, so it carries our mark. */ marked?: boolean; files: string[]; created: string; film: Film; brand: Brand };
export type Renderer = { start(ws: string, id: string): void; stop(ws: string, id: string): void; close(): Promise<void>; has3d: boolean };
type Settings = { provider: string; model: string; key: string };

export const PlanAsk = z.object({ start: z.iso.date(), weeks: z.number().int().min(1).max(12).default(4), perWeek: z.number().int().min(1).max(7).default(3), channels: Post.shape.channel.array().min(1).max(10).default(['instagram', 'facebook', 'google']) });
export const SettingsAsk = z.object({ provider: z.enum(PROVIDERS.map((p) => p.id) as [string, ...string[]]), model: z.string().trim().min(1).max(120), key: z.string().trim().max(400).default('') });

const text = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to)), starts = (b: Uint8Array, ...x: number[]) => x.every((v, i) => b[i] === v);
const SNIFF: Array<[ext: string, type: string, test: (b: Uint8Array) => boolean]> = [
  ['png', 'image/png', (b) => starts(b, 137, 80, 78, 71, 13, 10, 26, 10)],
  ['jpg', 'image/jpeg', (b) => starts(b, 0xff, 0xd8, 0xff)],
  ['webp', 'image/webp', (b) => text(b, 0, 4) === 'RIFF' && text(b, 8, 12) === 'WEBP'],
  ['wav', 'audio/wav', (b) => text(b, 0, 4) === 'RIFF' && text(b, 8, 12) === 'WAVE'],
  ['mov', 'video/quicktime', (b) => text(b, 4, 12) === 'ftypqt  '],
  ['mp4', 'video/mp4', (b) => text(b, 4, 8) === 'ftyp' && !/heic|heix|mif1|avif/.test(text(b, 8, 12))],
  ['webm', 'video/webm', (b) => starts(b, 0x1a, 0x45, 0xdf, 0xa3)],
];

/** Everything the platform can do for one workspace. The web app, the API and the MCP server all call this. */
export class Studio {
  renderer?: Renderer; readonly growth = new Growth(this); readonly hooks = new Hooks(this); readonly autopilot = new Autopilot(this); readonly desk = new ShopDesk(this);
  /** `shopUrl` is where customers open the customer site. It can differ from the address of the studio itself. */
  constructor(readonly store: Keep, readonly publicUrl: string, readonly shopUrl = publicUrl) {}

  private must<T>(x: T | null, what: string): T { if (!x) throw new UserError(`We could not find that ${what}.`, 404); return x; }
  private limit(ws: string, what: string, n: number, text: string) { if (!this.store.spend(ws, what, n)) throw new UserError(text, 429); }

  // Brand
  brand(ws: string) { const b = this.store.get<Brand>(ws, 'brand', 'main'); return b && { ...b, ...Brand.parse(b) }; }
  private needBrand(ws: string) { const b = this.brand(ws); if (!b) throw new UserError('Set up your brand first, so films use your facts, colors and voice.'); return b; }
  saveBrand(ws: string, data: unknown) { return this.store.put(ws, 'brand', 'main', Brand.parse(data)); }

  // AI
  private choice(ws: string): ModelChoice | null { const s = this.store.get<Settings>(ws, 'settings', 'ai'); return s ? { provider: s.provider, model: s.model, key: this.store.open(s.key) } : envChoice(); }
  ai(ws: string) { const c = this.choice(ws); return { ready: !!c, provider: c?.provider ?? '', model: c?.model ?? '', own: !!this.store.get(ws, 'settings', 'ai') }; }
  saveAi(ws: string, data: unknown) {
    const s = SettingsAsk.parse(data), old = this.store.get<Settings>(ws, 'settings', 'ai');
    if (!s.key && old?.provider !== s.provider) throw new UserError('Paste the key for this provider.');
    this.store.put(ws, 'settings', 'ai', { ...s, key: s.key ? this.store.seal(s.key) : old!.key }); return this.ai(ws);
  }
  removeAi(ws: string) { this.store.remove(ws, 'settings', 'ai'); return this.ai(ws); }
  model(ws: string) {
    const c = this.choice(ws); if (!c) throw new UserError('Connect an AI model first, under Connect.');
    this.limit(ws, 'ai', Number(process.env.AI_DAILY_LIMIT || 200), 'You reached the daily limit for AI writing. It resets at midnight UTC.');
    // Every answer is metered, and writing stops when the month's cap is used up.
    const cap = this.desk.shop(ws).costs.aiCap; if (this.store.costThisMonth(ws, 'ai') >= cap) throw new UserError(`AI writing reached this month’s limit of $${cap}. Raise it under Film orders, or write it yourself.`, 429);
    return metered(languageModel(c), (input, output) => this.store.addCost(ws, 'ai', 'writing', tokenCost(c.model, input, output)));
  }

  // Website check
  async checkWebsite(ws: string, url: string, html?: string) {
    this.limit(ws, 'site', 60, 'You reached the daily limit for website checks.');
    const report = html ? readSite(html, url) : await checkSite(url).catch((e) => { throw new UserError(e instanceof Error ? e.message : 'We could not read that site.'); });
    const { text: _, ...keep } = report; this.store.put(ws, 'site', 'latest', { ...keep, checked: new Date().toISOString() });
    return report;
  }
  site(ws: string) { return this.store.get<Omit<SiteReport, 'text'> & { checked: string }>(ws, 'site', 'latest'); }
  /** Suggests a brand profile from a website. Nothing is saved until the owner has read it. */
  async suggestBrand(ws: string, url: string) {
    const site = await this.checkWebsite(ws, url), color = site.colors[0];
    const base = { name: site.name.slice(0, 80), website: site.url, what: (site.description || site.heading).slice(0, 400), ...(color ? { colors: { ...Brand.shape.colors.parse(undefined), primary: color, ...(site.colors[1] ? { accent: site.colors[1] } : {}) } } : {}) };
    if (!this.ai(ws).ready) return { brand: Brand.partial().parse(base), site, by: 'site' as const };
    const g = await brandFromSite(this.model(ws), site, INDUSTRIES.map((i) => i.id));
    const pick = (v: string, n: number, fall = '') => (v.trim() || fall).slice(0, n);
    return { by: 'ai' as const, site, brand: Brand.partial().parse({ ...base, name: pick(g.name, 80, base.name), what: pick(g.what, 400, base.what), audience: pick(g.audience, 300), location: pick(g.location, 120), offer: pick(g.offer, 300), action: pick(g.action, 120), industry: INDUSTRIES.some((i) => i.id === g.industry) ? g.industry : 'other', proof: g.facts.slice(0, 12).map((f) => f.slice(0, 240)) }) };
  }

  // An ad from a website
  /** Reads the page and drafts the ad from its own words. Nothing is saved until the owner has checked it. */
  async readForAd(ws: string, url: string) {
    this.limit(ws, 'site', 60, 'You reached the daily limit for website checks.');
    return draftFromSite(await studySite(url).catch((e) => { throw new UserError(e instanceof Error ? e.message : 'We could not read that site.'); }));
  }
  /** Three ads written by AI from what the website says and shows. */
  async writeSiteAds(ws: string, data: unknown) { return adIdeas(this.ai(ws).ready ? this.model(ws) : null, IdeasAsk.parse(data)); }
  /** Saves one picture from a website. The same picture is only saved once. */
  async addSitePicture(ws: string, url: string) {
    const name = `site-${pictureKey(url)}`, old = this.assets(ws).find((a) => a.name === name); if (old) return old;
    this.limit(ws, 'site-picture', 300, 'You reached the daily limit for pictures from websites.');
    const body = await fetchPicture(url).catch((e) => { throw new UserError(e instanceof Error ? e.message : 'We could not load that picture.'); });
    return this.addAsset(ws, name, body);
  }
  makeSiteAd(ws: string, data: unknown) {
    const ask = SiteAdAsk.parse(data), pics = [...ask.shots.map((s) => s.picture), ask.logo].filter(Boolean); for (const p of pics) this.asset(ws, p);
    const film = siteFilm(ask), old = this.brand(ws);
    if (!old || ask.keep) { this.saveBrand(ws, { ...old, name: ask.name, website: ask.website, ...(ask.colors ? { colors: ask.colors } : {}), ...(ask.logo ? { logo: ask.logo } : {}), ...(ask.end ? { action: ask.end.replaceAll('*', '') } : {}) }); }
    return this.store.put(ws, 'film', randomUUID(), film);
  }

  // Films
  films(ws: string) { return this.store.list<Film>(ws, 'film'); }
  film(ws: string, id: string) { return this.must(this.store.get<Film>(ws, 'film', id), 'film'); }
  review(ws: string, film: Film) { const checks = checkFilm(film, this.brand(ws) ?? Brand.parse({ name: 'x' })); return { checks, score: score(checks) }; }
  private validBrief(data: unknown) {
    const b = Brief.parse(data);
    if (!STRUCTURES.some((s) => s.id === b.structure)) throw new UserError(`There is no story type called "${b.structure}".`);
    const bad = b.formats.find((id) => !FORMATS.some((f) => f.id === id)); if (bad) throw new UserError(`There is no format called "${bad}".`);
    return b;
  }
  /** Writes with the connected AI when there is one, otherwise with the built-in templates. */
  async createFilm(ws: string, briefData: unknown, useAi = true) {
    const brand = this.needBrand(ws), brief = this.validBrief(briefData), ai = useAi && this.ai(ws).ready;
    const film = ai ? await writeFilm(this.model(ws), brand, brief) : draftFilm(brand, brief);
    return { film: this.store.put(ws, 'film', randomUUID(), Film.parse(film)), by: ai ? 'ai' as const : 'template' as const };
  }
  /** A film that follows one of the six stories scene by scene, with its storyboard already being drawn. */
  createFromStory(ws: string, id: string, version: Version = {}) {
    // A business name typed on the page is enough to start, before anything is saved under "Your business".
    const brand = version.name && !this.brand(ws) ? Brand.parse({ name: version.name.slice(0, 80) }) : this.needBrand(ws), s = story(id); if (s.id !== id) throw new UserError('Pick one of the stories.');
    const film = this.store.put(ws, 'film', randomUUID(), Film.parse(storyFilm(s.id, brand, version)));
    let note = '';
    if (this.renderer) try { this.render(ws, { filmId: film.id, format: 'reel', look: this.renderer.has3d ? 'immersive' : 'motion', quality: 'storyboard', music: true }); } catch (e) { if (!(e instanceof UserError)) throw e; note = e.message; }
    return { film, note };
  }
  /** Lets another assistant save a script it wrote itself. */
  saveNewFilm(ws: string, data: unknown) { const f = Film.parse(data); this.validBrief(f.brief); return this.store.put(ws, 'film', randomUUID(), f); }
  saveFilm(ws: string, id: string, data: unknown, version?: number) { const { site } = this.film(ws, id), { site: _, ...rest } = Film.parse(data), f: Film = site ? { ...rest, site } : rest; this.validBrief(f.brief); return this.store.put(ws, 'film', id, f, version); }
  removeFilm(ws: string, id: string) { if (!this.store.remove(ws, 'film', id)) this.must(null, 'film'); }
  async revise(ws: string, id: string, sceneId: string, request: string) {
    const film = this.film(ws, id); this.must(film.scenes.find((s) => s.id === sceneId) ?? null, 'scene');
    const scene = await reviseScene(this.model(ws), this.needBrand(ws), film, sceneId, request.slice(0, 600));
    return this.store.put(ws, 'film', id, Film.parse({ ...film, scenes: film.scenes.map((s) => (s.id === sceneId ? scene : s)) }), film.version);
  }
  /** Same film, different opening line, so two versions can be tested against each other. */
  testVersion(ws: string, id: string, hook: string) {
    const film = this.film(ws, id), line = z.string().trim().min(1).max(140).parse(hook), first = film.scenes[0]!;
    return this.store.put(ws, 'film', randomUUID(), Film.parse({ ...film, title: `Test: ${line.replaceAll('*', '')}`.slice(0, 120), status: 'draft', scenes: [{ ...first, headline: line, voice: line.replaceAll('*', '') }, ...film.scenes.slice(1)] }));
  }
  script(ws: string, id: string) {
    const f = this.film(ws, id), clean = (s: string) => s.replaceAll('*', ''); let at = 0;
    const stamp = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    return [`# ${f.title}`, `${workflow(f.workflow)?.name ?? structure(f.brief.structure).name}, ${f.scenes.reduce((n, s) => n + s.seconds, 0)} seconds`, ...f.scenes.map((s, i) => { const from = at; at += s.seconds; return `## ${i + 1}. ${s.role} (${stamp(from)} to ${stamp(at)})\n\n**On screen:** ${clean(s.headline)}${s.sub ? `\n\n**Small text:** ${s.sub}` : ''}\n\n**Voice:** ${s.voice || 'None'}\n\n**Picture:** ${s.visual}${s.items.length ? `: ${s.items.join('; ')}` : ''}${shotFor(f.workflow, s.role) ? `\n\n**Film this:** ${shotFor(f.workflow, s.role)}${s.photo || s.assets.length ? ' (added)' : ''}` : ''}`; }), '## Other openings to test', ...f.hooks.map((h) => `- ${clean(h)}`), '## Caption', f.caption, f.hashtags.map((h) => `#${h}`).join(' ')].join('\n\n');
  }
  subtitles(ws: string, id: string) {
    const t = (s: number) => new Date(s * 1000).toISOString().slice(11, 23).replace('.', ','); let at = 0;
    return this.film(ws, id).scenes.map((s) => { const a = at; at += s.seconds; return [a, at, (s.voice !== PAUSE && s.voice) || s.headline.replaceAll('*', '')] as const; }).filter((x) => x[2]).map(([a, b, x], i) => `${i + 1}\n${t(a)} --> ${t(b)}\n${x}\n`).join('\n');
  }

  // Calendar
  posts(ws: string) { const links = this.store.links(ws); return this.store.list<Post>(ws, 'post').sort((a, b) => a.date.localeCompare(b.date)).map((p) => { const l = links.get(p.id); return { ...p, link: l ? `${this.publicUrl}/l/${l.code}` : '', clicks: l?.clicks ?? 0 }; }); }
  savePost(ws: string, data: unknown, id?: string) {
    const p = Post.parse(data); if (p.filmId) this.film(ws, p.filmId); if (p.cardId) this.must(this.store.get(ws, 'card', p.cardId), 'picture'); if (id) this.must(this.store.get(ws, 'post', id), 'post');
    const saved = this.store.put(ws, 'post', id ?? randomUUID(), p); let to = '';
    if (p.destination) { const u = new URL(p.destination); for (const [k, v] of [['utm_source', p.channel], ['utm_medium', 'video'], ['utm_campaign', p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)]] as const) if (!u.searchParams.has(k)) u.searchParams.set(k, v); to = u.href; }
    this.store.setLink(ws, saved.id, to); return this.posts(ws).find((x) => x.id === saved.id)!;
  }
  removePost(ws: string, id: string) { if (!this.store.remove(ws, 'post', id)) this.must(null, 'post'); this.store.setLink(ws, id, ''); for (const r of this.store.list<Result>(ws, 'result')) if (r.postId === id) this.store.remove(ws, 'result', r.id); }
  /** Suggests a plan. The owner chooses which ideas to add to the calendar. */
  async plan(ws: string, data: unknown) {
    const ask = PlanAsk.parse(data), brand = this.needBrand(ws), slots = draftPlan(brand, ask);
    if (!this.ai(ws).ready) return { by: 'template' as const, items: slots };
    const seen = this.analysis(ws).findings.filter((f) => f.kind === 'win' || f.kind === 'next').map((f) => `${f.title}. ${f.detail}`);
    return { by: 'ai' as const, items: await writePlan(this.model(ws), brand, slots, seen) };
  }
  async filmFromPost(ws: string, id: string, structureId: string, seconds?: number) {
    const p = this.must(this.store.get<Post>(ws, 'post', id), 'post'), s = structure(structureId);
    const made = await this.createFilm(ws, { structure: s.id, topic: p.title, formats: [formatFor(p.channel)], seconds: seconds ?? Math.min(s.seconds, FORMATS.find((f) => f.id === formatFor(p.channel))!.seconds[1]), goal: s.goals[0] });
    const { id: _i, version: _v, updatedAt: _u, ...post } = p; this.savePost(ws, { ...post, filmId: made.film.id, caption: post.caption || made.film.caption }, id); return made;
  }

  // Posts and memes
  cards(ws: string) { return this.store.list<Card>(ws, 'card'); }
  saveCard(ws: string, data: unknown, id?: string) { if (id) this.must(this.store.get(ws, 'card', id), 'post'); return this.store.put(ws, 'card', id ?? randomUUID(), Card.parse(data)); }
  removeCard(ws: string, id: string) { if (!this.store.remove(ws, 'card', id)) this.must(null, 'post'); for (const p of this.store.list<Post>(ws, 'post')) if (p.cardId === id) this.store.put(ws, 'post', p.id, Post.parse({ ...p, cardId: '' })); }
  /** A video, a picture and planned posts from each real review. Everything is checked before anything is saved, and nothing is published. */
  makeReviewPosts(ws: string, data: unknown) {
    const ask = ReviewsAsk.parse(data), brand = this.needBrand(ws), had = new Set(this.films(ws).filter((f) => f.workflow === REVIEW).map((f) => f.brief.notes));
    const plans = ask.reviews.map((r) => { const film = reviewFilm(r, brand, ask.tone); if (had.has(film.brief.notes)) throw new UserError(`You already made posts from the review by ${r.name}. Look on your calendar.`, 409); had.add(film.brief.notes); return { r, film, card: reviewCard(r, brand, ask.tone) }; });
    let note = '';
    const made = plans.map(({ r, film: f, card: c }, i) => {
      const film = this.store.put(ws, 'film', randomUUID(), f), card = this.saveCard(ws, c), posts = reviewPosts(r, i, ask, brand, film.id, card.id).map((p) => this.savePost(ws, p));
      if (this.renderer && !note) try { this.render(ws, { filmId: film.id, format: 'reel', look: 'motion', quality: ask.quality, music: true }); } catch (e) { if (!(e instanceof UserError)) throw e; note = e.message; }
      return { name: r.name, filmId: film.id, cardId: card.id, posts: posts.length };
    });
    return { made, note };
  }

  // Playbooks
  plays(ws: string) { return this.store.list<Play>(ws, 'play').sort((a, b) => b.start.localeCompare(a.start)); }
  private play(ws: string, id: string) { const { id: _i, version: _v, updatedAt: _u, ...p } = this.must(this.store.get<Play>(ws, 'play', id), 'playbook'); return p; }
  startPlay(ws: string, data: unknown) { const p = Play.parse(data); this.must(playbook(p.playbook) ?? null, 'playbook'); return this.store.put(ws, 'play', randomUUID(), p); }
  tickPlay(ws: string, id: string, step: string, done: boolean) { const p = this.play(ws, id); this.must(playbook(p.playbook)?.steps.find((s) => s.id === step) ?? null, 'step'); return this.store.put<Play>(ws, 'play', id, { ...p, done: done ? [...new Set([...p.done, step])] : p.done.filter((x) => x !== step) }); }
  /** Puts the playbook's posts on the calendar once. Nothing is published. */
  planPlay(ws: string, id: string) { const p = this.play(ws, id); if (p.planned) throw new UserError('These posts are already on your calendar.', 409); const posts = playPosts(p, this.brand(ws)?.website ?? '').map((x) => this.savePost(ws, x)); this.store.put<Play>(ws, 'play', id, { ...p, planned: true }); return { added: posts.length }; }
  removePlay(ws: string, id: string) { if (!this.store.remove(ws, 'play', id)) this.must(null, 'playbook'); }

  // Get seen: posts worth answering. Nothing here sends a reply.
  reach(ws: string) {
    const kept = this.store.get<Finder>(ws, 'settings', 'finder'), b = this.brand(ws);
    return { finder: kept ? Finder.parse(kept) : Finder.parse({ town: (b?.location ?? '').split(',')[0]!.slice(0, 60), link: b?.website ?? '' }), spots: this.store.list<Spot>(ws, 'spot') };
  }
  saveFinder(ws: string, data: unknown) { return Finder.parse(this.store.put(ws, 'settings', 'finder', Finder.parse(data))); }
  saveSpot(ws: string, data: unknown, id?: string) {
    const s = Spot.parse(data); if (id) this.must(this.store.get(ws, 'spot', id), 'post');
    if (this.store.list<Spot>(ws, 'spot').some((x) => x.url === s.url && x.id !== id)) throw new UserError('You already saved this post.', 409);
    return this.store.put(ws, 'spot', id ?? randomUUID(), s);
  }
  removeSpot(ws: string, id: string) { if (!this.store.remove(ws, 'spot', id)) this.must(null, 'post'); }

  // Formats: the rhythm of a video, as numbers, and what was said about the clips made with it.
  formats(ws: string) { return this.store.list<Kept>(ws, 'format'); }
  saveFormat(ws: string, data: unknown) { if (this.formats(ws).length >= 40) throw new UserError('You have 40 formats. Remove one first.'); return this.store.put<Kept>(ws, 'format', randomUUID(), Kept.parse(data)); }
  /** One opinion on a clip made with this format. The next clip starts from the changed numbers. */
  teachFormat(ws: string, id: string, data: unknown) { const k = this.must(this.store.get<Kept>(ws, 'format', id), 'format'); return this.store.put<Kept>(ws, 'format', id, learn(Kept.parse(k), NoteAsk.parse(data))); }
  removeFormat(ws: string, id: string) { if (!this.store.remove(ws, 'format', id)) this.must(null, 'format'); }

  // Results
  results(ws: string) { return this.store.list<Result>(ws, 'result'); }
  addResult(ws: string, data: unknown) { const r = Result.parse(data); this.must(this.store.get(ws, 'post', r.postId), 'post'); return this.store.put(ws, 'result', `${r.postId}:${r.date}`, r); }
  importResults(ws: string, csv: string) {
    const got = parseResultsCsv(csv), posts = this.store.list<Post>(ws, 'post');
    if (!got.hasPost) throw new UserError('The file needs a "post" column with the post title.');
    let added = 0; const problems: string[] = [];
    got.rows.forEach((row, i) => {
      const same = posts.filter((p) => p.id === row.postId || p.title.toLowerCase() === String(row.postId).toLowerCase());
      if (same.length !== 1) return void problems.push(`Row ${i + 2}: ${same.length ? 'more than one post is' : 'no post is'} called "${row.postId}".`);
      const ok = Result.safeParse({ date: new Date().toISOString().slice(0, 10), ...row, postId: same[0]!.id });
      if (!ok.success) return void problems.push(`Row ${i + 2}: check ${ok.error.issues.map((x) => x.path.join('.')).join(', ')}.`);
      this.addResult(ws, ok.data); added++;
    });
    return { added, problems, ignored: got.ignored };
  }
  analysis(ws: string) {
    const films = new Map(this.films(ws).map((f) => [f.id, f])), byPost = Map.groupBy(this.results(ws), (r) => r.postId);
    const rows = this.posts(ws).map((p) => ({ post: p as Saved<Post>, film: films.get(p.filmId), results: byPost.get(p.id) ?? [], linkClicks: p.clicks }));
    return { ...analyse(rows), posts: rows.filter((r) => r.results.length || r.linkClicks).map((r) => ({ id: r.post.id, title: r.post.title, channel: r.post.channel, date: r.post.date, linkClicks: r.linkClicks, latest: latest(r.results) ?? null })) };
  }
  async explain(ws: string) { const a = this.analysis(ws); if (!a.totals.views) throw new UserError('Record some results first, then we can explain them.'); return explainResults(this.model(ws), this.needBrand(ws), { totals: a.totals, findings: a.findings, byStory: a.byStory, byChannel: a.byChannel }); }

  // Files
  assetPath(ws: string, id: string, ext: string) { return join(this.store.dir, 'files', ws, `${id}.${ext}`); }
  assets(ws: string) { return this.store.list<Asset>(ws, 'asset'); }
  asset(ws: string, id: string) { const a = this.must(this.store.get<Asset>(ws, 'asset', id), 'file'); return { ...a, path: this.assetPath(ws, id, a.ext) }; }
  /** `whole` is the file itself where `body` is only its first bytes. */
  addAsset(ws: string, name: string, body: Uint8Array, whole?: Blob) {
    const kind = body.length > 12 ? SNIFF.find(([, , test]) => test(body)) : undefined;
    if (!kind) throw new UserError('Use a PNG, JPG or WebP picture, or an MP4, MOV or WebM video.');
    const id = randomUUID(); mkdirSync(join(this.store.dir, 'files', ws), { recursive: true }); writeFileSync(this.assetPath(ws, id, kind[0]), (whole ?? body) as Uint8Array);
    return this.store.put<Asset>(ws, 'asset', id, { name: name.replace(/[^\w .()-]/g, '_').slice(0, 120) || 'file', type: kind[1], ext: kind[0], size: whole?.size ?? body.length });
  }
  removeAsset(ws: string, id: string) { const a = this.asset(ws, id); this.store.remove(ws, 'asset', id); rmSync(a.path, { force: true });
    const b = this.brand(ws); if (b && [b.logo, b.screens.site, b.screens.app].includes(id)) { const off = (x: string) => (x === id ? '' : x); this.saveBrand(ws, { ...b, logo: off(b.logo), screens: { ...b.screens, site: off(b.screens.site), app: off(b.screens.app) } }); } }

  // Rendering
  rendersFor(ws: string, filmId?: string) { return this.store.list<Render>(ws, 'render').filter((r) => !filmId || r.filmId === filmId).sort((a, b) => b.created.localeCompare(a.created)).map(({ film: _f, brand: _b, ...r }) => r); }
  render(ws: string, data: unknown) { const ask = RenderAsk.parse(data); return this.queue(ws, ask, this.film(ws, ask.filmId), this.needBrand(ws)); }
  /** The same film in every size: tall, 4:5, square and wide. They are made one after another. */
  renderEvery(ws: string, data: unknown) { const ask = EveryAsk.parse(data), film = this.film(ws, ask.filmId), brand = this.needBrand(ws); return everySize(ask.format || film.brief.formats[0]!).map((format, n) => this.queue(ws, { ...ask, format }, film, brand, n)); }
  /** Starts a render of any film with any brand. Customer orders use it too, because each one has its own brand. */
  queue(ws: string, ask: RenderAsk, film: Film, brand: Brand, /** Its place in a set, so the set is listed in that order. */ nth = 0) {
    if (!this.renderer) throw new UserError('Video rendering is not running on this server.');
    if (!FORMATS.some((f) => f.id === ask.format)) throw new UserError(`There is no format called "${ask.format}".`);
    if (ask.look !== 'motion' && !this.renderer.has3d) throw new UserError('3D needs Blender on this server. Use the motion look, or see the setup guide.');
    const stop = film.scenes.findIndex((s) => (s.visual === 'footage' || s.visual === 'demo') && !s.assets.length);
    if (stop >= 0) throw new UserError(`Scene ${stop + 1} needs your photo or video first.`);
    this.limit(ws, 'render', Number(process.env.RENDER_DAILY_LIMIT || 40), 'You reached the daily limit for renders.');
    const id = randomUUID();
    this.store.put<Render>(ws, 'render', id, { ...ask, title: film.title, status: 'waiting', done: 0, total: film.scenes.length, note: 'Waiting to start', files: [], created: new Date(Date.now() - nth * 1000).toISOString(), film: Film.parse(film), brand: Brand.parse(brand) });
    this.renderer.start(ws, id); return this.rendersFor(ws).find((r) => r.id === id)!;
  }
  renderStatus(ws: string, id: string) { return this.must(this.rendersFor(ws).find((r) => r.id === id) ?? null, 'render'); }
  stopRender(ws: string, id: string) { this.renderStatus(ws, id); this.renderer?.stop(ws, id); }
  renderFile(ws: string, id: string, file: string) { const r = this.renderStatus(ws, id); if (!r.files.includes(file)) this.must(null, 'file'); return join(this.store.dir, 'files', ws, 'renders', id, file); }

  home(ws: string) {
    const today = new Date().toISOString().slice(0, 10), posts = this.posts(ws), a = this.analysis(ws);
    return { brand: !!this.brand(ws), ai: this.ai(ws), has3d: !!this.renderer?.has3d, canRender: !!this.renderer, films: this.films(ws).length, next: posts.filter((p) => p.date >= today && p.status !== 'posted').slice(0, 5), late: posts.filter((p) => p.date < today && p.status === 'planned').length, totals: a.totals, findings: a.findings.slice(0, 4), site: this.site(ws), pipeline: this.growth.pipeline(ws), clients: this.growth.clients(ws).length, campaigns: this.growth.campaigns(ws).length, check: this.growth.check(ws), waiting: this.autopilot.list(ws).filter((r) => r.status === 'review').map((r) => ({ id: r.id, name: r.name, note: r.note })) };
  }
}
export { AiError };
