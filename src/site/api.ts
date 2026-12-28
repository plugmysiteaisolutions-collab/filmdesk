import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { BuyAsk, payPage, receipt } from './checkout.ts';
import { sale } from './ticket.ts';
import { checkSite, studySite, fetchPicture, pictureType, SiteError } from '../core/sitecheck.ts';
import { codeEnds, readPass } from './access.ts';
import { suggest } from './suggest.ts';
import { research } from './research.ts';
import { sendFile, video } from './video.ts';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { publish, ready, who as whoIs } from './publish.ts';

/** What getfilmdesk.com does on a server: pass requests and trial sign-ups to the team, check access, and read a website a visitor names. */
export const CRM = process.env.LEAD_URL || 'https://plugmysite.com/api/contact';
const text = (max: number) => z.string().trim().max(max);
export const LeadAsk = z.object({ kind: z.enum(['order', 'plan', 'film', 'help']), name: text(80).min(1, 'Add your name'), email: z.email('Add an email so we can reply').max(120), phone: text(40).default(''), company: text(80).default(''), text: text(3800).min(3, 'Tell us what you need'), website: z.string().max(500).default('') });
const KIND = { order: 'Film order', plan: 'Monthly plan', film: 'Make this film', help: 'Question' };

/** Slows down one visitor. Each running copy of the function counts on its own, so the inbox keeps its own limit too. */
export class Pace { private seen = new Map<string, number[]>(); constructor(private max: number, private ms: number) {}
  over(who: string, now = Date.now()) { if (this.seen.size > 2000) for (const [k, v] of this.seen) if (now - v.at(-1)! > this.ms) this.seen.delete(k); const list = (this.seen.get(who) ?? []).filter((t) => now - t < this.ms); if (list.length >= this.max) return true; this.seen.set(who, [...list, now]); return false; } }

export type Answer = { status: number; body: object };
const no = (status: number, error: string): Answer => ({ status, body: { error } });
export async function lead(data: unknown, send: typeof fetch = fetch): Promise<Answer> {
  const ok = LeadAsk.safeParse(data); if (!ok.success) return no(400, [...new Set(ok.error.issues.map((i) => i.message))].join('. ')); const l = ok.data, code = `FD-${randomBytes(4).toString('hex').slice(0, 6).toUpperCase()}`;
  if (l.website) return { status: 200, body: { code } };
  // The inbox treats two messages with the same start as one, so the reference comes first.
  const message = `[Filmdesk ${code}] ${KIND[l.kind]}\n\n${l.text}`.slice(0, 4000);
  try {
    const r = await send(CRM, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12_000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: l.name, email: l.email, message, source: 'filmdesk', ...(l.phone ? { phone: l.phone } : {}), ...(l.company ? { company: l.company } : {}) }) });
    if (r.status === 429) return no(429, 'We are getting a lot of requests. Please try again in a few minutes.');
    // Its answer names staff addresses, so only our own reference goes back.
    if (!r.ok) { console.error('The inbox answered', r.status); return no(502, 'Your request did not go through. Please try again in a few minutes.'); }
    return { status: 200, body: { code } };
  } catch (e) { console.error('The inbox could not be reached:', (e as Error).name); return no(502, 'Your request did not go through. Please try again in a few minutes.'); }
}
export async function site(url: string, deep = false): Promise<Answer> {
  if (!url || url.length > 500) return no(400, 'Type the address of a website.');
  try { const { text: words, ...r } = await (deep ? studySite(url) : checkSite(url)); return { status: 200, body: { ...r, text: words.slice(0, 8000) } }; } catch (e) { return no(422, e instanceof Error ? e.message : 'We could not read that site.'); }
}

/** Puts the order in the inbox first, so it is never lost, and then opens the payment page. */
export async function buy(data: unknown, env: Record<string, string | undefined> = process.env, send: typeof fetch = fetch): Promise<Answer> {
  const ok = BuyAsk.safeParse(data), who = LeadAsk.safeParse(data); if (!ok.success) return no(400, ok.error.issues[0]!.message); if (!who.success) return no(400, [...new Set(who.error.issues.map((i) => i.message))].join('. ')); const { item, order } = ok.data;
  let code = order; if (!code) { const sent = await lead(data, send); if (sent.status !== 200) return sent; code = (sent.body as { code: string }).code; } if (who.data.website) return { status: 200, body: { code, url: '' } };
  return { status: 200, body: { code, url: await payPage({ item, code, email: who.data.email, name: who.data.name }, env, send) } };
}

