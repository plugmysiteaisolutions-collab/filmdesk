import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Render, Renderer, Studio } from '../server/service.ts';
import { blender, renderFilm } from './film.ts';

/** Makes one video at a time, because rendering uses the whole machine. Waiting jobs survive a restart, and a video that was being made carries on from its last frame. */
export class Queue implements Renderer {
  readonly has3d = !!blender();
  private waiting: Array<[ws: string, id: string]> = []; private now: { id: string; stop: AbortController; done: Promise<void> } | null = null; private closing = false;
  constructor(private studio: Studio) {
    for (const { id: ws } of studio.store.workspaces()) for (const r of studio.store.list<Render>(ws, 'render').reverse()) {
      const again = r.status === 'running' && (r.tries ?? 0) < 3;
      if (r.status === 'running') this.save(ws, r.id, again ? { status: 'waiting', tries: (r.tries ?? 0) + 1, note: 'Carrying on after a restart' } : { status: 'failed', note: 'The server restarted several times while making this video.' });
      if (r.status === 'waiting' || again) this.waiting.push([ws, r.id]);
    }
    if (this.waiting.length) setImmediate(() => void this.next());
  }
  private save(ws: string, id: string, change: Partial<Render>) { const r = this.studio.store.get<Render>(ws, 'render', id); if (!r) return; const { id: _i, version: _v, updatedAt: _u, ...data } = r; this.studio.store.put<Render>(ws, 'render', id, { ...data, ...change }); }
  /** A storyboard takes minutes and someone is waiting for it, so it goes ahead of long videos that have not started. */
  start(ws: string, id: string) {
    const quick = (w: string, x: string) => this.studio.store.get<Render>(w, 'render', x)?.quality === 'storyboard', at = quick(ws, id) ? this.waiting.findIndex(([w, x]) => !quick(w, x)) : -1;
    this.waiting.splice(at < 0 ? this.waiting.length : at, 0, [ws, id]); void this.next();
  }
  /** Stops cleanly and keeps the finished frames. */
  async close() { this.closing = true; this.now?.stop.abort(); await this.now?.done; }
  stop(ws: string, id: string) {
    if (this.now?.id === id) this.now.stop.abort();
    else if (this.waiting.some(([, x]) => x === id)) { this.waiting = this.waiting.filter(([, x]) => x !== id); this.save(ws, id, { status: 'stopped', note: 'Stopped' }); }
  }
  private async next(): Promise<void> {
    if (this.now || this.closing) return; const job = this.waiting.shift(); if (!job) return; const [ws, id] = job, r = this.studio.store.get<Render>(ws, 'render', id); if (!r) return this.next();
    const stop = new AbortController(), dir = join(this.studio.store.dir, 'files', ws, 'renders', id); let ended = () => {}; this.now = { id, stop, done: new Promise((ok) => { ended = ok; }) }; mkdirSync(dir, { recursive: true }); let last = 0; const pace: Array<[t: number, done: number]> = [];
    /** Seconds left, from the last few minutes of work. */
    const left = (done: number, total: number) => { const t = Date.now(); pace.push([t, done]); while (pace.length > 2 && t - pace[0]![0] > 180_000) pace.shift(); const [t0, d0] = pace[0]!; return t - t0 > 15_000 && done > d0 ? Math.round(((total - done) * (t - t0)) / (done - d0) / 1000) : undefined; };
    const began = Date.now();
    try {
      this.save(ws, id, { status: 'running', note: 'Starting' });
      const files = await renderFilm({ ...r, dir, keep: () => this.closing, asset: (a) => this.studio.asset(ws, a) }, (done, total, note) => { if (Date.now() - last > 700) { last = Date.now(); this.save(ws, id, { done, total, note, left: left(done, total) }); } }, stop.signal);
      this.save(ws, id, { status: 'done', done: 1, total: 1, note: 'Ready', left: 0, files });
    } catch (e) {
      if (this.closing) { this.save(ws, id, { status: 'waiting', note: 'Carrying on after a restart' }); return; }
      if (!stop.signal.aborted) console.error('Render failed:', e); rmSync(dir, { recursive: true, force: true });
      this.save(ws, id, stop.signal.aborted ? { status: 'stopped', note: 'Stopped' } : { status: 'failed', note: 'This video could not be made. The server log has the details.' });
    } finally { this.studio.store.addCost(ws, 'render', r.filmId, (Date.now() - began) / 1000); ended(); this.now = null; void this.next(); }
  }
}
