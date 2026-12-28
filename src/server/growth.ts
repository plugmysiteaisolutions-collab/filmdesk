import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { writeCampaign } from '../ai/write.ts';
import { Campaign, CampaignAsk, draftCampaign } from '../core/campaign.ts';
import { adFilm } from '../core/ad.ts';
import { assess, Client, type Deal, draftGrowthPlan, GrowthPlan, pipeline, planTotals, type PlanState } from '../core/growth.ts';
import { draftPitch, Pitch, PitchAsk } from '../core/pitch.ts';
import { Post, type Saved } from '../core/schema.ts';
import { solution } from '../core/solutions.ts';
import { type Studio, UserError } from './service.ts';

type StoredPlan = GrowthPlan & PlanState;
type Check = { code: string; on: boolean };
const today = () => new Date().toISOString().slice(0, 10), code = () => randomBytes(12).toString('base64url');

/** Business development: clients, growth plans they can accept online, a public growth check, and campaigns. */
export class Growth {
  constructor(private studio: Studio) {}
  private get store() { return this.studio.store; }
  private must<T>(x: T | null | undefined, what: string): T { if (!x) throw new UserError(`We could not find that ${what}.`, 404); return x; }
  private brand(ws: string) { const b = this.studio.brand(ws); if (!b) throw new UserError('Set up your company profile first.'); return b; }

  // Clients
  private stored(ws: string, id: string) { return this.store.get<StoredPlan>(ws, 'plan', id); }
  private deal(ws: string, c: Saved<Client>): Deal { const p = this.stored(ws, c.id); return { ...c, plan: p ? { ...planTotals(p), id: c.id, status: p.status, code: p.code, opened: p.opened, acceptedBy: p.acceptedBy, acceptedAt: p.acceptedAt } : null }; }
  clients(ws: string) { return this.store.list<Client>(ws, 'client').map((c) => this.deal(ws, c)); }
  client(ws: string, id: string) { const c = this.must(this.store.get<Client>(ws, 'client', id), 'client'), p = this.stored(ws, id); return { client: c, assessment: assess(c), plan: p, totals: p ? planTotals(p) : null, link: p?.code ? `${this.studio.publicUrl}/p/${p.code}` : '' }; }
  saveClient(ws: string, data: unknown, id?: string) { if (id) this.must(this.store.get(ws, 'client', id), 'client'); const saved = this.store.put(ws, 'client', id ?? randomUUID(), Client.parse(data)); return this.client(ws, saved.id); }
  removeClient(ws: string, id: string) { this.must(this.store.get(ws, 'client', id), 'client'); const p = this.stored(ws, id); if (p?.code) this.store.dropShare(p.code); this.store.remove(ws, 'plan', id); this.store.remove(ws, 'client', id); }
  pipeline(ws: string) { return pipeline(this.clients(ws), today()); }

  // Growth plans: one per client, stored under the client's id
  private open(ws: string, id: string) { const p = this.stored(ws, id); if (p?.status === 'accepted') throw new UserError('This plan was accepted, so it is locked. Reopen it to make changes.', 409); return p; }
  private keep(ws: string, id: string, plan: GrowthPlan, old: StoredPlan | null) { this.store.put<StoredPlan>(ws, 'plan', id, { ...plan, clientId: id, status: old?.status ?? 'draft', code: old?.code ?? '', opened: old?.opened ?? 0, acceptedBy: '', acceptedAt: '' }); return this.client(ws, id); }
  draftPlan(ws: string, id: string) { const old = this.open(ws, id), { client } = this.client(ws, id); return this.keep(ws, id, draftGrowthPlan(client, this.brand(ws)), old); }
  savePlan(ws: string, id: string, data: unknown) { const old = this.open(ws, id); this.client(ws, id); return this.keep(ws, id, GrowthPlan.parse({ ...(data as object), clientId: id }), old); }
  reopenPlan(ws: string, id: string) { const p = this.must(this.stored(ws, id), 'plan'); this.store.put<StoredPlan>(ws, 'plan', id, { ...p, status: p.code ? 'shared' : 'draft', acceptedBy: '', acceptedAt: '' }); return this.client(ws, id); }
  /** Makes a private link. Anyone with the link can read the plan and accept it. */
  sharePlan(ws: string, id: string) {
    const p = this.must(this.open(ws, id), 'plan'), { client } = this.client(ws, id), key = p.code || code(); if (!planTotals(p).items) throw new UserError('Add at least one item before you share this plan.');
    this.store.setShare(key, ws, 'plan', id); this.store.put<StoredPlan>(ws, 'plan', id, { ...p, code: key, status: 'shared' });
    if (client.stage === 'new' || client.stage === 'talking') this.store.put(ws, 'client', id, Client.parse({ ...client, stage: 'planned' })); return this.client(ws, id);
  }
  unsharePlan(ws: string, id: string) { const p = this.must(this.open(ws, id), 'plan'); if (p.code) this.store.dropShare(p.code); this.store.put<StoredPlan>(ws, 'plan', id, { ...p, code: '', status: 'draft' }); return this.client(ws, id); }
  publicPlan(key: string, count: boolean) {
    const s = this.store.share(key, 'plan'), p = s && this.stored(s.workspace, s.target), c = s && this.store.get<Client>(s.workspace, 'client', s.target); if (!s || !p || !c) return null;
    if (count) this.store.put<StoredPlan>(s.workspace, 'plan', s.target, { ...p, opened: p.opened + 1 }); return { plan: p, client: c.name, brand: this.brand(s.workspace), totals: planTotals(p), revision: p.version - p.opened };
  }
  /** Each opening saves a new version, so the text's own revision is the version minus the openings. It is the one the customer read, so nobody accepts terms that changed while they were reading. */
  acceptPlan(key: string, name: string, revision: number) {
    const s = this.store.share(key, 'plan'), p = s && this.stored(s.workspace, s.target); if (!s || !p) throw new UserError('This plan is no longer available.', 404); if (p.status === 'accepted') return;
    const by = z.string().trim().min(2, 'Type your full name to accept').max(120).parse(name); if (revision !== p.version - p.opened) throw new UserError('This plan changed since you opened it. Reload the page and read it again.', 409);
    this.store.put<StoredPlan>(s.workspace, 'plan', s.target, { ...p, status: 'accepted', acceptedBy: by, acceptedAt: new Date().toISOString() });
  }

