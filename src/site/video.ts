import type { ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { z } from 'zod';

/** Paid AI video. PlugMySite holds the paid seconds and asks the video service; this only passes requests along with our secret. */
const Ask = z.discriminatedUnion('do', [
  z.object({ do: z.literal('balance'), pass: z.string().max(700) }),
  z.object({ do: z.literal('checkout'), pass: z.string().max(700), pack: z.string().max(20) }),
  z.object({ do: z.literal('make'), pass: z.string().max(700), prompt: z.string().trim().min(10, 'Describe the shot in a sentence or two.').max(800), seconds: z.number().int().min(3).max(15), /** Which model makes it. Left out, the server uses its usual one. */ model: z.string().regex(/^[a-z0-9-]{2,40}$/).optional(), image: z.string().max(900_000).default('') }),
  z.object({ do: z.literal('status'), pass: z.string().max(700), job: z.string().max(60) }),
  z.object({ do: z.literal('file'), pass: z.string().max(700), job: z.string().max(60) }),
]);
type Env = Record<string, string | undefined>;
type Answer = { status: number; body: object };
const no = (status: number, error: string): Answer => ({ status, body: { error } });

async function ask(action: string, data: object, env: Env, send: typeof fetch): Promise<Answer> {
  const secret = env.ACCESS_SECRET ?? '';
  if (!env.STUDIO_SIGNIN_URL || secret.length < 24) return no(503, 'AI video is not set up yet.');
  try {
    const r = await send(new URL(`/api/filmdesk/video/${action}`, env.STUDIO_SIGNIN_URL), { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(40_000), headers: { 'content-type': 'application/json', 'x-filmdesk-secret': secret }, body: JSON.stringify(data) });
    const body = (await r.json().catch(() => null)) as { error?: unknown } | null;
    if (body && r.ok) return { status: 200, body };
    if (body && [400, 402, 403, 404, 502, 503].includes(r.status) && typeof body.error === 'string') return no(r.status, body.error);
    console.error('AI video answered', r.status); return no(502, 'AI video did not answer. Please try again in a few minutes.');
  } catch (e) { console.error('AI video could not be reached:', (e as Error).name); return no(502, 'AI video did not answer. Please try again in a few minutes.'); }
}

/** Only the video service's own file hosts are ever fetched. */
export const allowed = (url: string) => { try { const u = new URL(url); return u.protocol === 'https:' && (u.hostname.endsWith('.fal.media') || u.hostname === 'storage.googleapis.com'); } catch { return false; } };

export async function video(data: unknown, env: Env = process.env, send: typeof fetch = fetch): Promise<Answer | { file: Response }> {
  const ok = Ask.safeParse(data);
  if (!ok.success) return no(400, ok.error.issues[0]!.message);
  const { do: action, ...rest } = ok.data;
  if (action !== 'file') return ask(action, rest, env, send);
  const state = await ask('status', rest, env, send);
  if (state.status !== 200) return state;
  const url = String((state.body as { url?: string }).url ?? '');
  if (!allowed(url)) return no(404, 'That clip is not ready.');
  const file = await send(url, { signal: AbortSignal.timeout(50_000) }).catch(() => null);
  return file?.ok && file.body ? { file } : no(502, 'The clip could not be fetched. Please try again soon.');
}

export async function sendFile(res: ServerResponse, file: Response) {
  res.statusCode = 200; res.setHeader('content-type', 'video/mp4'); res.setHeader('cache-control', 'no-store'); res.setHeader('x-content-type-options', 'nosniff');
  await pipeline(Readable.fromWeb(file.body as ReadableStream), res);
}
