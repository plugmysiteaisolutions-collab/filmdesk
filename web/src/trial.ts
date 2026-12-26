import { daysLeft, TRIAL_OVER } from '../../src/core/trial.ts';

/**
 * Who may use the public studio, kept in this browser. With sign-in on, a PlugMySite pass or a code opens it.
 * The studio runs in the browser, so this stops ordinary use after the trial, not someone rewriting the program.
 */
const KEY = 'filmdesk.access';
type Kept = { started: number; code?: string; until?: number; pass?: string; email?: string; kind?: 'trial' | 'paid'; signin?: string };
let held: Kept | null = null;
function read(): Kept { try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null; if (k?.started) return (held = k); } catch { /* Storage is off. */ } return held ?? write({ started: Date.now() }); }
function write(k: Kept) { held = k; try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* Kept for this visit only. */ } return k; }
export function access() {
  const k = read(), live = !!k.until && k.until > Date.now();
  if (!k.signin) { const paid = live, left = daysLeft(k.started); return { paid, until: k.until ?? 0, left, open: paid || left > 0, email: '' }; }
  const paid = live && k.kind !== 'trial', left = live ? Math.ceil((k.until! - Date.now()) / 864e5) : 0;
  return { paid, until: k.until ?? 0, left, open: live, email: k.email ?? '' };
}
/** Stops anything that needs a plan. */
export function needAccess() { if (!access().open) throw new Error(TRIAL_OVER); }

export type Offer = { price: string; payUrl: string; signin?: string };
export const offer = (): Promise<Offer> => fetch('/api/plan').then((r) => (r.ok ? (r.json() as Promise<Offer>) : Promise.reject(new Error()))).catch(() => ({ price: '', payUrl: '' }));
async function check(body: { code: string } | { pass: string }) {
  const r = await fetch('/api/unlock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => { throw new Error('We could not reach the site. Check your connection and try again.'); });
  const d = (await r.json().catch(() => ({}))) as { until?: number; email?: string; kind?: 'trial' | 'paid'; error?: string };
  return { status: r.status, ...d };
}
export async function unlock(code: string) {
  const d = await check({ code: code.trim() }); if (!d.until) throw new Error(d.error ?? 'That code did not work.');
  write({ ...read(), code: code.trim(), until: d.until, kind: 'paid' }); dispatchEvent(new Event('access'));
}
/**
 * Runs before the studio starts. Takes the pass from the address after sign-in, checks what is kept with the server,
 * and says whether to open the studio or where to sign in.
 */
export async function arrive(): Promise<{ state: 'open' } | { state: 'signin' | 'over' | 'offline'; signin: string; payUrl: string }> {
  const given = /^#pass=([A-Za-z0-9._-]+)$/.exec(location.hash)?.[1];
  if (given) history.replaceState(null, '', location.pathname);
  const o = await offer(), kept = read();
  // No answer from the site: trust a pass that has not run out, and otherwise wait.
  const signin = o.signin ?? kept.signin ?? '';
  if (o.signin !== undefined) write({ ...read(), signin: o.signin || undefined });
  if (!signin) return { state: 'open' };
  const pass = given ?? kept.pass;
  if (pass) {
    const d = await check({ pass }).catch(() => null);
    if (d?.until) write({ ...read(), pass, until: d.until, email: d.email, kind: d.kind });
    else if (d?.status === 403 && (given || kept.kind !== 'paid' || !kept.code)) write({ ...read(), pass, until: 0 });
  }
  if (access().open) return { state: 'open' };
  return { state: o.signin === undefined ? 'offline' : read().pass ? 'over' : 'signin', signin, payUrl: o.payUrl };
}
