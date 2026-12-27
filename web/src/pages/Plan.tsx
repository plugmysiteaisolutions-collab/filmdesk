import { useEffect, useState } from 'react';
import { timeLeft } from '../../../src/core/trial.ts';
import { access, type Offer, offer, unlock } from '../trial.ts';
import { useAction } from '../api.ts';
import { Button, Field, Problem } from '../ui.tsx';

/** One line at the top of the public studio. */
export function TrialLine() {
  const [a, set] = useState(access); useEffect(() => { const h = () => set(access()); addEventListener('access', h); return () => removeEventListener('access', h); }, []); // While there is time left, the corner of the page already says so.
  if (a.open) return null;
  if (a.again) return <p className="trial over">Please sign in again. <a href="#account">Sign in</a></p>;
  return <p className="trial over">Your free trial has ended. <a href="#account">Get access</a></p>;
}
export function PlanPanel() {
  const [o, set] = useState<Offer>({ price: '', payUrl: '' }), [code, setCode] = useState(''), [a, setA] = useState(access), { busy, error, run } = useAction();
  useEffect(() => { void offer().then(set); }, []);
  // Plans are sold on PlugMySite, where the account already is. No separate checkout here.
  const [plan, again] = o.signin ? [new URL('/plan?plan=all', o.signin).href, o.signin] : ['', ''];
  return <section className="flow narrow"><h2>Your plan</h2>
    {a.email && <p className="dim">Signed in as {a.email}.</p>}
    <p>{a.again ? 'Sign in again to see the time you have left.' : a.paid ? `You have full access until ${new Date(a.until - 1).toLocaleDateString([], { dateStyle: 'long', timeZone: 'UTC' })}.` : a.open ? `Your free trial has ${timeLeft(a.ends)} left.` : 'Your free trial has ended. Your work is still here, and you can read, edit and save copies of it.'}{o.price && !a.paid ? ` After the trial: ${o.price}.` : ''}</p>
    {plan && !a.paid && <><p>Plug Crew on PlugMySite includes this studio and the AI line suggestions. Subscribe there with {a.email || 'the email you use here'}, then come back through Refresh my access. The price is shown before you pay.</p>
      <div className="acts"><a className="btn main" href={plan}>Upgrade on PlugMySite</a><a className="btn plain" href={again}>Refresh my access</a></div></>}
    {!plan && !o.payUrl && !a.paid && <p className="dim">Paid plans are not on sale online yet. Ask us, and we will send you a code.</p>}
    <div className="acts">{o.payUrl ? <a className="btn main" href={o.payUrl} target="_blank" rel="noreferrer">Pay and get your code</a> : <a className={plan ? 'btn plain' : 'btn main'} href="#help">Ask us for access</a>}</div>
    <form className="inline" onSubmit={(e) => { e.preventDefault(); void run('code', async () => { await unlock(code); setA(access()); setCode(''); }); }}><Field label="Have a code?"><input value={code} maxLength={60} autoComplete="off" spellCheck={false} placeholder="FD-" onChange={(e) => setCode(e.target.value)} /></Field><Button type="submit" busy={!!busy} disabled={!code.trim()}>Use this code</Button></form><Problem>{error}</Problem></section>;
}
