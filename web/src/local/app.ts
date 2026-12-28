import { safeRecord } from '../../../src/core/restore.ts';
import './node/globals.ts';
import { type Context, Hono } from 'hono';
import { z } from 'zod';
import { type Env, studioRoutes } from '../../../src/server/routes.ts';
import { type Render, type Renderer, Studio, UserError } from '../../../src/server/service.ts';
import { type Backend, useBackend } from '../api.ts';
import { access, needAccess } from '../trial.ts';
import { needMark } from './mark.ts';
import { needAd } from '../ticket.ts';
import { AiError } from './ai.ts';
import { settled, files, load, records, trouble } from './files.ts';
import { dataUrl } from './raster.ts';
import { Conflict, LocalStore } from './store.ts';
import { CLIENT, HERE, HOME, studioOf } from './whose.ts';
import { Agency } from '../../../src/server/agency.ts';

/** Makes one video at a time in this tab. Closing the tab ends it. */
class TabRenderer implements Renderer {
  readonly has3d = false; private waiting: string[] = []; private now: { id: string; stop: AbortController } | null = null;
  constructor(private studio: Studio) { for (const r of studio.store.list<Render>(HERE, 'render')) if (r.status === 'running' || r.status === 'waiting') this.save(r.id, { status: 'failed', note: 'The page was closed before this was ready. Make it again and keep the page open.' }); }
  private save(id: string, change: Partial<Render>) { const r = this.studio.store.get<Render>(HERE, 'render', id); if (!r) return; const { id: _i, version: _v, updatedAt: _u, ...data } = r; this.studio.store.put<Render>(HERE, 'render', id, { ...data, ...change }); }
  get busy() { return !!this.now; }
  start(_: string, id: string) { this.waiting.push(id); void this.next(); }
  stop(_: string, id: string) { if (this.now?.id === id) this.now.stop.abort(); else if (this.waiting.includes(id)) { this.waiting = this.waiting.filter((x) => x !== id); this.save(id, { status: 'stopped', note: 'Stopped' }); } }
  async close() { this.now?.stop.abort(); }
  private async next(): Promise<void> {
    if (this.now) return; const id = this.waiting.shift(); if (!id) return; const r = this.studio.store.get<Render>(HERE, 'render', id); if (!r) return this.next();
    const stop = new AbortController(), dir = `studio/files/${HERE}/renders/${id}`, began = Date.now(); this.now = { id, stop }; let last = 0;
    try {
      // Storyboard pictures stay free. Videos need the trial or a plan.
      if (r.quality !== 'storyboard') needAccess();
      // A website ad is paid for once, for one website. That holds for its pictures too.
      if (r.film.site) await needAd(r.film.site);
      this.save(id, { status: 'running', note: 'Starting' });
      const marked = await needMark(r.film), { makeFilm } = await import('./film.ts'), names = await makeFilm({ ...r, marked, asset: (a) => { const x = this.studio.asset(HERE, a), blob = files.get(x.path); if (!blob) throw new Error('One of your pictures is missing. Add it again.'); return { blob, type: x.type }; } }, (name, body) => files.put(`${dir}/${name}`, body), (done, total, note) => { const t = Date.now(); if (t - last > 500) { last = t; this.save(id, { done, total, note, left: done > 20 ? Math.round(((total - done) * (t - began)) / done / 1000) : undefined }); } }, stop.signal);
      this.save(id, { status: 'done', done: 1, total: 1, note: 'Ready', left: 0, files: names, marked });
    } catch (e) { files.drop(dir); if (!stop.signal.aborted) console.error(e); this.save(id, stop.signal.aborted ? { status: 'stopped', note: 'Stopped' } : { status: 'failed', note: e instanceof Error && e.message ? e.message : 'This video could not be made in this browser.' }); }
    finally { this.now = null; void this.next(); }
  }
}

