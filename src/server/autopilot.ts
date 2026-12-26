import { randomUUID } from 'node:crypto';
import { writeAd } from '../ai/write.ts';
import { adFilm, tidyFilm } from '../core/ad.ts';
import { lastSlot, nextSlot, ORDER, type Run, RunAsk, STARTER_TOPICS, type Step, Weekly, type WeeklyState } from '../core/autopilot.ts';
import { Blueprint, fromBlueprint, toBlueprint } from '../core/blueprint.ts';
import { Campaign, CampaignAsk } from '../core/campaign.ts';
import { FORMATS } from '../core/formats.ts';
import { Film, Post, type Saved } from '../core/schema.ts';
import { solution } from '../core/solutions.ts';
import { AiError } from '../ai/write.ts';
import { type Render, type Studio, UserError } from './service.ts';

const OPEN = ['working', 'review'];
/**
 * Takes a campaign idea all the way to finished videos on the calendar. Every step saves its result before the next one starts,
 * so a restart carries on where it stopped. It never publishes anything.
 */
export class Autopilot {
  private busy = new Set<string>(); private timer?: NodeJS.Timeout;
  constructor(private studio: Studio) {}
  private get store() { return this.studio.store; }
  /** Looks for work every two seconds. Rendering and AI writing do the slow part elsewhere. */
  begin() { this.timer ??= setInterval(() => void this.beat(), 2000); (this.timer as { unref?(): void }).unref?.(); }
  end() { clearInterval(this.timer); this.timer = undefined; }
  async beat(now = new Date()) {
    await Promise.all(this.store.workspaces().flatMap(({ id: ws }) => {
      try { this.weeklyStart(ws, now); } catch (e) { console.error('Weekly run failed to start:', e); }
      return this.store.list<Run>(ws, 'run').filter((r) => r.status === 'working').map((r) => this.advance(ws, r.id));
    }));
  }

  // Reading
  private must(ws: string, id: string) { const r = this.store.get<Run>(ws, 'run', id); if (!r) throw new UserError('We could not find that run.', 404); return r; }
  private renders(ws: string, ids: string[]) { return ids.flatMap((id) => { const r = this.store.get<Render>(ws, 'render', id); if (!r) return []; const { film: _f, brand: _b, ...row } = r; return [row]; }); }
  private view(ws: string, r: Saved<Run>) {
    const film = r.filmId ? this.store.get<Film>(ws, 'film', r.filmId) : null, board = this.renders(ws, r.boardId ? [r.boardId] : [])[0] ?? null, videos = this.renders(ws, r.videoIds), posts = r.postIds.length ? this.studio.posts(ws).filter((p) => r.postIds.includes(p.id)) : [];
    return { ...r, board, videos, posts, seconds: film?.scenes.reduce((n, s) => n + s.seconds, 0) ?? 0, scenes: film?.scenes.map((s) => ({ id: s.id, role: s.role, headline: s.headline, sub: s.sub })) ?? [], hooks: film?.hooks ?? [], caption: film?.caption ?? '', changed: !!film && !!r.boardId && film.version !== r.boardVersion };
  }
  list(ws: string) { return this.store.list<Run>(ws, 'run').sort((a, b) => b.created.localeCompare(a.created)).map((r) => this.view(ws, r)); }
  get(ws: string, id: string) { return this.view(ws, this.must(ws, id)); }

