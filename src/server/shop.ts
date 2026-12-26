import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import type { Brand, Film, Saved } from '../core/schema.ts';
import { filmCost, renderHours } from '../core/cost.ts';
import { creditsFor, includes, JoinAsk, Make, makeBrand, makeChecks, makeFilm, type Member, type Order, OrderAsk, quote, Shop } from '../core/shop.ts';
import { type Render, type Studio, UserError } from './service.ts';

/** Pictures arrive inside the order, so a stranger can never upload a file without one. */
const Picture = z.string().max(9_000_000, 'Pictures can be up to 6 MB').regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'Use a PNG, JPG or WebP picture').optional();
const Uploads = z.object({ logo: Picture, picture: Picture }).default({});
type Uploads = z.infer<typeof Uploads>;
export const PriceAsk = z.object({ price: z.number().min(0).max(1e6), payUrl: Shop.shape.payUrl, note: z.string().trim().max(600).default('') });
type Stored = Order & { payUrl: string };

/** Orders saved by an earlier version lack newer fields. */
const whole = <T extends Stored>(o: T): T => ({ ...o, make: { ...o.make, clips: o.make.clips ?? [] } });

/** The customer site: anyone can order a film, and the owner decides the price, starts the work and hands it over. */
export class ShopDesk {
  constructor(private studio: Studio) {}
  private get store() { return this.studio.store; }

  // The site
  shop(ws: string) { return Shop.parse(this.store.get<Shop>(ws, 'settings', 'shop') ?? {}); }
  /** One site for each server. Turning it on in one workspace turns it off in the others. */
  save(ws: string, data: unknown) {
    const s = Shop.parse(data), ids = new Set(s.packages.map((p) => p.id)); if (ids.size < s.packages.length) throw new UserError('Two packages have the same id.');
    if (s.on) for (const w of this.store.workspaces()) if (w.id !== ws && this.shop(w.id).on) this.store.put(w.id, 'settings', 'shop', { ...this.shop(w.id), on: false });
    this.store.put(ws, 'settings', 'shop', s); return this.desk(ws);
  }
  private open() { const w = this.store.workspaces().find((x) => this.shop(x.id).on); if (!w) throw new UserError('This site is closed right now.', 404); return w.id; }
  info() { const { name, email, extraShape, extraOpening, packages, plans } = this.shop(this.open()); return { name, email, extraShape, extraOpening, packages, plans }; }
  desk(ws: string) { const s = this.shop(ws); return { shop: s, costs: s.packages.map((p) => { const n = p.shapes * p.openings; return { id: p.id, ...filmCost(s.costs, p.price, renderHours(p, n)) }; }), spent: { ai: this.store.costThisMonth(ws, 'ai'), hours: this.store.costThisMonth(ws, 'render') / 3600 }, members: this.members(ws), link: `${this.studio.shopUrl}/make`, orders: this.store.list<Stored>(ws, 'order').map(whole).sort((a, b) => b.created.localeCompare(a.created)).map((o) => this.owner(ws, o)) }; }