const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', wav: 'audio/wav' };
const problem = (e: Error): [string, 400 | 404 | 409 | 429 | 500 | 502] => e instanceof z.ZodError ? [e.issues.map((i) => i.message).join('. '), 400] : e instanceof UserError ? [e.message, e.status as 400] : e instanceof AiError ? [e.message, 502] : e instanceof Conflict ? [e.message, 409] : ['Something went wrong. Reload the page and try again.', 500];

/** Only one tab may hold the studio, so two tabs cannot overwrite each other's work. */
const alone = (take: boolean) => new Promise<boolean>((ok) => {
  if (!navigator.locks) return ok(true);
  // When another tab takes the studio over, this one reloads and shows that it has moved.
  void navigator.locks.request('filmdesk-studio', take ? { steal: true } : { ifAvailable: true }, (lock) => { ok(!!lock); return lock ? new Promise(() => {}) : undefined; }).catch(() => location.reload());
});

/** Someone without an account is asked to sign up before a video is lined up, so no failed video is left behind. Storyboards stay free. */
function asksFirst(path: string, init: RequestInit) {
  if (path !== '/renders' || init.method !== 'POST' || !access().again || String(init.body).includes('"quality":"storyboard"')) return null;
  try { needAccess(); return null; } catch (e) { return Response.json({ error: (e as Error).message }, { status: 402 }); }
}
/** Starts the whole studio inside this page and points the pages at it. Returns false when another tab has it open. */
export async function startStudio(take = false): Promise<boolean> {
  // A reload can start before the old page has let go, so ask again for a second.
  let mine = await alone(take); for (let i = 0; !mine && i < 5; i++) { await new Promise((r) => setTimeout(r, 200)); mine = await alone(false); } if (!mine) return false; await load();
  const store = new LocalStore(), studio = new Studio(store, location.origin), app = new Hono<Env>(), renderer = new TabRenderer(studio); studio.renderer = renderer;
  app.onError((e, c) => { const [error, status] = problem(e); if (status === 500) console.error(e); return c.json({ error }, status); });
  // The list of clients belongs to the agency. Everything else belongs to whoever's studio is open, or to the client a page asks for by name.
  app.use(async (c, next) => { const of = c.req.header('x-client') ?? '', path = new URL(c.req.url).pathname; c.set('ws', /^\/(clients|pipeline|agency)(\/|$)/.test(path) ? HOME : of && CLIENT.test(studioOf(of)) ? studioOf(of) : HERE); await next(); });
  const agency = new Agency(studio, studioOf, () => HOME), logoUrl = (ws: string, id: string) => { try { const a = studio.asset(ws, id); return id ? files.url(a.path, a.type) : ''; } catch { return ''; } };
  app.get('/agency', (c) => { const x = agency.overview(); return c.json({ ...x, logo: logoUrl(HOME, x.logo), clients: x.clients.map((k) => ({ ...k, logo: logoUrl(studioOf(k.id), k.logo) })) }); });
  app.put('/agency', async (c) => c.json(agency.save(await c.req.json())));
  app.post('/agency/clients', async (c) => c.json(agency.add(await c.req.json())));
  app.delete('/agency/clients/:id', (c) => { const ws = agency.drop(c.req.param('id')); for (const k of [...records.entries()].map(([x]) => x)) if (k.startsWith(`${ws}|`)) records.drop(k); files.drop(`studio/files/${ws}`); return c.json({ ok: true }); });
  app.get('/agency/clients/:id', (c) => { const x = agency.client(c.req.param('id')); return c.json({ ...x, logo: logoUrl(studioOf(x.id), x.logo) }); });
  app.post('/agency/clients/:id/reviews', async (c) => c.json(agency.ask(c.req.param('id'), await c.req.json())));
  app.put('/agency/clients/:id/reviews/:review', async (c) => c.json(agency.answer(c.req.param('id'), c.req.param('review'), await c.req.json())));
  app.post('/assets', async (c) => { const body = await c.req.blob(); if (body.size > 2_000_000_000) throw new UserError('Files can be up to 2 GB.');
    // A minute of 4K can be hundreds of megabytes, so only its first bytes are read here and the rest stays on the disk.
    return c.json(studio.addAsset(c.get('ws'), c.req.query('name') ?? 'file', new Uint8Array(await body.slice(0, 64).arrayBuffer()), body)); });
  app.use('/site/ad', async (c, next) => { const { website } = (await c.req.raw.clone().json().catch(() => ({}))) as { website?: string }; await needAd(String(website ?? '')).catch((e: Error) => { throw new UserError(e.message); }); await next(); });
  studioRoutes(app, studio, (c: Context) => c.body(null, 204), location.origin); app.notFound((c) => c.json({ error: 'There is nothing here.' }, 404));
  addEventListener('beforeunload', (e) => { if (renderer.busy) e.preventDefault(); });
  const made = new Map<string, [text: string, url: string]>(), page = (key: string, text: string, type: string) => { const old = made.get(key); if (old?.[0] === text) return old[1]; if (old) URL.revokeObjectURL(old[1]); const url = URL.createObjectURL(new Blob([text], { type })); made.set(key, [text, url]); return url; };
  const backend: Backend = {
    live: true, trouble, fetch: async (path, init) => asksFirst(path, init) ?? app.fetch(new Request(`http://studio${path}`, init)),
    file(path) {
      const [, kind = '', id = '', name = ''] = path.split('?')[0]!.split('/').map(decodeURIComponent);
      try {
        if (kind === 'assets') { const a = studio.asset(HERE, id); return files.url(a.path, a.type); }
        if (kind === 'renders') return files.url(studio.renderFile(HERE, id, name), TYPES[name.split('.').at(-1)!] ?? '');
        if (name === 'script.md') return page(path, studio.script(HERE, id), 'text/markdown'); if (name === 'subtitles.srt') return page(path, studio.subtitles(HERE, id), 'application/x-subrip');
        if (kind === 'blueprints') { const { id: _i, version: _v, updatedAt: _u, ...b } = studio.autopilot.blueprint(HERE, id); return page(path, JSON.stringify(b, null, 2), 'application/json'); }
      } catch { /* It was deleted a moment ago. */ } return '';
    },
    async backup() { const kept: Record<string, string> = {}; for (const [k, b] of files.list()) if (!k.includes('/renders/')) kept[k] = await dataUrl(b); return new Blob([JSON.stringify({ kind: 'filmdesk-studio', version: 1, records: Object.fromEntries([...records.entries()].filter(([k]) => !k.includes('|render|'))), files: kept })], { type: 'application/json' }); },
    async restore(file) {
      const Copy = z.object({ kind: z.literal('filmdesk-studio'), records: z.record(z.string().regex(/^(mine|c-[a-z0-9-]{8,60})\|[a-z-]+\|/), z.object({ data: z.record(z.string(), z.unknown()), version: z.number(), updated: z.string() })), files: z.record(z.string().regex(/^studio\/files\/(mine|c-[a-z0-9-]{8,60})\/(?!.*\.\.)/), z.string().startsWith('data:')) }), got = Copy.safeParse(await file.text().then(JSON.parse).catch(() => null)); if (!got.success || !Object.values(got.data.records).every((v) => safeRecord(v.data))) throw new Error('That file is not a copy of a studio.');
      for (const [k, v] of Object.entries(got.data.records)) records.put(k, v); for (const [k, v] of Object.entries(got.data.files)) { const [head = '', body = ''] = v.split(','); files.put(k, new Blob([Uint8Array.from(atob(body), (x) => x.charCodeAt(0))], { type: /^data:([\w/+.-]+)/.exec(head)?.[1] ?? '' })); }
      await settled();
    },
  };
  useBackend(backend); studio.autopilot.begin(); return true;
}