  // Starting and steering
  start(ws: string, data: unknown, by: Run['by'] = 'person') {
    const ask = RunAsk.parse(data), brand = this.studio.brand(ws); if (!brand) throw new UserError('Set up your company profile first.');
    const bad = ask.solutions.find((x) => !solution(x)); if (bad) throw new UserError(`There is no solution called "${bad}".`);
    const shape = ask.formats.find((x) => !FORMATS.some((f) => f.id === x)); if (shape) throw new UserError(`There is no format called "${shape}".`);
    if (ask.blueprint) this.blueprint(ws, ask.blueprint);
    if (!this.studio.renderer) throw new UserError('Video rendering is not running on this server.');
    if (ask.look !== 'motion' && !this.studio.renderer.has3d) throw new UserError('3D needs Blender on this server. Use the motion look, or see the setup guide.');
    const turn = this.store.list<Run>(ws, 'run').filter((r) => r.ask.solutions[0] === ask.solutions[0]).length, id = randomUUID();
    this.store.put<Run>(ws, 'run', id, { ask, name: ask.name || (ask.blueprint ? this.blueprint(ws, ask.blueprint).name : 'New run'), status: 'working', step: 'message', note: 'Starting', by, created: new Date().toISOString(), turn, log: {}, campaignId: '', filmId: '', boardId: '', boardVersion: 0, videoIds: [], postIds: [], fixes: [] });
    void this.advance(ws, id); return this.get(ws, id);
  }
  /** The person has seen the storyboard and wants the video. */
  approve(ws: string, id: string) {
    const r = this.must(ws, id); if (r.status !== 'review') throw new UserError('This run is not waiting for you.', 409);
    if (r.step === 'check') { const film = this.studio.film(ws, r.filmId), left = tidyFilm(film, this.studio.brand(ws)!).left; if (left.length) throw new UserError(`Fix this in the script first. ${left[0]}`); this.save(ws, id, { status: 'working', fixes: [] }); }
    else this.move(ws, id, 'video', 'Approved'); void this.advance(ws, id); return this.get(ws, id);
  }
  /** After script changes: check again and draw a new storyboard. A request is given to the AI first. */
  async redo(ws: string, id: string, request = '') {
    const r = this.must(ws, id); if (r.status === 'working') throw new UserError('Stop this run before you change it.', 409); if (!r.filmId || !this.store.get(ws, 'film', r.filmId)) throw new UserError('The script for this run is gone. Start a new run.', 409);
    if (request.trim()) { if (!this.studio.ai(ws).ready) throw new UserError('Connect an AI model to change the script by request, or edit it yourself.'); const film = this.studio.film(ws, r.filmId); this.studio.saveFilm(ws, r.filmId, await writeAd(this.studio.model(ws), this.studio.brand(ws)!, film, request.trim().slice(0, 1000)), film.version); }
    this.save(ws, id, { status: 'working', step: 'check', note: 'Checking your changes', boardId: '', videoIds: [], fixes: [] }); void this.advance(ws, id); return this.get(ws, id);
  }
  /** Tries the step that failed or was stopped once more. */
  retry(ws: string, id: string) { const r = this.must(ws, id); if (r.status !== 'failed' && r.status !== 'stopped') throw new UserError('This run has nothing to retry.', 409); const good = (x: string) => this.store.get<Render>(ws, 'render', x)?.status === 'done'; this.save(ws, id, { status: 'working', note: 'Trying again', ...(good(r.boardId) ? {} : { boardId: '' }), videoIds: r.videoIds.filter(good) }); void this.advance(ws, id); return this.get(ws, id); }
  stop(ws: string, id: string) { const r = this.must(ws, id); if (!OPEN.includes(r.status)) return this.get(ws, id); this.save(ws, id, { status: 'stopped', note: 'Stopped' }); for (const x of this.renders(ws, [r.boardId, ...r.videoIds])) if (x.status === 'waiting' || x.status === 'running') this.studio.stopRender(ws, x.id); return this.get(ws, id); }
  /** Removes the run only. Its script, campaign, videos and posts stay. */
  remove(ws: string, id: string) { this.stop(ws, id); this.store.remove(ws, 'run', id); }

