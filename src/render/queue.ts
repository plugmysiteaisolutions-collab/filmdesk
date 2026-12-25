import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Render, Renderer, Studio } from '../server/service.ts';
import { blender, renderFilm } from './film.ts';

/** Makes one video at a time, because rendering uses the whole machine. Waiting jobs survive a restart. */
export class Queue implements Renderer {
  readonly has3d = !!blender();
  private waiting: Array<[ws: string, id: string]> = []; private now: { id: string; stop: AbortController } | null = null;
  constructor(private studio: Studio) {
    for (const { id: ws } of studio.store.workspaces()) for (const r of studio.store.list<Render>(ws, 'render').reverse()) {
      if (r.status === 'running') this.save(ws, r.id, { status: 'failed', note: 'The server restarted. Start this video again.' });
      if (r.status === 'waiting') this.waiting.push([ws, r.id]);
    }
    if (this.waiting.length) setImmediate(() => void this.next());
  }
  private save(ws: string, id: string, change: Partial<Render>) { const r = this.studio.store.get<Render>(ws, 'render', id); if (!r) return; const { id: _i, version: _v, updatedAt: _u, ...data } = r; this.studio.store.put<Render>(ws, 'render', id, { ...data, ...change }); }
  start(ws: string, id: string) { this.waiting.push([ws, id]); void this.next(); }
  stop(ws: string, id: string) {
    if (this.now?.id === id) this.now.stop.abort();
    else if (this.waiting.some(([, x]) => x === id)) { this.waiting = this.waiting.filter(([, x]) => x !== id); this.save(ws, id, { status: 'stopped', note: 'Stopped' }); }
  }
  private async next(): Promise<void> {
    if (this.now) return; const job = this.waiting.shift(); if (!job) return; const [ws, id] = job, r = this.studio.store.get<Render>(ws, 'render', id); if (!r) return this.next();
    const stop = new AbortController(), dir = join(this.studio.store.dir, 'files', ws, 'renders', id); this.now = { id, stop }; mkdirSync(dir, { recursive: true }); let last = 0;
    try {
      this.save(ws, id, { status: 'running', note: 'Starting' });
      const files = await renderFilm({ ...r, dir, asset: (a) => this.studio.asset(ws, a) }, (done, total, note) => { if (Date.now() - last > 700) { last = Date.now(); this.save(ws, id, { done, total, note }); } }, stop.signal);
      this.save(ws, id, { status: 'done', done: 1, total: 1, note: 'Ready', files });
    } catch (e) {
      if (!stop.signal.aborted) console.error('Render failed:', e); rmSync(dir, { recursive: true, force: true });
      this.save(ws, id, stop.signal.aborted ? { status: 'stopped', note: 'Stopped' } : { status: 'failed', note: 'This video could not be made. The server log has the details.' });
    } finally { this.now = null; void this.next(); }
  }
}