/** What it costs after the trial and where to pay, from the site's settings. Nothing is shown until they are set. */
export function plan(env: Record<string, string | undefined> = process.env): Answer {
  const payUrl = env.STUDIO_PAY_URL ?? '';
  // The studio asks people to sign in only once both the address and the secret that checks their passes are set.
  const signin = env.STUDIO_SIGNIN_URL ?? '';
  return { status: 200, body: { ad: sale(env), clips: env.AI_CLIPS === 'on', price: (env.STUDIO_PRICE ?? '').slice(0, 80), payUrl: payUrl.startsWith('https://') ? payUrl : '', signin: /^(https:\/\/|http:\/\/localhost[:/])/.test(signin) && (env.ACCESS_SECRET ?? '').length >= 24 ? signin : '' } };
}
export function unlock(data: unknown, secret = process.env.ACCESS_SECRET ?? ''): Answer {
  const pass = z.object({ pass: z.string().max(700) }).safeParse(data);
  if (pass.success) { const p = readPass(pass.data.pass, secret); return p ? { status: 200, body: p } : no(403, 'Your sign-in has run out. Sign in again.'); }
  const code = z.object({ code: z.string().max(60) }).safeParse(data), until = code.success ? codeEnds(code.data.code, secret) : 0;
  return until ? { status: 200, body: { until } } : no(403, 'That code did not work. Check it, or ask us for a new one.');
}

/**
 * Sign-in without a password. First an email and phone, which sends a code to the email; then the email and that code,
 * which returns the pass. PlugMySite keeps the clock, sends the code and signs the pass.
 */
export async function start(data: unknown, env: Record<string, string | undefined> = process.env, send: typeof fetch = fetch, ip = ''): Promise<Answer> {
  const email = z.email('Enter your email.').max(120);
  const typed = typeof (data as { code?: unknown } | null)?.code === 'string';
  /** Someone who bought a video signs in with only the email they paid with. PlugMySite checks that a payment was made. */
  const bought = (data as { paid?: unknown } | null)?.paid === true;
  const ok = typed ? z.object({ email, code: z.string().trim().regex(/^\d{6}$/, 'Type the 6 numbers from the email.') }).safeParse(data)
    : bought ? z.object({ email, paid: z.literal(true) }).safeParse(data) : z.object({ email, phone: text(30).min(7, 'Enter a phone number we can reach you on.'), contact_ok: z.literal(true, 'Tick the box to agree before you start.') }).safeParse(data);
  if (!ok.success) return no(400, ok.error.issues[0]!.message);
  const failed = no(502, 'That did not go through. Please try again in a few minutes.');
  if (!(plan(env).body as { signin: string }).signin) return failed;
  try {
    const r = await send(new URL(`/api/filmdesk/${typed ? 'verify' : 'start'}`, env.STUDIO_SIGNIN_URL), { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000), headers: { 'content-type': 'application/json', 'x-filmdesk-secret': env.ACCESS_SECRET! }, body: JSON.stringify({ ...ok.data, ip }) });
    const d = (await r.json().catch(() => ({}))) as { pass?: unknown; sent?: unknown; error?: unknown };
    if (r.ok && typed && typeof d.pass === 'string') return { status: 200, body: { pass: d.pass } };
    if (r.ok && !typed && d.sent === true) return { status: 200, body: { sent: true } };
    if ([400, 402, 403, 429, 502].includes(r.status) && typeof d.error === 'string') return no(r.status, d.error);
    console.error('Sign-up answered', r.status); return failed;
  } catch (e) { console.error('Sign-up could not be reached:', (e as Error).name); return failed; }
}

/** Lets a paid customer's browser put one video straight into our storage, under their own folder. */
export async function upload(data: unknown, env: Record<string, string | undefined> = process.env): Promise<Answer> {
  if (!ready(env)) return no(503, 'Automatic posting is not set up yet.');
  try {
    const body = await handleUpload({ body: data as HandleUploadBody, request: new Request('http://localhost/api/upload'), token: env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname, payload) => {
        const me = whoIs(JSON.parse(payload ?? '{}'), env);
        if (!('profile' in me) || !pathname.startsWith(`post/${me.profile}/`)) throw new Error('not allowed');
        return { allowedContentTypes: ['video/mp4'], maximumSizeInBytes: 250 * 1024 * 1024, addRandomSuffix: true };
      } });
    return { status: 200, body };
  } catch { return no(400, 'That file could not be uploaded.'); }
}

