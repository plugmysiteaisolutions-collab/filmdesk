/** Website ads someone paid for, kept in this browser. Our server decides what a payment is good for; this only remembers it. */
import { offer, proof } from './trial.ts';

/** How long one payment covers its website. */
export const AD_DAYS = 14;
const KEY = 'filmdesk.ads';
type Kept = { /** A payment that has not been used yet. */ fresh?: string; /** Website to payment. */ sites: Record<string, string>; /** Website to the moment its payment ends. */ ends?: Record<string, number> };
let held: Kept = { sites: {} };
const read = (): Kept => { try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null; if (k?.sites) held = k; } catch { /* Storage is off. */ } return held; };
const write = (k: Kept) => { held = k; try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* Kept for this visit only. */ } };
const host = (url: string) => { try { return new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };

export const keepTicket = (t: string) => write({ ...read(), fresh: t.trim() });
export const ticketFor = (url: string) => { const k = read(); return (covered(url) ? k.sites[host(url)] : k.fresh) ?? ''; };
/** Called once the server has taken the payment for this website. Says when it ends. Trying again with the same payment does not make it longer. */
export const spent = (url: string) => { const k = read(), t = ticketFor(url), h = host(url); if (!t) return 0; const end = k.sites[h] === t && k.ends?.[h] ? k.ends[h] : Date.now() + AD_DAYS * 864e5; write({ sites: { ...k.sites, [h]: t }, ends: { ...k.ends, [h]: end }, ...(k.fresh && k.fresh !== t ? { fresh: k.fresh } : {}) }); return end; };
export const covered = (url: string) => (read().ends?.[host(url)] ?? 0) > Date.now();
export type Gate = 'open' | 'locked' | /** We could not find out, so nothing is given away. */ 'unknown';
/** Our own team. The server says so, and it is asked once a visit. */
let owner: Promise<boolean> | undefined;
export const isOwner = () => (owner ??= !proof().pass ? Promise.resolve(false) : fetch('/api/research', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), action: 'status' }) }).then((r) => r.json()).then((me: { admin?: boolean } | null) => !!me?.admin).catch(() => { owner = undefined; return false; }));
/** Whether this website's ad may be made here. Asked again each time a video is made, not only on the page that sells it. */
export async function adGate(url: string): Promise<Gate> {
  if (covered(url)) return 'open';
  if (await isOwner()) return 'open';
  return (await offer()).ad ? 'locked' : 'unknown';
}
export async function needAd(url: string) {
  const g = await adGate(url); if (g === 'open') return;
  throw new Error(g === 'locked' ? `One payment makes one website's ad, for ${AD_DAYS} days. Open Website to ad to get this one.` : 'We could not check your payment. Check your connection and try again.');
}
/** Coming back from the checkout, the address carries the payment. It is kept and taken out of the address. */
export function arrivePaid() {
  const at = new URL(location.href), t = at.searchParams.get('ad') ?? ''; if (!/^cs_(live|test)_\w{10,200}$/.test(t)) return false;
  keepTicket(t); at.searchParams.delete('ad'); at.hash = 'films/site'; history.replaceState(null, '', at); return true;
}
