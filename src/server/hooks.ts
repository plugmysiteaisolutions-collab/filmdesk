import { createHmac, randomBytes } from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import { isIP } from 'node:net';
import { z } from 'zod';
import { isPublic, publicLookup } from '../core/sitecheck.ts';
import { type Studio, UserError } from './service.ts';

export type Hook = { url: string; secret: string; last: string; ok: boolean };
const DAYS = 7;

/** Tells another tool (n8n, Zapier, Make, a script) when a run needs a decision or is ready, with links to the files. */
export class Hooks {
  constructor(private studio: Studio) {}
  /** A studio on your own computer may call tools on that computer. A shared server may only call the public internet. */
  private get home() { return /^https?:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(this.studio.publicUrl); }
  get(ws: string) { return this.studio.store.get<Hook>(ws, 'settings', 'hook'); }
  save(ws: string, url: string) {
    if (!url.trim()) { this.studio.store.remove(ws, 'settings', 'hook'); return null; }
    const u = z.url({ protocol: /^https?$/ }).safeParse(url.trim()); if (!u.success) throw new UserError('Paste the full web address, starting with https://.');
    const host = new URL(u.data).hostname.replace(/^\[|\]$/g, ''); if (!this.home && (host === 'localhost' || (isIP(host) && !isPublic(host)))) throw new UserError('That address is not on the public internet.');
    this.studio.store.put<Hook>(ws, 'settings', 'hook', { url: u.data, secret: this.get(ws)?.secret ?? randomBytes(24).toString('base64url'), last: '', ok: true }); return this.get(ws);
  }
  /** Links in a message work for a week without signing in, for that one file. */
  link(ws: string, render: string, file: string, now = Date.now()) { const until = now + DAYS * 864e5; return `${this.studio.publicUrl}/files/${ws}/${render}/${file}?until=${until}&sig=${this.sig(ws, render, file, until)}`; }
  private sig(ws: string, render: string, file: string, until: number) { return this.studio.store.sign(`file|${ws}|${render}|${file}|${until}`); }
  opens(ws: string, render: string, file: string, until: string, sig: string) { return Number(until) > Date.now() && this.studio.store.sign(sig) === this.studio.store.sign(this.sig(ws, render, file, Number(until))); }
  async send(ws: string, event: string, data: object) {
    const h = this.get(ws); if (!h) return; const body = JSON.stringify({ event, sent: new Date().toISOString(), ...data }), sign = createHmac('sha256', h.secret).update(body).digest('hex');
    const problem = await this.post(h.url, body, sign).then(() => '', (e: Error) => e.message), now = this.get(ws);
    if (now?.url === h.url) this.studio.store.put<Hook>(ws, 'settings', 'hook', { url: h.url, secret: h.secret, ok: !problem, last: problem || `Last message was delivered on ${new Date().toISOString().slice(0, 10)}.` });
  }
  private post(url: string, body: string, sign: string) {
    const u = new URL(url), literal = u.hostname.replace(/^\[|\]$/g, ''); if (!this.home && isIP(literal) && !isPublic(literal)) return Promise.reject(new Error('That address is not on the public internet.'));
    return new Promise<void>((ok, fail) => {
      const req = (u.protocol === 'https:' ? https : http).request(u, { method: 'POST', signal: AbortSignal.timeout(15_000), headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), 'x-plug-signature': `sha256=${sign}`, 'user-agent': 'PlugStudio' }, ...(this.home ? {} : { lookup: publicLookup }) },
        (r) => { r.resume(); const s = r.statusCode ?? 0; if (s >= 200 && s < 300) ok(); else fail(new Error(`The other tool answered with error ${s}.`)); });
      req.on('error', () => fail(new Error('We could not reach that address.'))); req.end(body);
    });
  }
}