  // The steps
  private save(ws: string, id: string, change: Partial<Run>) { const { id: _i, version: _v, updatedAt: _u, ...r } = this.must(ws, id); this.store.put<Run>(ws, 'run', id, { ...r, ...change }); }
  private move(ws: string, id: string, to: Step | 'done', note: string, change: Partial<Run> = {}) { const r = this.must(ws, id); this.save(ws, id, { ...change, log: { ...r.log, [r.step]: { at: new Date().toISOString(), note } }, ...(to === 'done' ? { status: 'done', note: 'Ready' } : { status: 'working', step: to, note: '' }) }); }
  /** Runs steps until one has to wait. Only one call works on a run at a time. */
  async advance(ws: string, id: string) {
    const lock = `${ws}/${id}`; if (this.busy.has(lock)) return; this.busy.add(lock);
    try { for (let k = 0; k <= ORDER.length; k++) { const r = this.store.get<Run>(ws, 'run', id); if (!r || r.status !== 'working' || !(await this.step(ws, r))) break; } }
    catch (e) { const known = e instanceof UserError || e instanceof AiError; if (!known) console.error('Run failed:', e); if (this.store.get<Run>(ws, 'run', id)?.status === 'working') this.save(ws, id, { status: 'failed', note: known ? (e as Error).message : 'Something went wrong. The server log has the details.' }); this.tell(ws, id, 'run.failed'); }
    finally { this.busy.delete(lock); }
  }
  /** True when the run moved on, false when it has to wait. */
  private async step(ws: string, r: Saved<Run>): Promise<boolean> {
    const { id, ask } = r, s = this.studio, brand = s.brand(ws)!, still = () => this.store.get<Run>(ws, 'run', id)?.status === 'working', ai = s.ai(ws).ready;
    switch (r.step) {
      case 'message': {
        this.save(ws, id, { note: ai ? 'Writing the message with AI' : 'Writing the message' });
        const { campaign: c } = await s.growth.createCampaign(ws, CampaignAsk.parse({ ...ask, name: ask.name || (ask.blueprint ? r.name : '') })); if (!still()) return false;
        this.move(ws, id, 'script', `Page, ${c.emails.length} emails, ${c.posts.length} posts and ${c.ads.length} ads`, { campaignId: c.id, name: c.name }); return true;
      }
      case 'script': {
        this.save(ws, id, { note: ai ? 'Writing the script with AI' : 'Writing the script' }); const c = s.growth.campaign(ws, r.campaignId);
        const plan = ask.blueprint ? this.blueprint(ws, ask.blueprint) : null;
        let film = plan ? fromBlueprint(plan, brand, c.name, ask.formats) : adFilm(brand, { ...ask, name: c.name, action: c.page.action, caption: c.posts[0] ?? '', turn: r.turn }); if (ai && !plan) film = await writeAd(s.model(ws), brand, film, `Speak to this customer: ${c.message}`); if (!still()) return false;
        const saved = s.saveNewFilm(ws, film); this.store.put(ws, 'campaign', c.id, Campaign.parse({ ...c, filmId: saved.id })); this.move(ws, id, 'check', `${film.scenes.length} scenes, ${film.scenes.reduce((n, x) => n + x.seconds, 0)} seconds`, { filmId: saved.id }); return true;
      }
      case 'check': {
        const film = s.film(ws, r.filmId), t = tidyFilm(film, brand); if (t.changed.length) s.saveFilm(ws, film.id, t.film);
        if (t.left.length) { this.save(ws, id, { status: 'review', fixes: t.left, note: 'The script needs you' }); this.tell(ws, id, 'run.review'); return false; }
        this.move(ws, id, 'storyboard', t.changed.join('. ') || 'Nothing to fix'); return true;
      }
      case 'storyboard': {
        if (!r.boardId) { const film = s.film(ws, r.filmId), b = s.render(ws, { filmId: film.id, format: ask.formats[0], look: ask.look, quality: 'storyboard' }); this.save(ws, id, { boardId: b.id, boardVersion: film.version, note: 'Drawing one picture for each scene' }); return false; }
        const b = this.finished(ws, [r.boardId], 'storyboard'); if (!b) return false; this.move(ws, id, 'approve', `${b[0]!.files.length} pictures`); return true;
      }
      case 'approve': if (!ask.review) { this.move(ws, id, 'video', 'Went ahead without stopping'); return true; } this.save(ws, id, { status: 'review', note: 'The storyboard is ready for you' }); this.tell(ws, id, 'run.review'); return false;
      case 'video': {
        const made = new Set(this.renders(ws, r.videoIds).map((v) => v.format)), next = ask.formats.filter((f) => !made.has(f));
        // The id of each video is saved as it starts, so a restart never makes the same one twice.
        for (const f of next) { const v = s.render(ws, { filmId: r.filmId, format: f, look: ask.look, quality: ask.quality, music: ask.music }); this.save(ws, id, { videoIds: [...this.must(ws, id).videoIds, v.id], note: 'Making the video' }); }
        if (next.length) return false; const v = this.finished(ws, r.videoIds, 'video'); if (!v) return false; this.move(ws, id, 'calendar', `${v.length} ${v.length === 1 ? 'video' : 'videos'}`); return true;
      }
      case 'calendar': {
        const c = s.growth.campaign(ws, r.campaignId), film = s.film(ws, r.filmId), tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10), from = ask.start && ask.start >= tomorrow ? ask.start : tomorrow, on = (n: number) => { const d = new Date(`${from}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
        const base = { destination: brand.website, status: 'planned' }, posts = ask.channels.flatMap((channel, k) => [{ ...base, title: c.name.slice(0, 160), channel, date: on(k), caption: film.caption, filmId: film.id }, ...c.posts.slice(1).filter(Boolean).map((caption, i) => ({ ...base, title: `${c.name}, post ${i + 2}`.slice(0, 160), channel, date: on(k + Math.ceil((i + 1) * 3.5)), caption, filmId: '' }))]);
        const ids = posts.map((p) => s.savePost(ws, Post.parse(p)).id); this.store.put(ws, 'film', film.id, Film.parse({ ...film, status: 'ready' }));
        this.move(ws, id, 'done', ids.length ? `${ids.length} posts from ${from}` : 'No channel chosen', { postIds: ids }); this.tell(ws, id, 'run.done'); return false;
      }
    }
  }
  /** The renders when all are done, null while any is still going. */
  private finished(ws: string, ids: string[], what: string) {
    const list = this.renders(ws, ids); if (list.length < ids.length) throw new UserError(`The ${what} is gone. Try this step again.`);
    const bad = list.find((r) => r.status === 'failed' || r.status === 'stopped'); if (bad) throw new UserError(bad.status === 'stopped' ? `The ${what} was stopped.` : `The ${what} could not be made. Try this step again.`);
    return list.every((r) => r.status === 'done') ? list : null;
  }
  private tell(ws: string, id: string, event: string) {
    const r = this.get(ws, id), files = (x: { id: string; files: string[]; format: string; quality: string }) => x.files.map((f) => ({ file: f, format: x.format, quality: x.quality, url: this.studio.hooks.link(ws, x.id, f) }));
    void this.studio.hooks.send(ws, event, { run: { id: r.id, name: r.name, status: r.status, note: r.note, open: `${this.studio.publicUrl}/#autopilot/${r.id}` }, caption: r.caption, storyboard: r.board ? files(r.board) : [], videos: r.videos.flatMap(files), posts: r.posts.map((p) => ({ title: p.title, channel: p.channel, date: p.date, caption: p.caption, link: p.link || p.destination, hasVideo: !!p.filmId })) }).catch((e) => console.error('Message to the other tool failed:', e));
  }

  // Blueprints: a film worth repeating, with its script, pictures and settings
  blueprints(ws: string) { return this.store.list<Blueprint>(ws, 'blueprint').sort((a, b) => a.name.localeCompare(b.name)); }
  blueprint(ws: string, id: string) { const b = this.store.get<Blueprint>(ws, 'blueprint', id); if (!b) throw new UserError('We could not find that blueprint.', 404); return b; }
  saveBlueprint(ws: string, runId: string, name = '', about = '') {
    const r = this.must(ws, runId), brand = this.studio.brand(ws)!; if (!r.filmId) throw new UserError('This run has no script yet.', 409); const { name: _n, start: _s, blueprint: _b, ...ask } = r.ask;
    return this.store.put(ws, 'blueprint', randomUUID(), toBlueprint(name.trim() || r.name, about, this.studio.film(ws, r.filmId), ask, brand));
  }
  /** Takes a blueprint file from another workspace. Anything it does not recognise is refused. */
  importBlueprint(ws: string, data: unknown) { const ok = Blueprint.safeParse(data); if (!ok.success) throw new UserError('That file is not a Plug Studio blueprint.'); return this.store.put(ws, 'blueprint', randomUUID(), ok.data); }
  removeBlueprint(ws: string, id: string) { this.blueprint(ws, id); this.store.remove(ws, 'blueprint', id); }

  // Weekly
  weekly(ws: string, now = new Date()) { const w = this.store.get<WeeklyState>(ws, 'settings', 'weekly'); return w ? { ...w, upcoming: w.on ? nextSlot(now, w.weekday, w.hour).toISOString() : '' } : null; }
  starter() { return Weekly.parse({ topics: STARTER_TOPICS, make: {} }); }
  saveWeekly(ws: string, data: unknown, now = new Date()) {
    const w = Weekly.parse(data), old = this.store.get<WeeklyState>(ws, 'settings', 'weekly'), bad = w.topics.flatMap((t) => t.solutions).find((x) => !solution(x)); if (bad) throw new UserError(`There is no solution called "${bad}".`);
    // Turning it on, or moving the day, waits for the next slot instead of starting at once.
    const same = old?.on && w.on && old.weekday === w.weekday && old.hour === w.hour; this.store.put<WeeklyState>(ws, 'settings', 'weekly', { ...w, next: (old?.next ?? 0) % w.topics.length, last: same ? old.last : now.toISOString(), note: '' }); return this.weekly(ws, now);
  }
  private weeklyStart(ws: string, now: Date) {
    const w = this.store.get<WeeklyState>(ws, 'settings', 'weekly'); if (!w?.on || lastSlot(now, w.weekday, w.hour).toISOString() <= w.last) return;
    const { id: _i, version: _v, updatedAt: _u, ...keep } = w, mark = (x: Partial<WeeklyState>) => this.store.put<WeeklyState>(ws, 'settings', 'weekly', { ...keep, last: now.toISOString(), ...x });
    if (this.store.list<Run>(ws, 'run').filter((r) => r.by === 'weekly' && OPEN.includes(r.status)).length >= 3) return void mark({ note: 'Skipped one week, because three weekly runs are still open.' });
    mark({ next: (w.next + 1) % w.topics.length, note: '' }); try { this.start(ws, { ...w.make, ...w.topics[w.next % w.topics.length] }, 'weekly'); } catch (e) { mark({ note: e instanceof UserError ? e.message : 'The weekly run could not start.' }); if (!(e instanceof UserError)) throw e; }
  }
}
