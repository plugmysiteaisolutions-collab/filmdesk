import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { codeEnds, readPass } from './access.ts';
import type { Answer } from './api.ts';

/**
 * Posting a film to the customer's own social accounts, through Upload-Post. Each customer gets their own profile there,
 * connects their accounts on Upload-Post's page, and presses the button themselves. Nothing posts on its own.
 * Needs UPLOAD_POST_API_KEY, BLOB_READ_WRITE_TOKEN (the video is too big to pass through this function) and ACCESS_SECRET.
 */
const API = 'https://api.upload-post.com/api';
export const PLACES = ['instagram', 'tiktok', 'youtube', 'facebook', 'linkedin', 'x', 'threads'] as const;
export const PAID_ONLY = 'Automatic posting and scheduling come with a paid plan. Sharing and downloading stay free.';
type Env = Record<string, string | undefined>;
export const ready = (env: Env) => !!env.UPLOAD_POST_API_KEY && !!env.BLOB_READ_WRITE_TOKEN && (env.ACCESS_SECRET ?? '').length >= 24;

const no = (status: number, error: string): Answer => ({ status, body: { error } });
export const profileOf = (email: string) => `fd_${createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 24)}`;

/** The customer's profile, if their pass proves an email and they have paid. */
export function who(data: unknown, env: Env): { profile: string } | Answer {
  const p = z.object({ pass: z.string().max(700), code: z.string().max(60).default('') }).safeParse(data);
  const pass = p.success ? readPass(p.data.pass, env.ACCESS_SECRET ?? '') : null;
  if (!p.success || !pass) return no(403, 'Sign in with your email to post from here.');
  if (pass.kind !== 'paid' && !codeEnds(p.data.code, env.ACCESS_SECRET ?? '')) return no(402, PAID_ONLY);
  return { profile: profileOf(pass.email) };
}
/** Only a file this customer uploaded to our own storage may be posted. */
export function ownFile(url: string, profile: string) {
  if (!URL.canParse(url)) return false;
  const u = new URL(url);
  return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com') && u.pathname.startsWith(`/post/${profile}/`);
}

const Send = z.object({
  url: z.string().max(600), title: z.string().trim().min(1, 'Give it a title.').max(100), caption: z.string().max(2200).default(''),
  places: z.array(z.enum(PLACES)).min(1, 'Pick where to post it.'), when: z.iso.datetime().optional(),
  tiktok: z.enum(['', 'PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY']).default(''),
});

export async function publish(data: unknown, env: Env = process.env, send: typeof fetch = fetch): Promise<Answer> {
  const action = (data as { action?: unknown } | null)?.action;
  if (!ready(env)) return { status: action === 'state' ? 200 : 503, body: action === 'state' ? { on: false } : { error: 'Automatic posting is not set up yet.' } };
  const me = who(data, env);
  if (!('profile' in me)) return action === 'state' ? { status: 200, body: { on: true, locked: (me.body as { error: string }).error } } : me;
  const { profile } = me;
  const call = async (path: string, init: RequestInit = {}) => {
    const r = await send(`${API}${path}`, { ...init, redirect: 'error', signal: AbortSignal.timeout(18_000), headers: { authorization: `Apikey ${env.UPLOAD_POST_API_KEY}`, ...init.headers } });
    return { status: r.status, ok: r.ok, body: (await r.json().catch(() => ({}))) as Record<string, unknown> };
  };
  const json = (method: string, body: object): RequestInit => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const waiting = async () => {
    const r = await call(`/uploadposts/schedule?profile_username=${profile}&limit=50`);
    return r.ok && Array.isArray(r.body.scheduled_posts) ? (r.body.scheduled_posts as { job_id: string; scheduled_date: string; platforms?: string[]; title?: string }[]) : [];
  };
  const failed = no(502, 'The posting service did not answer. Please try again in a few minutes.');
  if (action === 'profile') return { status: 200, body: { profile } };
  try {
    if (action === 'state') {
      const r = await call(`/uploadposts/users/${profile}`);
      if (!r.ok && r.status !== 404) return failed;
      const accounts = ((r.body.profile as { social_accounts?: Record<string, unknown> } | undefined)?.social_accounts) ?? {};
      const connected = PLACES.filter((p) => !!accounts[p]);
      return { status: 200, body: { on: true, connected, scheduled: r.ok ? (await waiting()).map((j) => ({ id: j.job_id, when: j.scheduled_date, places: j.platforms ?? [], title: j.title ?? '' })) : [] } };
    }
    if (action === 'connect') {
      const made = await call('/uploadposts/users', json('POST', { username: profile }));
      if (!made.ok && made.status !== 409) return made.body.error_code === 'PROFILE_LIMIT_REACHED' ? no(503, 'We cannot add more accounts just now. Please write to us.') : failed;
      const link = await call('/uploadposts/users/generate-jwt', json('POST', { username: profile, platforms: PLACES, connect_title: 'Connect your accounts to GetFilmdesk' }));
      const url = String(link.body.access_url ?? '');
      return link.ok && url.startsWith('https://app.upload-post.com/') ? { status: 200, body: { url } } : failed;
    }
    if (action === 'send') {
      const p = Send.safeParse(data);
      if (!p.success) return no(400, p.error.issues[0]!.message);
      const v = p.data;
      if (!ownFile(v.url, profile)) return no(400, 'That file is not yours to post.');
      const id = `${profile}-${randomUUID()}`, form = new FormData();
      form.set('user', profile); for (const place of v.places) form.append('platform[]', place);
      form.set('video', v.url); form.set('title', v.title); form.set('description', v.caption); form.set('request_id', id);
      // The caption is what shows under the video on these.
      if (v.caption) for (const k of ['instagram_title', 'tiktok_title', 'x_title', 'threads_title']) if (v.places.includes(k.split('_')[0] as never)) form.set(k, v.caption);
      if (v.when) form.set('scheduled_date', v.when); else form.set('async_upload', 'true');
      if (v.tiktok && v.places.includes('tiktok')) form.set('privacy_level', v.tiktok);
      const r = await call('/upload', { method: 'POST', body: form, headers: { 'idempotency-key': id } });
      if (!r.ok) return r.status === 400 || r.status === 429 ? no(r.status, String(r.body.message ?? 'The post was not accepted.').slice(0, 200)) : failed;
      return { status: 200, body: v.when ? { scheduled: String(r.body.job_id ?? '') } : { id } };
    }
    if (action === 'status') {
      const id = String((data as { id?: unknown }).id ?? '');
      if (!id.startsWith(`${profile}-`)) return no(404, 'There is no such post.');
      const r = await call(`/uploadposts/status?request_id=${encodeURIComponent(id)}`);
      if (!r.ok) return failed;
      const results = Array.isArray(r.body.results) ? (r.body.results as { platform: string; success: boolean; message?: string }[]) : [];
      return { status: 200, body: { state: String(r.body.status ?? 'pending'), results: results.map((x) => ({ place: x.platform, ok: x.success, note: String(x.message ?? '').slice(0, 200) })) } };
    }
    if (action === 'cancel') {
      const id = String((data as { id?: unknown }).id ?? '');
      if (!(await waiting()).some((j) => j.job_id === id)) return no(404, 'There is no such post.');
      return (await call(`/uploadposts/schedule/${encodeURIComponent(id)}`, { method: 'DELETE' })).ok ? { status: 200, body: { ok: true } } : failed;
    }
    return no(400, 'That request could not be read.');
  } catch (e) { console.error('Posting could not be reached:', (e as Error).name); return failed; }
}