  // Public growth check
  check(ws: string) { const c = this.store.get<Check>(ws, 'settings', 'check'); return { on: !!c?.on, link: c?.on ? `${this.studio.publicUrl}/start/${c.code}` : '' }; }
  setCheck(ws: string, on: boolean) { const old = this.store.get<Check>(ws, 'settings', 'check'), key = old?.code ?? code(); if (on) { this.brand(ws); this.store.setShare(key, ws, 'check', ws); } else this.store.dropShare(key); this.store.put<Check>(ws, 'settings', 'check', { code: key, on }); return this.check(ws); }
  checkOwner(key: string) { const s = this.store.share(key, 'check'); return s ? { ws: s.workspace, brand: this.brand(s.workspace) } : null; }
  submitCheck(key: string, data: unknown) {
    const s = this.must(this.store.share(key, 'check'), 'page'); if (!this.store.spend(s.workspace, 'check', 200)) throw new UserError('This form is busy today. Please try again tomorrow.', 429);
    const c = Client.pick({ name: true, contact: true, email: true, phone: true, website: true, industry: true, size: true, answers: true }).extend({ email: z.email('Add an email so we can reply') }).parse(data);
    this.store.put(s.workspace, 'client', randomUUID(), Client.parse({ ...c, source: 'Growth check', nextStep: 'Reply with a first idea', nextDate: today() })); return assess(c);
  }

  // One offer as a set of ads to test against each other
  pitches(ws: string) { return this.store.list<Pitch>(ws, 'pitch'); }
  pitch(ws: string, id: string) { return this.must(this.store.get<Pitch>(ws, 'pitch', id), 'ad campaign'); }
  createPitch(ws: string, data: unknown) { return this.store.put(ws, 'pitch', randomUUID(), draftPitch(this.brand(ws), PitchAsk.parse(data))); }
  savePitch(ws: string, id: string, data: unknown) { this.pitch(ws, id); return this.store.put(ws, 'pitch', id, Pitch.parse(data)); }
  removePitch(ws: string, id: string) { this.pitch(ws, id); this.store.remove(ws, 'pitch', id); }

  // Campaigns
  campaigns(ws: string) { return this.store.list<Campaign>(ws, 'campaign'); }
  campaign(ws: string, id: string) { return this.must(this.store.get<Campaign>(ws, 'campaign', id), 'campaign'); }
  async createCampaign(ws: string, data: unknown, useAi = true) {
    const ask = CampaignAsk.parse(data), brand = this.brand(ws), bad = ask.solutions.find((x) => !solution(x)); if (bad) throw new UserError(`There is no solution called "${bad}".`);
    const base = draftCampaign(brand, ask), ai = useAi && this.studio.ai(ws).ready; return { campaign: this.store.put(ws, 'campaign', randomUUID(), ai ? await writeCampaign(this.studio.model(ws), brand, base) : base), by: ai ? 'ai' as const : 'template' as const };
  }
  saveCampaign(ws: string, id: string, data: unknown) { this.campaign(ws, id); return this.store.put(ws, 'campaign', id, Campaign.parse(data)); }
  removeCampaign(ws: string, id: string) { this.campaign(ws, id); this.store.remove(ws, 'campaign', id); }
  /** A film for the campaign, on the marketing ad story, showing the chosen solutions. */
  campaignFilm(ws: string, id: string) {
    const c = this.campaign(ws, id), brand = this.brand(ws); if (c.filmId && this.store.get(ws, 'film', c.filmId)) return { filmId: c.filmId };
    const film = adFilm(brand, { name: c.name, size: c.ask.size, solutions: c.ask.solutions, offer: c.ask.offer, action: c.page.action, caption: c.posts[0] ?? '', length: 'full', formats: ['reel'], turn: 0 });
    const saved = this.studio.saveNewFilm(ws, film); this.store.put(ws, 'campaign', id, Campaign.parse({ ...c, filmId: saved.id })); return { filmId: saved.id };
  }
  /** Puts the campaign's posts on the calendar, two a week. Nothing is published. */
  schedule(ws: string, id: string, data: unknown) {
    const { start, channel } = z.object({ start: z.iso.date(), channel: Post.shape.channel }).parse(data), c = this.campaign(ws, id);
    return c.posts.filter(Boolean).map((text, i) => { const d = new Date(`${start}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + Math.floor(i * 3.5)); return this.studio.savePost(ws, { title: `${c.name}, post ${i + 1}`.slice(0, 160), channel, date: d.toISOString().slice(0, 10), caption: text, destination: this.brand(ws).website, filmId: i ? '' : c.filmId }); });
  }
}
