import { useEffect, useState } from 'react';
import { TRIAL_DAYS } from '../../../src/core/trial.ts';
import { access, type Offer, offer, unlock, peeking } from '../trial.ts';
import { useAction } from '../api.ts';
import { Button, Field, Problem } from '../ui.tsx';

/** One line at the top of the public studio. */
export function TrialLine() {
  const [a, set] = useState(access); useEffect(() => { const h = () => set(access()); addEventListener('access', h); return () => removeEventListener('access', h); }, []); if (a.paid || (a.email && a.open)) return null;
  if (peeking()) return <p className="trial">Sneak peek. <a href="#account">Sign up free to download</a></p>; if (a.again) return <p className="trial over">Please sign in again. <a href="#account">Sign in</a></p>;
  return <p className={a.open ? 'trial' : 'trial over'}>{a.open ? `Free trial: ${a.left} ${a.left === 1 ? 'day' : 'days'} left.` : 'Your free trial has ended.'} <a href="#account">{a.open ? 'See plans' : 'Get access'}</a></p>;
}
export function PlanPanel() {
  const [o, set] = useState<Offer>({ price: '', payUrl: '' }), [code, setCode] = useState(''), [a, setA] = useState(access), { busy, error, run } = useAction();
  useEffect(() => { void offer().then(set); }, []);
  return <section className="flow narrow"><h2>Your plan</h2>
    {a.email && <p className="dim">Signed in as {a.email}.</p>}
    <p>{a.again ? 'Sign in again to see the time you have left.' : a.paid ? `You have full access until ${new Date(a.until - 1).toLocaleDateString([], { dateStyle: 'long', timeZone: 'UTC' })}.` : a.open ? `You have ${a.left} of ${TRIAL_DAYS} free days left.` : 'Your free trial has ended. Your work is still here, and you can read, edit and save copies of it.'}{o.price && !a.paid ? ` After the trial: ${o.price}.` : ''}</p>
    <div className="acts">{o.payUrl ? <a className="btn main" href={o.payUrl} target="_blank" rel="noreferrer">Pay and get your code</a> : <a className="btn main" href="#help">Ask us for access</a>}</div>
    <form className="inline" onSubmit={(e) => { e.preventDefault(); void run('code', async () => { await unlock(code); setA(access()); setCode(''); }); }}><Field label="Have a code?"><input value={code} maxLength={60} autoComplete="off" spellCheck={false} placeholder="FD-" onChange={(e) => setCode(e.target.value)} /></Field><Button type="submit" busy={!!busy} disabled={!code.trim()}>Use this code</Button></form><Problem>{error}</Problem></section>;
}
