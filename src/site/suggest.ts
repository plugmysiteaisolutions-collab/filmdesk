import { z } from 'zod';
import { codeEnds, readPass } from './access.ts';

/**
 * Three new lines for one scene. PlugMySite writes them with its own AI keys, counts them against the account and
 * enforces the limit; this site only checks who is asking and passes the answer back.
 */
export const SuggestAsk = z.object({ pass: z.string().max(700).default(''), code: z.string().max(60).default(''), business: z.string().trim().max(200), part: z.string().trim().max(40), line: z.string().trim().max(160), script: z.string().max(2400).default('') });
/** Every line of one format at once, written from what the person says about their business. */
export const FillAsk = z.object({ pass: z.string().max(700).default(''), code: z.string().max(60).default(''), business: z.string().trim().max(200), about: z.string().trim().min(8, 'Say a little about what you sell first.').max(800), format: z.string().trim().max(60), slots: z.array(z.object({ label: z.string().max(60), max: z.number().int().min(1).max(160), sample: z.string().max(160) })).min(1).max(8) });
/** Numbers and prices the person never gave us are not used, however well the line reads. */
export const madeUp = (line: string, known: string) => { const has = new Set(known.match(/\d+(?:[.,]\d+)*/g) ?? []); return (line.match(/\d+(?:[.,]\d+)*/g) ?? []).some((n) => !has.has(n)); };

export async function suggest(data: unknown, env: Record<string, string | undefined> = process.env, send: typeof fetch = fetch): Promise<{ status: number; body: object }> {
  const no = (status: number, error: string, more: object = {}) => ({ status, body: { error, ...more } }), fill = (data as { task?: unknown } | null)?.task === 'fill', full = fill ? FillAsk.safeParse(data) : null, one = fill ? null : SuggestAsk.safeParse(data);
  if (full && !full.success) return no(400, full.error.issues.find((i) => i.path[0] === 'about')?.message ?? 'That request could not be read.');
  if (one && !one.success) return no(400, 'That request could not be read.');
  const { pass, code, ...ask } = (full?.data ?? one!.data)!, secret = env.ACCESS_SECRET ?? '';
  if (!readPass(pass, secret)) return no(401, 'Sign in again to use AI suggestions.');
  if (!env.STUDIO_SIGNIN_URL || secret.length < 24) return no(503, 'AI suggestions are not switched on yet.');
  try {
    const r = await send(new URL('/api/filmdesk/suggest', env.STUDIO_SIGNIN_URL), { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(25_000), headers: { 'content-type': 'application/json', 'x-filmdesk-secret': secret }, body: JSON.stringify({ pass, ...ask, ...(fill ? { task: 'fill' } : {}), paid: codeEnds(code, secret) > 0 }) });
    const d = (await r.json().catch(() => ({}))) as { lines?: unknown; left?: unknown; error?: unknown };
    const lines = z.array(z.string()).min(1).safeParse(d.lines), left = typeof d.left === 'number' ? { left: d.left } : {};
    if (r.ok && full?.data) { const { slots, about, business } = full.data; if (!lines.success || lines.data.length !== slots.length) return no(503, 'Writing a whole ad with AI is not switched on yet.'); return { status: 200, body: { lines: lines.data.map((x, i) => { const s = slots[i]!, t = x.replace(/\s+/g, ' ').trim(); return !t || t.length > s.max || madeUp(t, `${about} ${business} ${s.sample}`) ? s.sample : t; }), ...left } }; }
    if (r.ok && lines.success) return { status: 200, body: { lines: lines.data.slice(0, 3).map((x) => x.slice(0, 140)), ...left } };
    // Used up: the studio offers the upgrade.
    if (r.status === 402 && typeof d.error === 'string') return no(402, d.error, { upgrade: true });
    if ([401, 429, 503].includes(r.status) && typeof d.error === 'string') return no(r.status, d.error);
    console.error('Suggestions answered', r.status); return no(502, 'Suggestions did not work just now. Try again.');
  } catch (e) { console.error('Suggestions could not be reached:', (e as Error).name); return no(502, 'Suggestions did not work just now. Try again.'); }
}
