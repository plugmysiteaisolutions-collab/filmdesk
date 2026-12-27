import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { BlobNotFoundError, del, get, put } from '@vercel/blob';

/**
 * One payment, one website. A ticket is either a finished Stripe checkout, which Stripe itself confirms, or a code we
 * made for someone who paid another way. It belongs to the first website it is used on, and gives a few tries there.
 */
export const TRIES = 3;
export const PRICE = '$49';
type Env = Record<string, string | undefined>;
const sign = (text: string, secret: string) => createHmac('sha256', secret).update(`ad:${text}`).digest('hex').slice(0, 16).toUpperCase();
export function makeTicket(secret: string) { if (secret.length < 24) throw new Error('ACCESS_SECRET needs at least 24 characters.'); const body = randomBytes(6).toString('hex').toUpperCase(); return `AD-${body}-${sign(body, secret)}`; }
const ours = (t: string, secret: string) => { const m = /^AD-([0-9A-F]{12})-([0-9A-F]{16})$/.exec(t.toUpperCase()); return !!m && secret.length >= 24 && timingSafeEqual(Buffer.from(m[2]!), Buffer.from(sign(m[1]!, secret))); };

/** Where people pay, and what it costs. */
export const sale = (env: Env) => { const url = env.STUDIO_AD_PAY_URL ?? ''; return { price: (env.STUDIO_AD_PRICE || PRICE).slice(0, 20), url: url.startsWith('https://') && env.STRIPE_KEY && env.STRIPE_AD_LINK && env.BLOB_READ_WRITE_TOKEN ? url : '' }; };

/** Whether this ticket was paid for. Only a checkout for this product counts, not any other sale on the same account. */
export async function paidFor(ticket: string, env: Env, send: typeof fetch = fetch): Promise<boolean> {
  if (ours(ticket, env.ACCESS_SECRET ?? '')) return true;
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(ticket) || !env.STRIPE_KEY || !env.STRIPE_AD_LINK) return false;
  const r = await send(`https://api.stripe.com/v1/checkout/sessions/${ticket}`, { redirect: 'error', signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${env.STRIPE_KEY}` } });
  if (r.status === 404) return false; if (!r.ok) throw new Error(`Stripe answered ${r.status}`);
  const s = (await r.json()) as { status?: string; payment_status?: string; payment_link?: string; livemode?: boolean };
  return s.status === 'complete' && s.payment_status === 'paid' && s.payment_link === env.STRIPE_AD_LINK && (s.livemode === true || env.STRIPE_KEY.includes('_test_'));
}

/** Small notes that can be written only once. That is what makes a ticket run out, even when two requests arrive together. */
export type Notes = { /** False when it was already there. */ write: (path: string, text: string) => Promise<boolean>; read: (path: string) => Promise<string>; drop: (path: string) => Promise<void> };
export function blobNotes(token: string): Notes {
  return {
    write: async (path, text) => { try { await put(path, text, { access: 'public', token, addRandomSuffix: false, allowOverwrite: false, contentType: 'text/plain' }); return true; } catch (e) { if (/already exists/i.test((e as Error).message)) return false; throw e; } },
    read: async (path) => { try { const r = await get(path, { access: 'public', token }); return r?.stream ? await new Response(r.stream).text() : ''; } catch (e) { if (e instanceof BlobNotFoundError) return ''; throw e; } },
    drop: (path) => del(path, { token }),
  };
}
export const siteName = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, '');
/** Takes one try. `back` returns it when the ad could not be written. */
export async function take(ticket: string, website: string, secret: string, notes: Notes): Promise<{ left: number; back: () => Promise<void> } | { error: 'other' | 'used' }> {
  const key = (t: string) => createHmac('sha256', secret).update(t).digest('hex'), at = `ads/${key(ticket.toUpperCase().startsWith('AD-') ? ticket.toUpperCase() : ticket)}`, mine = key(siteName(website));
  if (!(await notes.write(`${at}/site`, mine)) && (await notes.read(`${at}/site`)) !== mine) return { error: 'other' };
  for (let n = 1; n <= TRIES; n++) if (await notes.write(`${at}/${n}`, 'used')) return { left: TRIES - n, back: () => notes.drop(`${at}/${n}`) };
  return { error: 'used' };
}