  // Monthly members: a private link with a set number of credits, counted by calendar month
  private used(ws: string, code: string) { const month = new Date().toISOString().slice(0, 7); return this.store.list<Stored>(ws, 'order').filter((o) => o.member === code && o.credits && o.created.startsWith(month) && (o.status !== 'closed' || o.paidAt)).reduce((n, o) => n + o.credits, 0); }
  private members(ws: string) { return this.store.list<Member>(ws, 'member').sort((a, b) => b.created.localeCompare(a.created)).map((m) => ({ ...m, used: this.used(ws, m.code), link: `${this.studio.shopUrl}/make#member/${m.code}` })); }
  /** Someone asks for a monthly plan. Nothing is charged, and the link works only after the owner turns it on. */
  join(data: unknown) {
    const ws = this.open(), a = JoinAsk.parse(data), p = this.shop(ws).plans.find((x) => x.id === a.plan); if (!p) throw new UserError('Pick a plan.'); if (!this.store.spend(ws, 'join', 100)) throw new UserError('Please try again tomorrow.', 429);
    if (p.quote && a.need.length < 10) throw new UserError('Tell us what you need, so we can price it.'); const code = randomBytes(12).toString('base64url');
    this.store.put<Member>(ws, 'member', code, { ...a, code, status: 'asked', price: p.price, credits: p.credits, created: new Date().toISOString() }); void this.studio.hooks.send(ws, 'member.asked', { member: { ...a } }).catch((e) => console.error('Message to the other tool failed:', e)); return { ok: true, name: this.shop(ws).name };
  }
  setMember(ws: string, code: string, data: unknown) {
    const { id: _i, version: _v, updatedAt: _u, ...m } = this.member(ws, code), a = z.object({ status: z.enum(['on', 'off']), price: z.number().min(0).max(1e6), credits: z.number().int().min(0).max(5000) }).partial().parse(data), n = { ...m, ...a };
    if (n.status === 'on') this.store.setShare(code, ws, 'member', code); else this.store.dropShare(code); this.store.put<Member>(ws, 'member', code, n); return this.desk(ws);
  }
  private member(ws: string, code: string) { const m = this.store.get<Member>(ws, 'member', code); if (!m) throw new UserError('We could not find that member.', 404); return m; }
  membership(code: string) { const s = this.store.share(code, 'member'); if (!s) throw new UserError('This member link is not active. Write to us and we will help.', 404); const m = this.member(s.workspace, s.target), plan = this.shop(s.workspace).plans.find((p) => p.id === m.plan), d = new Date(); return { code, name: m.name, business: m.business, email: m.email, plan: plan?.name ?? 'Monthly', credits: m.credits, left: Math.max(0, m.credits - this.used(s.workspace, code)), resets: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10) }; }

  // Reading an order
  private must(ws: string, code: string) { const o = this.store.get<Stored>(ws, 'order', code); if (!o) throw new UserError('We could not find that order.', 404); return whole(o); }
  private find(code: string) { const s = this.store.share(code, 'order'); if (!s) throw new UserError('We could not find that order. Check the link.', 404); return { ws: s.workspace, o: this.must(s.workspace, s.target) }; }
  private keep(ws: string, code: string, change: Partial<Stored>) { const { id: _i, version: _v, updatedAt: _u, ...o } = this.must(ws, code); return this.store.put<Stored>(ws, 'order', code, { ...o, ...change }); }
  private render(ws: string, id: string) { return id ? this.store.get<Render>(ws, 'render', id) : null; }
  private pack(ws: string, id: string) { return this.shop(ws).packages.find((p) => p.id === id) ?? null; }
  /** Where the order stands. Finished pictures and videos move it on by themselves. */
  private stage(ws: string, o: Stored): Order['status'] {
    if (o.status === 'draft' && this.render(ws, o.boardId)?.status === 'done') return 'review';
    if (o.status === 'making' && o.videoIds.length && o.videoIds.every((v) => this.render(ws, v)?.status === 'done')) return 'check'; return o.status;
  }
  private view(ws: string, o: Saved<Stored>) {
    const p = this.pack(ws, o.package), row = (id: string) => { const r = this.render(ws, id); return r ? { id: r.id, title: r.title, format: r.format, status: r.status, done: r.done, total: r.total, note: r.note, left: r.left, files: r.files } : null; }, film = makeFilm(o.make);
    return { code: o.code, status: this.stage(ws, o), created: o.created, make: o.make, film, brand: makeBrand(o.make), package: p ? { name: p.name, includes: includes(p, o.make.formats.length, o.openings), rounds: p.rounds, days: p.days } : null, openings: o.openings, price: o.price, credits: o.credits ?? 0, quoted: o.quoted, note: o.note, requests: o.requests, roundsLeft: Math.max(0, (p?.rounds ?? 0) - o.requests.length), approvedBy: o.approvedBy, approvedAt: o.approvedAt, paidAt: o.paidAt, payUrl: o.payUrl || this.shop(ws).payUrl, board: row(o.boardId), videos: o.videoIds.map(row).filter((x) => !!x), revision: o.boardOf };
  }
  /** What this order costs: measured once its videos are made, estimated before that. */
  private cost(ws: string, o: Stored) { const s = this.shop(ws), p = this.pack(ws, o.package), n = o.make.formats.length * o.openings, spent = this.store.costOf(ws, 'render', `order:${o.code}`) / 3600, made = ['check', 'done'].includes(this.stage(ws, o)); return { made, ...filmCost(s.costs, o.price, made || !p ? spent : Math.max(spent, renderHours(p, n))) }; }
  private owner(ws: string, o: Saved<Stored>) { return { ...this.view(ws, o), cost: this.cost(ws, o), member: o.member ? this.store.get<Member>(ws, 'member', o.member)?.name ?? '' : '', contact: o.contact, notes: o.notes, budget: o.budget, link: `${this.studio.shopUrl}/make#order/${o.code}`, checks: makeChecks(o.make) }; }
  /** What the customer sees. Videos stay hidden until the owner has checked them. */
  public(code: string) { const { ws, o } = this.find(code), v = this.view(ws, o), done = v.status === 'done'; return { ...v, status: v.status === 'check' ? 'check' as const : v.status, videos: done ? v.videos : v.videos.map((x) => ({ ...x, files: [] })), payUrl: v.status === 'approved' ? v.payUrl : '' }; }
  get(ws: string, code: string) { return this.owner(ws, this.must(ws, code)); }

  // The customer's side
  private pictures(ws: string, m: Make, up: Uploads, old?: Make): Make {
    // Ids from the browser are ignored, so nobody can point an order at someone else's file.
    const add = (name: 'logo' | 'picture') => { const x = up[name]; if (x) return this.studio.addAsset(ws, `${m.name} ${name}`, Buffer.from(x.slice(x.indexOf(',') + 1), 'base64')).id; return m[name] ? old?.[name] ?? '' : ''; };
    return { ...m, logo: add('logo'), picture: add('picture'), clips: old?.clips ?? [] };
  }
  /** Says no before a big file is read, when the order cannot take another clip. */
  clipRoom(code: string) {
    const { ws, o } = this.find(code);
    if (!['draft', 'review'].includes(this.stage(ws, o))) throw new UserError('This film is already approved. Write to us and we will help.', 409);
    if (o.make.clips.length >= 3) throw new UserError('A film takes up to three clips. Remove one first.', 409); return { ws, o };
  }
  /** A customer's own video. It needs their private order link, and only real video files are kept. */
  async addClip(code: string, name: string, body: Buffer) {
    const { ws } = this.clipRoom(code); if (!this.store.spend(ws, 'clip', Number(process.env.SHOP_DAILY_CLIPS || 40))) throw new UserError('We have a lot of uploads today. Please try again tomorrow.', 429);
    const a = this.studio.addAsset(ws, name, body);
    const seconds = a.type.startsWith('video/') ? await promisify(execFile)('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file', '-show_entries', 'format=duration', '-of', 'csv=p=0', this.studio.asset(ws, a.id).path], { timeout: 30_000 }).then((r) => Number(r.stdout), () => 0) : 0;
    // Looked up again, because another upload may have finished while this one was being read.
    let o: Stored; try { if (!(seconds >= 1 && seconds <= 60)) throw new UserError('Use an MP4, MOV or WebM video between 1 and 60 seconds long.'); o = this.clipRoom(code).o; } catch (e) { this.studio.removeAsset(ws, a.id); throw e; }
    this.keep(ws, code, { make: { ...o.make, clips: [...o.make.clips, { id: a.id, seconds }] } }); this.draw(ws, code); this.tell(ws, code, 'order.changed'); return this.public(code);
  }
  removeClip(code: string, id: string) {
    const { ws, o } = this.find(code); if (!['draft', 'review'].includes(this.stage(ws, o))) throw new UserError('This film is already approved. Write to us and we will help.', 409);
    if (!o.make.clips.some((c) => c.id === id)) throw new UserError('There is nothing here.', 404);
    this.keep(ws, code, { make: { ...o.make, clips: o.make.clips.filter((c) => c.id !== id) } }); this.studio.removeAsset(ws, id); this.draw(ws, code); return this.public(code);
  }
  create(data: unknown) {
    const ws = this.open(), { uploads, ...rest } = z.object({ uploads: Uploads }).loose().parse(data), ask = OrderAsk.parse(rest), shop = this.shop(ws), p = shop.packages.find((x) => x.id === ask.package); if (!p) throw new UserError('Pick a package.');
    if (!this.store.spend(ws, 'order', 100)) throw new UserError('We have a lot of orders today. Please try again tomorrow.', 429);
    const make = this.pictures(ws, { ...ask.make, length: p.full ? ask.make.length : 'short' }, uploads), code = randomBytes(12).toString('base64url'), q = quote(shop, p, make.formats.length, ask.openings);
    // Members pay with credits. An order their plan does not cover gets the normal price instead.
    const m = ask.member ? this.membership(ask.member) : null, need = m && ask.useCredits ? creditsFor(p, make.formats.length, ask.openings) : 0; if (need && m && need > m.left) throw new UserError(`This film takes ${need} credits and you have ${m.left} left this month. Pick a smaller film or pay for this one.`, 409);
    this.store.setShare(code, ws, 'order', code);
    this.store.put<Stored>(ws, 'order', code, { ...ask, make, code, status: 'draft', price: need ? 0 : q.total, credits: need, quoted: !!need || !p.from, created: new Date().toISOString(), boardId: '', boardOf: '', videoIds: [], requests: [], approvedBy: '', approvedAt: '', paidAt: '', note: '', payUrl: '' });
    // Drawing costs computer time, so only so many strangers get one a day without the owner.
    if (this.store.spend(ws, 'order-board', Number(process.env.SHOP_DAILY_BOARDS || 20))) this.draw(ws, code); this.tell(ws, code, 'order.new'); return this.public(code);
  }
  private draw(ws: string, code: string) {
    const o = this.must(ws, code), p = this.pack(ws, o.package), has3d = !!this.studio.renderer?.has3d; if (!this.studio.renderer) return;
    const film = makeFilm(o.make), old = this.render(ws, o.boardId); if (old && ['waiting', 'running'].includes(old.status)) this.studio.stopRender(ws, old.id);
    const b = this.studio.queue(ws, { filmId: `order:${code}`, format: o.make.formats[0]!, look: p?.look === 'motion' || !has3d ? 'motion' : 'immersive', quality: 'storyboard', music: false, sound: false }, film, makeBrand(o.make)); this.keep(ws, code, { boardId: b.id, boardOf: randomBytes(6).toString('hex'), status: 'draft' });
  }
  /** A round of changes: new words, a new look, or a written request. */
  revise(code: string, data: unknown) {
    const { ws, o } = this.find(code), r = z.object({ make: Make.optional(), text: z.string().trim().max(1000).default(''), uploads: Uploads }).parse(data), v = this.public(code);
    if (!['draft', 'review'].includes(v.status)) throw new UserError('This film is already approved. Write to us and we will help.', 409); if (!r.make && !r.text) throw new UserError('Change something or tell us what to change.');
    if (!v.roundsLeft) throw new UserError('You have used the changes in this package. Write to us and we will sort it out.', 409);
    // Shapes were part of the price, so they stay as ordered.
    const make = r.make ? { ...this.pictures(ws, r.make, r.uploads, o.make), formats: o.make.formats, length: o.make.length } : o.make;
    this.keep(ws, code, { make, requests: [...o.requests, { at: new Date().toISOString(), text: r.text || 'Changed the words or the look' }] }); if (r.make) this.draw(ws, code); this.tell(ws, code, 'order.changed'); return this.public(code);
  }
  /** Says yes to this storyboard at this price. `revision` is the one the customer was looking at. */
  approve(code: string, name: string, revision: string, price: number) {
    const { ws, o } = this.find(code), v = this.public(code), by = z.string().trim().min(2, 'Type your full name').max(120).parse(name);
    if (v.status !== 'review') throw new UserError(v.status === 'draft' ? 'The storyboard is not ready yet.' : 'This film is already approved.', 409); if (!o.quoted) throw new UserError('We will send your price first.', 409);
    if (revision !== o.boardOf || price !== o.price) throw new UserError('The storyboard or the price changed since you opened this page. Reload it and look again.', 409);
    this.keep(ws, code, { status: 'approved', approvedBy: by, approvedAt: new Date().toISOString() }); this.tell(ws, code, 'order.approved'); if (o.credits) this.paid(ws, code); return this.public(code);
  }
  /** A file the customer may open: the storyboard at any time, videos once they are handed over, and their own pictures. */
  file(code: string, render: string, file: string) {
    const { ws, o } = this.find(code); if (render === 'own') { const id = file === 'logo' ? o.make.logo : file === 'picture' ? o.make.picture : o.make.clips.find((_, i) => file === `clip${i}`)?.id ?? ''; if (!id) throw new UserError('There is nothing here.', 404); return this.studio.asset(ws, id).path; }
    if (render !== o.boardId && !(o.status === 'done' && o.videoIds.includes(render))) throw new UserError('There is nothing here.', 404); return this.studio.renderFile(ws, render, file);
  }

  // The owner's side
  board(ws: string, code: string) { if (!['draft', 'review'].includes(this.get(ws, code).status)) throw new UserError('This order is already approved.', 409); this.draw(ws, code); return this.get(ws, code); }
  price(ws: string, code: string, data: unknown) { const a = PriceAsk.parse(data); if (!['draft', 'review'].includes(this.get(ws, code).status)) throw new UserError('The customer already agreed to a price.', 409); this.keep(ws, code, { ...a, quoted: true }); return this.get(ws, code); }
  edit(ws: string, code: string, data: unknown) { const o = this.must(ws, code), m = Make.parse(data); if (!['draft', 'review'].includes(this.get(ws, code).status)) throw new UserError('This order is already approved.', 409); this.keep(ws, code, { make: { ...m, logo: o.make.logo, picture: o.make.picture, formats: o.make.formats, clips: o.make.clips } }); this.draw(ws, code); return this.get(ws, code); }
  /** The money arrived, so the real work starts: one video for each shape and opening. */
  paid(ws: string, code: string) {
    const o = this.must(ws, code); if (o.status !== 'approved') throw new UserError('The customer has to approve the storyboard first.', 409); const p = this.pack(ws, o.package), motion = p?.look === 'motion', brand = makeBrand(o.make);
    if (!motion && !this.studio.renderer?.has3d) throw new UserError('3D needs Blender on this server. See the setup guide.');
    const films: Film[] = [o.make.opening, ...[0, 1, 2].filter((x) => x !== o.make.opening)].slice(0, o.openings).map((x, i) => ({ ...makeFilm(o.make, x), title: o.openings > 1 ? `${o.make.name}, opening ${i + 1}` : o.make.name }));
    this.keep(ws, code, { status: 'making', paidAt: new Date().toISOString() });
    for (const f of films) for (const shape of o.make.formats) this.start(ws, code, f, shape, motion ? 'motion' : 'immersive', p?.quality ?? 'final', brand); this.tell(ws, code, 'order.paid'); return this.get(ws, code);
  }
  private start(ws: string, code: string, film: Film, format: string, look: 'motion' | 'immersive', quality: 'final' | '4k', brand: Brand) { const v = this.studio.queue(ws, { filmId: `order:${code}`, format, look, quality, music: true, sound: film.scenes.some((s) => s.visual === 'footage' && s.assets.length > 0) }, film, brand); this.keep(ws, code, { videoIds: [...this.must(ws, code).videoIds, v.id] }); }
  /** Starts the videos that failed or were stopped once more. */
  again(ws: string, code: string) {
    const o = this.must(ws, code); if (o.status !== 'making') throw new UserError('Nothing to retry on this order.', 409);
    const bad = o.videoIds.flatMap((id) => { const r = this.render(ws, id); return r && ['failed', 'stopped'].includes(r.status) ? [r] : []; }); if (!bad.length) throw new UserError('Nothing to retry on this order.', 409);
    this.keep(ws, code, { videoIds: o.videoIds.filter((id) => !bad.some((b) => b.id === id)) }); for (const r of bad) this.start(ws, code, r.film, r.format, r.look === 'motion' ? 'motion' : 'immersive', r.quality === '4k' ? '4k' : 'final', r.brand); return this.get(ws, code);
  }
  deliver(ws: string, code: string) { if (this.get(ws, code).status !== 'check') throw new UserError('The videos are not finished yet.', 409); this.keep(ws, code, { status: 'done' }); this.tell(ws, code, 'order.done'); return this.get(ws, code); }
  /** Closes the order and stops its work. The customer's link ends too. */
  close(ws: string, code: string) { const o = this.must(ws, code); for (const id of [o.boardId, ...o.videoIds]) { const r = this.render(ws, id); if (r && ['waiting', 'running'].includes(r.status)) this.studio.stopRender(ws, id); } this.store.dropShare(code); this.keep(ws, code, { status: 'closed' }); return this.get(ws, code); }
  private tell(ws: string, code: string, event: string) { const o = this.get(ws, code); void this.studio.hooks.send(ws, event, { order: { code, status: o.status, business: o.make.name, contact: o.contact, package: o.package?.name ?? '', price: o.price, link: o.link } }).catch((e) => console.error('Message to the other tool failed:', e)); }
}