const slow = { picture: new Pace(60, 60_000), publish: new Pace(40, 60_000), start: new Pace(5, 60_000), lead: new Pace(4, 60_000), site: new Pace(10, 60_000), suggest: new Pace(12, 60_000), video: new Pace(40, 60_000), research: new Pace(10, 60_000), unlock: new Pace(8, 60_000) };
const read = (req: IncomingMessage, most = 20_000) => new Promise<string>((ok, fail) => { let s = ''; req.setEncoding('utf8'); req.on('data', (d: string) => { s += d; if (s.length > most) { fail(new Error('large')); req.destroy(); } }); req.on('end', () => ok(s)); req.on('error', fail); });
/** Answers /api/start, /api/lead, /api/site, /api/plan and /api/unlock. */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const say = ({ status, body }: Answer) => { res.statusCode = status; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.setHeader('x-content-type-options', 'nosniff'); res.end(JSON.stringify(body)); };
  const at = new URL(req.url ?? '/', 'http://x'), who = String(req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'] ?? 'someone').split(',')[0]!, from = req.headers.origin;
  const own = req.headers['sec-fetch-site'] === 'same-origin' || (!!from && URL.canParse(from) && new URL(from).host === (req.headers['x-forwarded-host'] ?? req.headers.host)); if (!own && at.pathname !== '/api/plan') return say(no(403, 'Use the form on the site.'));
  if (at.pathname === '/api/lead') {
    if (req.method !== 'POST') return say(no(405, 'Use the form on the site.')); if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.')); if (slow.lead.over(who)) return say(no(429, 'Please wait a minute and try again.'));
    let data: unknown; try { data = JSON.parse(await read(req)); } catch { return say(no(400, 'That request could not be read.')); } return say(await lead(data));
  }
  // One address for paying and for checking a payment, because the hosting plan allows 12 functions.
  if (at.pathname === '/api/checkout' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.'));
    let data: unknown; try { data = JSON.parse(await read(req)); } catch { return say(no(400, 'That request could not be read.')); }
    const session = (data as { session?: unknown } | null)?.session; if ((session === undefined ? slow.lead : slow.unlock).over(who)) return say(no(429, 'Please wait a minute and try again.'));
    if (session === undefined) return say(await buy(data));
    const r = await receipt(session); return say(r ? { status: 200, body: r } : no(502, 'We could not check the payment just now.'));
  }
  if (at.pathname === '/api/start' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.')); if (slow.start.over(who)) return say(no(429, 'Please wait a minute and try again.'));
    let data: unknown; try { data = JSON.parse(await read(req)); } catch { return say(no(400, 'That request could not be read.')); } return say(await start(data, process.env, fetch, who));
  }
  if (at.pathname === '/api/unlock' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.')); if (slow.unlock.over(who)) return say(no(429, 'Please wait a minute and try again.'));
    let data: unknown; try { data = JSON.parse(await read(req)); } catch { return say(no(400, 'That request could not be read.')); } return say(unlock(data));
  }
  if (at.pathname === '/api/suggest' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.')); if (slow.suggest.over(who)) return say(no(429, 'Please wait a minute and try again.'));
    let data: unknown; try { data = JSON.parse(await read(req)); } catch { return say(no(400, 'That request could not be read.')); } return say(await suggest(data));
  }
  if (at.pathname === '/api/research' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.')); if (slow.research.over(who)) return say(no(429, 'Please wait a minute and try again.'));
    let data: unknown; try { data = JSON.parse(await read(req, 220_000)); } catch { return say(no(400, 'That request could not be read.')); } return say(await research(data));
  }
  if (at.pathname === '/api/video' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.')); if (slow.video.over(who)) return say(no(429, 'Please wait a minute and try again.'));
    let data: unknown; try { data = JSON.parse(await read(req, 950_000)); } catch { return say(no(400, 'That request could not be read.')); }
    const answer = await video(data); return 'file' in answer ? sendFile(res, answer.file) : say(answer);
  }
  if ((at.pathname === '/api/publish' || at.pathname === '/api/upload') && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) return say(no(415, 'Send JSON.')); if (slow.publish.over(who)) return say(no(429, 'Please wait a minute and try again.'));
    let data: unknown; try { data = JSON.parse(await read(req)); } catch { return say(no(400, 'That request could not be read.')); }
    return say(at.pathname === '/api/upload' ? await upload(data) : await publish(data));
  }
  if (at.pathname === '/api/plan' && req.method === 'GET') return say(plan());
  if (at.pathname === '/api/site' && req.method === 'GET') { if (slow.site.over(who)) return say(no(429, 'Please wait a minute and try again.')); return say(await site(at.searchParams.get('url') ?? '', at.searchParams.get('deep') === '1')); }
  if (at.pathname === '/api/site-picture' && req.method === 'GET') {
    if (slow.picture.over(who)) return say(no(429, 'Please wait a minute and try again.')); const url = at.searchParams.get('url') ?? ''; if (!url || url.length > 2000) return say(no(400, 'That picture has no address.'));
    try { const b = await fetchPicture(url); res.statusCode = 200; res.setHeader('content-type', pictureType(b)); res.setHeader('cache-control', 'no-store'); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('content-security-policy', "default-src 'none'"); return void res.end(b); } catch (e) { return say(no(422, e instanceof SiteError ? e.message : 'We could not load that picture.')); }
  }
  return say(no(404, 'There is nothing here.'));
}
