/** Website ads someone paid for, kept in this browser. Our server decides what a payment is good for; this only remembers it. */
const KEY = 'filmdesk.ads';
type Kept = { /** A payment that has not been used yet. */ fresh?: string; /** Website to payment. */ sites: Record<string, string> };
let held: Kept = { sites: {} };
const read = (): Kept => { try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null; if (k?.sites) held = k; } catch { /* Storage is off. */ } return held; };
const write = (k: Kept) => { held = k; try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* Kept for this visit only. */ } };
const host = (url: string) => { try { return new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };

export const keepTicket = (t: string) => write({ ...read(), fresh: t.trim() });
export const ticketFor = (url: string) => { const k = read(); return k.sites[host(url)] ?? k.fresh ?? ''; };
/** Called once the server has taken the payment for this website. */
export const spent = (url: string) => { const k = read(), t = ticketFor(url); if (t) write({ sites: { ...k.sites, [host(url)]: t }, ...(k.fresh && k.fresh !== t ? { fresh: k.fresh } : {}) }); };
export const covered = (url: string) => !!read().sites[host(url)];
/** Coming back from the checkout, the address carries the payment. It is kept and taken out of the address. */
export function arrivePaid() {
  const at = new URL(location.href), t = at.searchParams.get('ad') ?? ''; if (!/^cs_(live|test)_\w{10,200}$/.test(t)) return false;
  keepTicket(t); at.searchParams.delete('ad'); at.hash = 'films/site'; history.replaceState(null, '', at); return true;
}
