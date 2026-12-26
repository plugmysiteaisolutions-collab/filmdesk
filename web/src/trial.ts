import { daysLeft, TRIAL_OVER } from '../../src/core/trial.ts';

/**
 * The trial and paid access on the public site, kept in this browser. It is a polite gate, not a lock:
 * clearing the browser's data starts it again. Real accounts would be needed to stop that.
 */
const KEY = 'filmdesk.access';
type Kept = { started: number; code?: string; until?: number };
let held: Kept | null = null;
function read(): Kept { try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null; if (k?.started) return (held = k); } catch { /* Storage is off. */ } return held ?? write({ started: Date.now() }); }
function write(k: Kept) { held = k; try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* Kept for this visit only. */ } return k; }
export function access() { const k = read(), paid = !!k.until && k.until > Date.now(), left = daysLeft(k.started); return { paid, until: k.until ?? 0, left, open: paid || left > 0 }; }
/** Stops anything that needs a plan. */
export function needAccess() { if (!access().open) throw new Error(TRIAL_OVER); }

export type Offer = { price: string; payUrl: string };
export const offer = (): Promise<Offer> => fetch('/api/plan').then((r) => (r.ok ? (r.json() as Promise<Offer>) : Promise.reject(new Error()))).catch(() => ({ price: '', payUrl: '' }));
export async function unlock(code: string) {
  const r = await fetch('/api/unlock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }).catch(() => { throw new Error('We could not reach the site. Check your connection and try again.'); });
  const d = (await r.json().catch(() => ({}))) as { until?: number; error?: string }; if (!r.ok || !d.until) throw new Error(d.error ?? 'That code did not work.');
  write({ ...read(), code: code.trim(), until: d.until }); dispatchEvent(new Event('access'));
}
