import { daysLeft, TRIAL_DAYS, TRIAL_OVER } from '../../src/core/trial.ts';

/**
 * Who may use the public studio, kept in this browser. With sign-up on, a pass from their email and phone, or a code, opens it.
 * The studio runs in the browser, so this stops ordinary use after the trial, not someone rewriting the program.
 */
const KEY = 'filmdesk.access';
type Kept = { started: number; code?: string; until?: number; pass?: string; email?: string; phone?: string; kind?: 'trial' | 'paid'; signin?: string; /** Someone who bought one website ad can finish it until then, even when the trial is over. */ ad?: number };
let held: Kept | null = null;
function read(): Kept { try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null; if (k?.started) return (held = k); } catch { /* Storage is off. */ } return held ?? write({ started: Date.now() }); }
function write(k: Kept) { held = k; try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* Kept for this visit only. */ } return k; }
type Access = { paid: boolean; until: number; ends: number; left: number; open: boolean; email: string; phone: string; again: boolean; /** A website ad was bought and its two weeks are not over. */ ad?: boolean };
const withAd = (a: Access, k: Kept): Access => { if (!k.ad || k.ad <= Date.now()) return a; return k.ad > a.ends ? { ...a, ends: k.ad, left: Math.ceil((k.ad - Date.now()) / 864e5), open: true, again: false, ad: true } : { ...a, ad: true }; };
export function access(): Access {
  const k = read(), live = !!k.until && k.until > Date.now();
  if (!k.signin) { const paid = live, left = daysLeft(k.started); return withAd({ paid, until: k.until ?? 0, ends: paid ? k.until! : k.started + TRIAL_DAYS * 864e5, left, open: paid || left > 0, email: '', phone: '', again: false }, k); }
  const paid = live && k.kind !== 'trial', left = live ? Math.ceil((k.until! - Date.now()) / 864e5) : 0;
  // No pass at all: someone looking around, or signed out. They can try everything and sign up when they want to keep a video.
  return withAd({ paid, until: k.until ?? 0, ends: k.until ?? 0, left, open: live, email: k.email ?? '', phone: k.phone ?? '', again: !live && !k.pass }, k);
}
/** What this browser can show the server to prove who it is. */
export const proof = () => { const k = read(); return { pass: k.pass ?? '', code: k.code ?? '' }; };
/** Called when a payment for one website ad was used. The studio stays open until then. */
export const adBought = (until: number) => { write({ ...read(), ad: Math.max(read().ad ?? 0, until) }); dispatchEvent(new Event('access')); };
/** The page listens for this and asks the visitor to sign up. */
export const ASK = 'ask-signup';
/** Stops anything that needs an account or a plan. Someone without an account is asked to make one. */
export function needAccess() { const a = access(); if (a.open) return; if (a.again) { dispatchEvent(new Event(ASK)); throw new Error('Sign up free to make your video. Your work is saved here.'); } throw new Error(TRIAL_OVER); }

