import { randomUUID } from 'node:crypto';
import { Client } from '../core/growth.ts';
import { ANGLES, budget, GOALS, judge, type Pitch } from '../core/pitch.ts';
import { Agency as Shape, Answer, Review } from '../core/review.ts';
import { Brand, type Saved } from '../core/schema.ts';
import type { Film } from '../core/schema.ts';
import { type Render, type Studio, UserError } from './service.ts';

const today = () => new Date().toISOString().slice(0, 10);
/** An agency with many clients. Each client has a workspace of its own, and only this class looks across them. */
export class Agency {
  constructor(private studio: Studio, private of: (client: string) => string, private home: () => string) {}
  private get store() { return this.studio.store; }
  private must(id: string) { const c = this.store.get<Client>(this.home(), 'client', id); if (!c) throw new UserError('We could not find that client.', 404); return c; }
  private mine() { return Shape.parse(this.store.get<Shape>(this.home(), 'settings', 'agency') ?? {}); }
  private row(c: Saved<Client>) {
    const ws = this.of(c.id), b = this.studio.brand(ws), reviews = this.store.list<Review>(ws, 'review');
    return { id: c.id, name: c.name, website: c.website, email: c.email, logo: b?.logo ?? '', colors: (b ?? Brand.parse({ name: c.name })).colors, films: this.store.list(ws, 'film').length, campaigns: this.store.list(ws, 'pitch').length, waiting: reviews.filter((r) => !r.answer).length, change: reviews.filter((r) => r.answer === 'change').length };
  }
  overview() { const b = this.studio.brand(this.home()); return { agency: { ...this.mine(), name: this.mine().name || b?.name || '' }, logo: b?.logo ?? '', clients: this.store.list<Client>(this.home(), 'client').map((c) => this.row(c)) }; }
  save(data: unknown) { this.store.put(this.home(), 'settings', 'agency', Shape.parse(data)); return this.mine(); }
  /** A new client gets a studio with their name on it straight away. */
  add(data: unknown) {
    const c = Client.parse(data), site = Brand.shape.website.safeParse(c.website && !/^https?:\/\//i.test(c.website) ? `https://${c.website}` : c.website), saved = this.store.put(this.home(), 'client', randomUUID(), c);
    this.studio.saveBrand(this.of(saved.id), Brand.parse({ name: c.name.slice(0, 80), industry: c.industry, website: site.success ? site.data : '' })); return this.row(saved);
  }
  /** Forgets the client and says which workspace to empty. */
  drop(id: string) { this.must(id); this.store.remove(this.home(), 'plan', id); this.store.remove(this.home(), 'client', id); return this.of(id); }
  /** Everything about one client on one page: what there is, what was approved, and what the ads brought. */
  client(id: string) {
    const c = this.must(id), ws = this.of(id), made = this.store.list<Render>(ws, 'render').filter((r) => r.status === 'done' && r.quality !== 'storyboard');
    const pitches = this.store.list<Pitch>(ws, 'pitch').map((p) => { const sum = (k: 'spend' | 'clicks' | 'leads') => p.ads.reduce((n, a) => n + a[k], 0), v = judge(p), leads = sum('leads'), spend = sum('spend'), top = p.money ? budget(p).most : 0; return { id: p.id, name: p.name, ads: p.ads.length, goal: GOALS[p.ask.goal].name, spend, clicks: sum('clicks'), leads, cost: leads ? spend / leads : 0, most: top, say: v.say, best: v.best ? ANGLES[v.best].name : '' }; });
    return { ...this.row(c), brand: this.studio.brand(ws) ?? Brand.parse({ name: c.name }), filmList: this.store.list<Film>(ws, 'film').map((f) => ({ id: f.id, title: f.title, updated: f.updatedAt, made: made.some((r) => r.filmId === f.id) })), pitches, reviews: this.store.list<Review>(ws, 'review'), made: made.length };
  }
  ask(id: string, data: unknown) { this.must(id); return this.store.put(this.of(id), 'review', randomUUID(), Review.parse({ ...(data as object), sent: today(), answer: '', answered: '' })); }
  /** Writes down what the client said. A second answer replaces the first, because people change their minds. */
  answer(id: string, review: string, data: unknown) {
    this.must(id); const ws = this.of(id), r = this.store.get<Review>(ws, 'review', review); if (!r) throw new UserError('We could not find what this answer is about. It may have been deleted, or was sent from another browser.', 404);
    const a = Answer.parse({ client: id, id: review, title: r.title, ...(data as object) }); return this.store.put(ws, 'review', review, Review.parse({ ...r, answer: a.answer, note: a.note, by: a.by, answered: today() }));
  }
}
