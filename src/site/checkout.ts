import { z } from 'zod';
import { PACKAGES } from '../core/shop.ts';

/**
 * Card payment for films we make. PlugMySite runs the checkout: it holds the payment account and the price list, so this
 * site never sees a card, a key or a price sent by a browser.
 */
type Env = Record<string, string | undefined>;
export const SOLD = PACKAGES.filter((p) => !p.from).map((p) => p.id);
export const BuyAsk = z.object({ item: z.enum(SOLD as [string, ...string[]], 'Choose a film first.'), /** An order that was sent before and not paid yet. */ order: z.union([z.literal(''), z.string().regex(/^FD-[0-9A-F]{6}$/)]).default('') });

async function ask(path: string, body: object, env: Env, send: typeof fetch): Promise<Record<string, unknown> | null> {
  if (!env.STUDIO_SIGNIN_URL || (env.ACCESS_SECRET ?? '').length < 24) return null;
  try {
    const r = await send(new URL(`/api/filmdesk/${path}`, env.STUDIO_SIGNIN_URL), { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000), headers: { 'content-type': 'application/json', 'x-filmdesk-secret': env.ACCESS_SECRET! }, body: JSON.stringify(body) });
    if (!r.ok) { console.error('Payments answered', r.status); return null; } return (await r.json()) as Record<string, unknown>;
  } catch (e) { console.error('Payments could not be reached:', (e as Error).name); return null; }
}
/** The payment page for one order, or nothing when cards cannot be taken right now. */
export async function payPage(o: { item: string; code: string; email: string; name: string }, env: Env = process.env, send: typeof fetch = fetch): Promise<string> {
  const d = await ask('checkout', { ...o, back: 'https://getfilmdesk.com' }, env, send), url = typeof d?.url === 'string' ? d.url : '';
  return URL.canParse(url) && new URL(url).protocol === 'https:' && new URL(url).hostname === 'checkout.stripe.com' ? url : '';
}
/** What a finished payment was for. */
export async function receipt(session: unknown, env: Env = process.env, send: typeof fetch = fetch): Promise<{ paid: boolean; item: string; code: string; amount: number } | null> {
  if (typeof session !== 'string' || !/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(session)) return { paid: false, item: '', code: '', amount: 0 };
  const d = await ask('paid', { session }, env, send); return d && { paid: d.paid === true, item: String(d.item ?? '').slice(0, 20), code: String(d.code ?? '').slice(0, 20), amount: Number(d.amount) || 0 };
}