export type Offer = { price: string; payUrl: string; signin?: string; /** AI clips can be bought and made. */ clips?: boolean; /** One AI website ad. Only our own site sells them. */ ad?: { price: string; url: string } };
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
type Failed = { ok: false; over: boolean; error: string };
async function post(body: object): Promise<{ ok: true; pass?: string } | Failed> {
  const r = await fetch('/api/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const d = (await r?.json().catch(() => null)) as { pass?: string; sent?: boolean; error?: string } | null;
  if (r?.ok && (d?.pass || d?.sent)) return { ok: true, pass: d.pass };
  return { ok: false, over: r?.status === 402, error: d?.error ?? 'We could not reach the site. Check your connection and try again.' };
}
/** Step one: email and phone. A code goes to the email. */
export const signUp = (email: string, phone: string, contact_ok: boolean) => post({ email, phone, contact_ok });
/** The same for someone who bought a video: only the email they paid with. */
export const signInPaid = (email: string) => post({ email, paid: true });
/** Step two: the code opens the studio, on this device or another, and after paying. The pass is checked on reload. */
export async function confirmCode(email: string, phone: string, code: string): Promise<{ ok: true } | Failed> {
  const d = await post({ email, code: code.trim() });
  if (!d.ok) return d;
  write({ ...read(), pass: d.pass, phone, until: 0, kind: undefined });
  return { ok: true };
}
/** Forgets who is here. Films stay in the browser. */
export function signOut() {
  const { started, signin } = read(); write({ started, signin }); location.reload();
}
/** A paid pass for the person already here, which should take the place of their trial pass. The server still checks it. */
export function upgrades(pass: string, email: string) {
  try { const p = JSON.parse(atob(pass.split('.')[1]!.replaceAll('-', '+').replaceAll('_', '/'))) as { k?: unknown; e?: unknown }; return p.k === 'paid' && !!email && p.e === email; } catch { return false; }
}
/** Who a pass is for, to ask before using it. The server still checks it. */
const passFor = (pass: string) => { try { return String((JSON.parse(atob(pass.split('.')[1]!.replaceAll('-', '+').replaceAll('_', '/'))) as { e?: unknown }).e ?? ''); } catch { return ''; } };
/** When the pass itself says it runs out. 0 if it cannot be read. */
export function passEnds(pass: string) {
  try { const exp = (JSON.parse(atob(pass.split('.')[1]!.replaceAll('-', '+').replaceAll('_', '/'))) as { exp?: number }).exp; return typeof exp === 'number' ? exp : 0; } catch { return 0; }
}
/** Called on the way to PlugMySite's sign-in, so the way back is known and expected. */
export const leaving = () => { try { sessionStorage.setItem('back', location.hash); sessionStorage.setItem('signing-in', '1'); } catch { /* They land on the start page instead, and are asked once. */ } };
/** Runs before the studio starts. Checks what is kept with the server, and says whether to open the studio. */
export async function arrive(): Promise<{ state: 'open' } | { state: 'over' | 'offline'; payUrl: string }> {
  // A sign-up finished on PlugMySite's page arrives after the #. It replaces an open studio's pass only with a paid one for the same email.
  const handed = /^#pass=(FDP\.[\w-]+\.[\w-]+)$/.exec(location.hash)?.[1];
  if (handed) {
    const back = sessionStorage.getItem('back') ?? ''; sessionStorage.removeItem('back'); history.replaceState(null, '', location.pathname + location.search + (/^#[\w/-]+$/.test(back) ? back : ''));
    // A link can come from anyone, so a pass that this browser did not ask for is used only after the person agrees.
    // Someone whose studio is already kept here under the same email is not asked again.
    const same = !!read().pass && !!passFor(handed) && passFor(read().pass!) === passFor(handed), asked = same || !!sessionStorage.getItem('signing-in'); sessionStorage.removeItem('signing-in');
    if ((asked || confirm(`Open the studio as ${passFor(handed)}?`)) && (!read().pass || !access().open || (!access().paid && upgrades(handed, access().email)))) write({ ...read(), pass: handed, until: 0, kind: undefined });
  }
  const o = await offer(), kept = read();
  // No answer from the site: trust a pass that has not run out, and otherwise wait.
  const signin = o.signin ?? kept.signin ?? '';
  if (o.signin !== undefined) write({ ...read(), signin: o.signin || undefined });
  if (!signin) return { state: 'open' };
  if (kept.pass) {
    const d = await check({ pass: kept.pass }).catch(() => null);
    if (d?.until) write({ ...read(), until: d.until, email: d.email, kind: d.kind });
    // Refused but not run out: an older kind of pass. Forget it, so it is not mistaken for an ended trial.
    else if (d?.status === 403 && (kept.kind !== 'paid' || !kept.code)) write({ ...read(), until: 0, kind: undefined, pass: passEnds(kept.pass) > Date.now() ? undefined : kept.pass });
  }
  const now = access(); if (now.open || now.again) return { state: 'open' };
  // Only a pass whose own time has passed means the trial is over. One that could not be checked means try again.
  const { pass } = read();
  return { state: o.signin === undefined || passEnds(pass ?? '') > Date.now() ? 'offline' : 'over', payUrl: o.payUrl };
}
