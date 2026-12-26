import type { Personal } from './personal.ts';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { csrf } from 'hono/csrf';
import { html } from 'hono/html';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { PROVIDERS } from '../ai/provider.ts';
import { AiError } from '../ai/write.ts';
import { FORMATS } from '../core/formats.ts';
import { INDUSTRIES } from '../core/industries.ts';
import { STEPS } from '../core/autopilot.ts';
import { VISUALS } from '../core/schema.ts';
import { AREAS, QUESTIONS, SIZES, SOLUTIONS } from '../core/solutions.ts';
import { STAGES } from '../core/growth.ts';
import { STRUCTURES } from '../core/structures.ts';
import { mcpServer } from '../mcp/tools.ts';
import { Conflict } from './db.ts';
import { publicPages } from './pages.ts';
import { type Studio, UserError } from './service.ts';

type Env = { Variables: { ws: string }; Bindings: { incoming?: { socket: { remoteAddress?: string } } } };
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.json': 'application/json', '.ico': 'image/x-icon' };

/** Sends a file with range support, so videos can be scrubbed. */
function sendFile(c: Context, path: string, headers: Record<string, string> = {}) {
  if (!existsSync(path)) throw new UserError('That file is gone.', 404);
  const size = statSync(path).size, type = TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream', m = /^bytes=(\d*)-(\d*)$/.exec(c.req.header('range') ?? '');
  let start = 0, end = size - 1;
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); } else start = Math.max(0, size - Number(m[2]));
    if (start > end) return c.body(null, 416, { 'content-range': `bytes */${size}` });
  }
  const partial = start > 0 || end < size - 1;
  return new Response(Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream, { status: partial ? 206 : 200, headers: { 'content-type': type, 'content-length': String(end - start + 1), 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff', ...(partial ? { 'content-range': `bytes ${start}-${end}/${size}` } : {}), ...headers } });
}

/** Slows down key guessing. One server process, so memory is enough. */
class Tries {
  private seen = new Map<string, { n: number; until: number }>();
  constructor(private max: number, private ms: number) {}
  blocked(who: string) { const s = this.seen.get(who); return !!s && s.until > Date.now() && s.n >= this.max; }
  miss(who: string) { const now = Date.now(); if (this.seen.size > 5000) for (const [k, v] of this.seen) if (v.until < now) this.seen.delete(k); const s = this.seen.get(who); this.seen.set(who, s && s.until > now ? { n: s.n + 1, until: s.until } : { n: 1, until: now + this.ms }); }
}

/** The customer site on its own, for a public address. The studio, its API and its sign-in do not exist here. */
export function customerSite(app: ReturnType<typeof api>) {
  const site = new Hono<Env>(); site.get('/', (c) => c.redirect('/make'));
  site.use(async (c, next) => (/^\/(make|shop\/.+|assets\/.+|demo\/.+)$/.test(c.req.path) ? app.fetch(c.req.raw, c.env) : next())); site.notFound((c) => c.text('There is nothing here.', 404)); return site;
}

export function api(studio: Studio, webDir = resolve('web/dist'), personal?: Personal) {
  const app = new Hono<Env>(), { store } = studio, tries = new Tries(12, 10 * 60_000), secure = studio.publicUrl.startsWith('https:');
  // Cookies ignore ports, so two studios on one computer would sign each other out without their own names.
  const COOKIE = `studio${new URL(studio.publicUrl).port}`;
  const who = (c: Context<Env>) => (process.env.TRUST_PROXY === '1' && c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim()) || c.env?.incoming?.socket.remoteAddress || 'local';
  const signIn = (c: Context<Env>, key: string) => { if (tries.blocked(who(c))) throw new UserError('Too many tries. Wait ten minutes and try again.', 429); const ws = store.byKey(key.trim()); if (!ws) tries.miss(who(c)); return ws; };
  const problem = (e: Error) => e instanceof z.ZodError ? { status: 400 as const, error: e.issues.map((i) => `${i.path.length ? `${i.path.join('.')}: ` : ''}${i.message}`).join('. ') }
    : e instanceof UserError ? { status: e.status, error: e.message } : e instanceof AiError ? { status: 502 as const, error: e.message } : e instanceof Conflict ? { status: 409 as const, error: e.message } : e instanceof SyntaxError ? { status: 400 as const, error: 'That was not valid JSON.' } : null;

  app.use(secureHeaders({ xFrameOptions: 'DENY', referrerPolicy: 'strict-origin-when-cross-origin', ...(secure ? {} : { strictTransportSecurity: false }),
    contentSecurityPolicy: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'blob:'], mediaSrc: ["'self'", 'blob:'], styleSrc: ["'self'", "'unsafe-inline'"], fontSrc: ["'self'", 'data:'], objectSrc: ["'none'"], frameSrc: ["'self'"], frameAncestors: ["'none'"], baseUri: ["'none'"] } }));
  app.onError((e, c) => { const p = problem(e); if (!p) { if ('getResponse' in e) return (e as unknown as { getResponse(): Response }).getResponse(); console.error(e); } return c.json({ error: p?.error ?? 'Something went wrong on the server.' }, p?.status ?? 500); });

  const sameOrigin = csrf({ origin: [new URL(studio.publicUrl).origin, new URL(studio.shopUrl).origin] });

  // Tracked links
  app.get('/l/:code', (c) => { const person = !/bot|crawl|spider|preview|facebookexternalhit|slack|whatsapp|curl/i.test(c.req.header('user-agent') ?? 'bot'); const to = store.follow(c.req.param('code'), person && c.req.method === 'GET'); return to ? new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } }) : c.text('This link has ended.', 404); });

  // Files for connected tools: a signed link opens one file for a week
  app.get('/files/:ws/:render/:file', (c) => { const { ws, render, file } = c.req.param(); if (!studio.hooks.opens(ws, render, file, c.req.query('until') ?? '', c.req.query('sig') ?? '')) return c.text('This link has expired.', 404); return sendFile(c, studio.renderFile(ws, render, file), { 'cache-control': 'private, max-age=3600', 'x-robots-tag': 'noindex' }); });

  // Pages for customers. Sends count as tries, so one visitor cannot flood the pipeline.
  publicPages(app as never, studio, new Tries(8, 10 * 60_000), who as never);

  // The customer site. Orders open with a private code in the address.
  const d = studio.desk, busy = new Tries(20, 10 * 60_000), json = async (c: Context<Env>) => {
    if (!/^application\/json/.test(c.req.header('content-type') ?? '')) throw new UserError('Send JSON.'); if (busy.blocked(who(c))) throw new UserError('Too many tries. Wait ten minutes and try again.', 429); busy.miss(who(c)); return (await c.req.json()) as Record<string, unknown>; };
  const shop = new Hono<Env>(); const small = bodyLimit({ maxSize: 20_000_000, onError: () => { throw new UserError('Those pictures are too large. Use files up to 6 MB.'); } }), big = bodyLimit({ maxSize: 100_000_000, onError: () => { throw new UserError('Videos can be up to 100 MB.'); } });
  shop.use(sameOrigin, (c, next) => (c.req.method === 'POST' && c.req.path.endsWith('/clips') ? big : small)(c, next), async (c, next) => { c.header('cache-control', 'no-store'); c.header('referrer-policy', 'no-referrer'); await next(); });
  shop.get('/info', (c) => c.json(d.info()));
  shop.post('/members', async (c) => c.json(d.join(await json(c))));
  shop.get('/members/:code', (c) => c.json(d.membership(c.req.param('code'))));
  shop.post('/orders', async (c) => c.json(d.create(await json(c))));
  shop.get('/orders/:code', (c) => c.json(d.public(c.req.param('code'))));
  shop.post('/orders/:code/changes', async (c) => c.json(d.revise(c.req.param('code'), await json(c))));
  // The raw video is the body. A video type cannot be sent from another site without permission we never give.
  shop.post('/orders/:code/clips', async (c) => {
    if (!/^video\//.test(c.req.header('content-type') ?? '')) throw new UserError('Send an MP4, MOV or WebM video.'); if (busy.blocked(who(c))) throw new UserError('Too many tries. Wait ten minutes and try again.', 429); busy.miss(who(c));
    d.clipRoom(c.req.param('code')); return c.json(await d.addClip(c.req.param('code'), c.req.query('name') ?? 'clip', Buffer.from(await c.req.arrayBuffer())));
  });
  shop.post('/orders/:code/clips/remove', async (c) => c.json(d.removeClip(c.req.param('code'), String((await json(c)).id))));
  shop.post('/orders/:code/approve', async (c) => { const b = z.object({ name: z.string().max(200), revision: z.string().max(40), price: z.number() }).parse(await json(c)); return c.json(d.approve(c.req.param('code'), b.name, b.revision, b.price)); });
  shop.get('/orders/:code/files/:render/:file', (c) => sendFile(c, d.file(c.req.param('code'), c.req.param('render'), c.req.param('file')), { 'cache-control': 'private, max-age=600', 'x-robots-tag': 'noindex', ...(c.req.query('save') ? { 'content-disposition': `attachment; filename="${c.req.param('file')}"` } : {}) }));
  app.route('/shop', shop);

  // Connecting an assistant with OAuth (used by Claude and other MCP clients)
  const base = studio.publicUrl, codes = new Map<string, { ws: string; client: string; redirect: string; challenge: string; until: number }>();
  const clientId = (name: string, uris: string[]) => { const body = Buffer.from(JSON.stringify({ n: name, u: uris })).toString('base64url'); return `${body}.${store.sign(body)}`; };
  const readClient = (id: string) => { const [body = '', mac = ''] = id.split('.'); const want = Buffer.from(store.sign(body)), got = Buffer.from(mac); if (want.length !== got.length || !timingSafeEqual(want, got)) return null; return JSON.parse(Buffer.from(body, 'base64url').toString()) as { n: string; u: string[] }; };
  const resource = (c: Context) => c.json({ resource: `${base}/mcp`, authorization_servers: [base], bearer_methods_supported: ['header'], scopes_supported: ['studio'] });
  app.get('/.well-known/oauth-protected-resource', resource); app.get('/.well-known/oauth-protected-resource/mcp', resource);
  app.get('/.well-known/oauth-authorization-server', (c) => c.json({ issuer: base, authorization_endpoint: `${base}/oauth/authorize`, token_endpoint: `${base}/oauth/token`, registration_endpoint: `${base}/oauth/register`, response_types_supported: ['code'], grant_types_supported: ['authorization_code'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'], scopes_supported: ['studio'] }));
  app.post('/oauth/register', bodyLimit({ maxSize: 20_000 }), async (c) => {
    const uri = z.string().max(500).refine((u) => { try { const x = new URL(u); return !x.hash && (x.protocol === 'https:' || (x.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(x.hostname))); } catch { return false; } });
    const ok = z.object({ client_name: z.string().max(80).default('An assistant'), redirect_uris: uri.array().min(1).max(5) }).safeParse(await c.req.json().catch(() => null));
    if (!ok.success) return c.json({ error: 'invalid_client_metadata' }, 400);
    return c.json({ client_id: clientId(ok.data.client_name, ok.data.redirect_uris), client_name: ok.data.client_name, redirect_uris: ok.data.redirect_uris, token_endpoint_auth_method: 'none', grant_types: ['authorization_code'], response_types: ['code'] }, 201);
  });
  const Ask = z.object({ client_id: z.string(), redirect_uri: z.string(), code_challenge: z.string().regex(/^[\w-]{43}$/), code_challenge_method: z.literal('S256'), response_type: z.literal('code'), state: z.string().max(1000).default('') });
  const consent = (c: Context, q: z.infer<typeof Ask>, client: { n: string }, error = '') => {
    // Chrome applies form-action to the redirect that follows the form, so the app's own address must be allowed.
    c.header('content-security-policy', `default-src 'none'; style-src 'unsafe-inline'; form-action 'self' ${new URL(q.redirect_uri).origin}; frame-ancestors 'none'; base-uri 'none'`);
    return c.html(html`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Connect to Plug Studio</title><style>body{font:16px/1.5 system-ui;background:#f6f7f3;color:#0f172a;display:grid;place-items:center;min-height:100vh;margin:0}form{background:#fff;padding:32px;border-radius:20px;max-width:380px;margin:16px}h1{font-size:24px;line-height:1.2;margin:0 0 12px}input{width:100%;box-sizing:border-box;font:inherit;padding:12px;border:1px solid #8b958f;border-radius:10px;margin:6px 0 16px}button{font:inherit;font-weight:700;background:#0b543b;color:#fff;border:0;border-radius:10px;padding:12px 20px;width:100%}.e{color:#b42318}</style>
<form method="post"><h1>Connect ${client.n}?</h1><p>It will be able to read and change your clients, plans, campaigns, films, calendar and results. You will return to <b>${new URL(q.redirect_uri).host}</b>. You can disconnect it at any time under Connect.</p>${error ? html`<p class="e" role="alert">${error}</p>` : ''}${Object.entries(q).map(([k, v]) => html`<input type="hidden" name="${k}" value="${v}">`)}<label>Your access key<input name="key" type="password" required autocomplete="current-password"></label><button>Connect</button></form>`, error ? 401 : 200);
  };
  const readAsk = (data: unknown) => { const q = Ask.safeParse(data), client = q.success ? readClient(q.data.client_id) : null; if (!q.success || !client?.u.includes(q.data.redirect_uri)) throw new UserError('This connection request is not valid. Start again from the app you are connecting.'); return { q: q.data, client }; };
  app.get('/oauth/authorize', (c) => { const { q, client } = readAsk(c.req.query()); return consent(c, q, client); });
  app.post('/oauth/authorize', csrf({ origin: new URL(base).origin }), bodyLimit({ maxSize: 20_000 }), async (c) => {
    const form = await c.req.parseBody(), { q, client } = readAsk(form); let ws: string | undefined;
    try { ws = signIn(c, String(form.key ?? '')); } catch (e) { return consent(c, q, client, (e as Error).message); }
    if (!ws) return consent(c, q, client, 'That key does not match. Check it and try again.');
    const code = randomBytes(32).toString('base64url'); for (const [k, v] of codes) if (v.until < Date.now()) codes.delete(k);
    codes.set(code, { ws, client: q.client_id, redirect: q.redirect_uri, challenge: q.code_challenge, until: Date.now() + 120_000 });
    const to = new URL(q.redirect_uri); to.searchParams.set('code', code); if (q.state) to.searchParams.set('state', q.state); return c.redirect(to.href, 303);
  });
  app.post('/oauth/token', bodyLimit({ maxSize: 20_000 }), async (c) => {
    const f = await c.req.parseBody(), code = String(f.code ?? ''), got = codes.get(code); codes.delete(code); c.header('cache-control', 'no-store');
    const proof = createHash('sha256').update(String(f.code_verifier ?? '')).digest('base64url');
    if (f.grant_type !== 'authorization_code' || !got || got.until < Date.now() || got.client !== f.client_id || got.redirect !== f.redirect_uri || proof !== got.challenge) return c.json({ error: 'invalid_grant' }, 400);
    return c.json({ access_token: store.createKey(got.ws, `${readClient(got.client)?.n ?? 'Assistant'} (connected app)`).key, token_type: 'Bearer', scope: 'studio' });
  });

  const bearer = (c: Context<Env>) => /^Bearer (ps_[\w-]+)$/.exec(c.req.header('authorization') ?? '')?.[1];
  app.all('/mcp', bodyLimit({ maxSize: 2_000_000 }), async (c) => {
    const key = bearer(c), ws = key ? signIn(c, key) : undefined;
    if (!ws) return c.json({ error: 'Connect with an access key.' }, 401, { 'www-authenticate': `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource/mcp"` });
    if (c.req.method !== 'POST') return c.body(null, 405, { allow: 'POST' });
    const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true }), server = mcpServer(studio, ws);
    await server.connect(transport); return transport.handleRequest(c.req.raw);
  });

  // The app's own API. A browser uses a cookie; scripts use the access key.
  const a = new Hono<Env>();
  const sameSite = csrf({ origin: new URL(base).origin });
  a.use((c, next) => (bearer(c) ? next() : sameSite(c, next)));
  a.post('/login', bodyLimit({ maxSize: 2000 }), async (c) => {
    const { key } = z.object({ key: z.string().max(200) }).parse(await c.req.json()); if (!signIn(c, key)) throw new UserError('That key does not match. Check it and try again.');
    setCookie(c, COOKIE, store.createSession(key.trim()), { httpOnly: true, sameSite: 'Strict', secure, path: '/', maxAge: 30 * 86400 }); return c.json({ ok: true });
  });
  a.use(async (c, next) => {
    const key = bearer(c), cookie = getCookie(c, COOKIE), ws = key ? signIn(c, key) : cookie ? store.bySession(cookie) : undefined;
    if (!ws) return c.json({ error: 'Sign in with your access key.' }, 401);
    // The browser form check above only covers form posts, so JSON writes must say they are JSON.
    if (!key && !['GET', 'HEAD'].includes(c.req.method) && !/^(application\/json|application\/octet-stream)/.test(c.req.header('content-type') ?? '')) return c.json({ error: 'Send JSON.' }, 415);
    c.set('ws', ws); c.header('cache-control', 'no-store'); return next();
  });
  a.post('/assets', bodyLimit({ maxSize: 300_000_000, onError: () => { throw new UserError('Files can be up to 300 MB.'); } }), async (c) => c.json(studio.addAsset(c.get('ws'), c.req.query('name') ?? 'file', Buffer.from(await c.req.arrayBuffer()))));
  a.use(bodyLimit({ maxSize: 2_000_000 }));
  const body = async (c: Context<Env>) => (await c.req.json()) as Record<string, unknown>;
  a.post('/logout', (c) => { const t = getCookie(c, COOKIE); if (t) store.endSession(t); deleteCookie(c, COOKIE, { path: '/' }); return c.json({ ok: true }); });
  // Personal automation runs commands on this computer, so only the first workspace, from this computer, can reach it.
  const mine = (c: Context<Env>) => {
    const host = (c.req.header('host') ?? new URL(c.req.url).host).replace(/:\d+$/, '');
    const from = c.env?.incoming?.socket.remoteAddress ?? '127.0.0.1';
    return !!personal && ['localhost', '127.0.0.1', '[::1]'].includes(host) && /^(::1|127\.|::ffff:127\.)/.test(from)
      && !c.req.header('x-forwarded-for') && c.get('ws') === store.workspaces()[0]?.id;
  };
  const own = (c: Context<Env>) => { if (!mine(c)) throw new UserError('There is nothing here.', 404); return personal!; };
  const attempt = <T>(f: () => T): T => { try { return f(); } catch (e) { if (e instanceof z.ZodError || e instanceof SyntaxError) throw e; throw new UserError((e as Error).message); } };
  a.get('/personal', (c) => { const p = own(c); return c.json(attempt(() => p.view())); });
  a.post('/personal/:id/run', (c) => { const p = own(c); return c.json(attempt(() => p.start(c.req.param('id')))); });
  a.post('/personal/runs/:id/approve', async (c) => { const p = own(c), step = z.number().int().parse((await body(c)).step); return c.json(attempt(() => p.approve(c.req.param('id'), step))); });
  a.post('/personal/runs/:id/stop', (c) => { const p = own(c); return c.json(attempt(() => p.stop(c.req.param('id')))); });
  a.get('/options', (c) => c.json({ personal: mine(c), steps: STEPS, structures: STRUCTURES, formats: FORMATS, visuals: VISUALS, industries: INDUSTRIES.map(({ id, name }) => ({ id, name })), areas: AREAS, sizes: SIZES, solutions: SOLUTIONS, questions: QUESTIONS, stages: STAGES, providers: PROVIDERS, mcp: `${base}/mcp` }));
  a.get('/home', (c) => c.json(studio.home(c.get('ws'))));
  a.get('/brand', (c) => c.json(studio.brand(c.get('ws'))));
  a.put('/brand', async (c) => c.json(studio.saveBrand(c.get('ws'), await body(c))));
  a.post('/brand/suggest', async (c) => { const { site: { text: _, ...site }, ...r } = await studio.suggestBrand(c.get('ws'), z.string().max(500).parse((await body(c)).url)); return c.json({ ...r, site }); });
  a.post('/site', async (c) => { const { text: _, ...r } = await studio.checkWebsite(c.get('ws'), z.string().max(500).parse((await body(c)).url)); return c.json(r); });
  const g = studio.growth;
  a.get('/pipeline', (c) => c.json({ ...g.pipeline(c.get('ws')), clients: g.clients(c.get('ws')), check: g.check(c.get('ws')) }));
  a.post('/clients', async (c) => c.json(g.saveClient(c.get('ws'), await body(c))));
  a.get('/clients/:id', (c) => c.json(g.client(c.get('ws'), c.req.param('id'))));
  a.put('/clients/:id', async (c) => c.json(g.saveClient(c.get('ws'), await body(c), c.req.param('id'))));
  a.delete('/clients/:id', (c) => { g.removeClient(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.put('/clients/:id/plan', async (c) => c.json(g.savePlan(c.get('ws'), c.req.param('id'), await body(c))));
  a.post('/clients/:id/plan/:do', (c) => { const run = { draft: g.draftPlan, share: g.sharePlan, unshare: g.unsharePlan, reopen: g.reopenPlan }[c.req.param('do')]; if (!run) throw new UserError('There is nothing here.', 404); return c.json(run.call(g, c.get('ws'), c.req.param('id'))); });
  a.put('/check', async (c) => c.json(g.setCheck(c.get('ws'), z.boolean().parse((await body(c)).on))));
  a.get('/campaigns', (c) => c.json(g.campaigns(c.get('ws'))));
  a.post('/campaigns', async (c) => { const { ai, ...ask } = await body(c); return c.json(await g.createCampaign(c.get('ws'), ask, ai !== false)); });
  a.get('/campaigns/:id', (c) => c.json(g.campaign(c.get('ws'), c.req.param('id'))));
  a.put('/campaigns/:id', async (c) => c.json(g.saveCampaign(c.get('ws'), c.req.param('id'), await body(c))));
  a.delete('/campaigns/:id', (c) => { g.removeCampaign(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.post('/campaigns/:id/film', (c) => c.json(g.campaignFilm(c.get('ws'), c.req.param('id'))));
  a.post('/campaigns/:id/schedule', async (c) => c.json(g.schedule(c.get('ws'), c.req.param('id'), await body(c))));
  const p = studio.autopilot;
  a.get('/runs', (c) => c.json({ runs: p.list(c.get('ws')), blueprints: p.blueprints(c.get('ws')), weekly: p.weekly(c.get('ws')), starter: p.starter(), hook: studio.hooks.get(c.get('ws')) }));
  a.post('/runs', async (c) => c.json(p.start(c.get('ws'), await body(c))));
  a.get('/runs/:id', (c) => c.json(p.get(c.get('ws'), c.req.param('id'))));
  a.delete('/runs/:id', (c) => { p.remove(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.post('/runs/:id/redo', async (c) => c.json(await p.redo(c.get('ws'), c.req.param('id'), z.string().max(1000).default('').parse((await body(c)).request))));
  a.post('/runs/:id/blueprint', async (c) => { const b = z.object({ name: z.string().max(120).default(''), about: z.string().max(400).default('') }).parse(await body(c)); return c.json(p.saveBlueprint(c.get('ws'), c.req.param('id'), b.name, b.about)); });
  a.post('/runs/:id/:do', (c) => { const run = { approve: p.approve, retry: p.retry, stop: p.stop }[c.req.param('do')]; if (!run) throw new UserError('There is nothing here.', 404); return c.json(run.call(p, c.get('ws'), c.req.param('id'))); });
  a.post('/blueprints', async (c) => c.json(p.importBlueprint(c.get('ws'), await body(c))));
  a.get('/blueprints/:id', (c) => c.json(p.blueprint(c.get('ws'), c.req.param('id'))));
  a.get('/blueprints/:id/blueprint.json', (c) => { const { id: _i, version: _v, updatedAt: _u, ...b } = p.blueprint(c.get('ws'), c.req.param('id')); return c.body(JSON.stringify(b, null, 2), 200, { 'content-type': 'application/json', 'content-disposition': 'attachment; filename="blueprint.json"' }); });
  a.delete('/blueprints/:id', (c) => { p.removeBlueprint(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.put('/weekly', async (c) => c.json(p.saveWeekly(c.get('ws'), await body(c))));
  a.put('/hook', async (c) => c.json(studio.hooks.save(c.get('ws'), z.string().max(1000).parse((await body(c)).url))));
  a.post('/hook/test', async (c) => { await studio.hooks.send(c.get('ws'), 'test', { note: 'Plug Studio can reach this address.' }); return c.json(studio.hooks.get(c.get('ws'))); });
  a.get('/shop', (c) => c.json(d.desk(c.get('ws'))));
  a.put('/shop', async (c) => c.json(d.save(c.get('ws'), await body(c))));
  a.put('/shop/members/:code', async (c) => c.json(d.setMember(c.get('ws'), c.req.param('code'), await body(c))));
  a.get('/shop/:code', (c) => c.json(d.get(c.get('ws'), c.req.param('code'))));
  a.put('/shop/:code', async (c) => c.json(d.edit(c.get('ws'), c.req.param('code'), await body(c))));
  a.post('/shop/:code/price', async (c) => c.json(d.price(c.get('ws'), c.req.param('code'), await body(c))));
  a.post('/shop/:code/:do', (c) => { const run = { board: d.board, paid: d.paid, again: d.again, deliver: d.deliver, close: d.close }[c.req.param('do')]; if (!run) throw new UserError('There is nothing here.', 404); return c.json(run.call(d, c.get('ws'), c.req.param('code'))); });
  a.get('/films', (c) => c.json(studio.films(c.get('ws')).map((f) => ({ ...f, score: studio.review(c.get('ws'), f).score }))));
  a.post('/films', async (c) => { const { ai, ...brief } = await body(c); return c.json(await studio.createFilm(c.get('ws'), brief, ai !== false)); });
  a.post('/films/from-story', async (c) => c.json(studio.createFromStory(c.get('ws'), String((await body(c)).story ?? ''))));
  a.get('/films/:id', (c) => { const film = studio.film(c.get('ws'), c.req.param('id')); return c.json({ film, ...studio.review(c.get('ws'), film) }); });
  a.put('/films/:id', async (c) => { const { version, ...d } = await body(c), film = studio.saveFilm(c.get('ws'), c.req.param('id'), d, z.number().optional().parse(version)); return c.json({ film, ...studio.review(c.get('ws'), film) }); });
  a.delete('/films/:id', (c) => { studio.removeFilm(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.post('/films/:id/scenes/:scene', async (c) => { const film = await studio.revise(c.get('ws'), c.req.param('id'), c.req.param('scene'), z.string().min(1).parse((await body(c)).request)); return c.json({ film, ...studio.review(c.get('ws'), film) }); });
  a.post('/films/:id/test', async (c) => c.json(studio.testVersion(c.get('ws'), c.req.param('id'), String((await body(c)).hook ?? ''))));
  a.get('/films/:id/script.md', (c) => c.body(studio.script(c.get('ws'), c.req.param('id')), 200, { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': 'attachment; filename="script.md"' }));
  a.get('/films/:id/subtitles.srt', (c) => c.body(studio.subtitles(c.get('ws'), c.req.param('id')), 200, { 'content-type': 'application/x-subrip; charset=utf-8', 'content-disposition': 'attachment; filename="subtitles.srt"' }));
  a.get('/posts', (c) => c.json(studio.posts(c.get('ws'))));
  a.post('/posts', async (c) => c.json(studio.savePost(c.get('ws'), await body(c))));
  a.put('/posts/:id', async (c) => c.json(studio.savePost(c.get('ws'), await body(c), c.req.param('id'))));
  a.delete('/posts/:id', (c) => { studio.removePost(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.post('/posts/:id/film', async (c) => c.json(await studio.filmFromPost(c.get('ws'), c.req.param('id'), String((await body(c)).structure ?? 'problem-solution'))));
  a.post('/plan', async (c) => c.json(await studio.plan(c.get('ws'), await body(c))));
  a.post('/results', async (c) => c.json(studio.addResult(c.get('ws'), await body(c))));
  a.post('/results/import', async (c) => c.json(studio.importResults(c.get('ws'), z.string().max(1_500_000).parse((await body(c)).csv))));
  a.get('/analysis', (c) => c.json(studio.analysis(c.get('ws'))));
  a.post('/analysis/explain', async (c) => c.json(await studio.explain(c.get('ws'))));
  a.get('/assets', (c) => c.json(studio.assets(c.get('ws'))));
  a.get('/assets/:id', (c) => sendFile(c, studio.asset(c.get('ws'), c.req.param('id')).path, { 'cache-control': 'private, max-age=86400' }));
  a.delete('/assets/:id', (c) => { studio.removeAsset(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.get('/renders', (c) => c.json(studio.rendersFor(c.get('ws'), c.req.query('film'))));
  a.post('/renders', async (c) => c.json(studio.render(c.get('ws'), await body(c))));
  a.post('/renders/:id/stop', (c) => { studio.stopRender(c.get('ws'), c.req.param('id')); return c.json({ ok: true }); });
  a.get('/renders/:id/:file', (c) => sendFile(c, studio.renderFile(c.get('ws'), c.req.param('id'), c.req.param('file')), c.req.query('save') ? { 'content-disposition': `attachment; filename="${c.req.param('file')}"` } : {}));
  a.get('/keys', (c) => c.json(store.keys(c.get('ws'))));
  a.post('/keys', async (c) => c.json(store.createKey(c.get('ws'), z.string().trim().min(1).max(60).parse((await body(c)).label))));
  a.delete('/keys/:id', (c) => { if (!store.removeKey(c.get('ws'), c.req.param('id'))) throw new UserError('Keep at least one key, or you would lock yourself out.'); return c.json({ ok: true }); });
  a.get('/ai', (c) => c.json(studio.ai(c.get('ws'))));
  a.put('/ai', async (c) => c.json(studio.saveAi(c.get('ws'), await body(c))));
  a.delete('/ai', (c) => c.json(studio.removeAi(c.get('ws'))));
  a.all('*', (c) => c.json({ error: 'There is nothing here.' }, 404));
  app.route('/api', a);

  app.get('/health', (c) => c.json({ ok: true }));
  app.get('*', (c) => {
    const file = resolve(join(webDir, decodeURIComponent(c.req.path)));
    if (file.startsWith(webDir + sep) && existsSync(file) && statSync(file).isFile()) return sendFile(c, file, c.req.path.startsWith('/assets/') ? { 'cache-control': 'public, max-age=31536000, immutable' } : {});
    const index = join(webDir, /^\/make\/?$/.test(c.req.path) ? 'make.html' : 'index.html'); return existsSync(index) ? c.html(readFileSync(index, 'utf8')) : c.text('Build the web app first: npm run build', 503);
  });
  return app;
}
