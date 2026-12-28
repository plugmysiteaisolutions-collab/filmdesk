import { useEffect, useState } from 'react';
import { timeLeft } from '../../../src/core/trial.ts';
import { access, type Offer, offer, unlock } from '../trial.ts';
import { INCLUDED } from '../../../src/core/models.ts';
import { PACKAGES } from '../../../src/core/shop.ts';
import { useAction, usd } from '../api.ts';
import { Button, Field, Problem } from '../ui.tsx';

/** One line at the top of the public studio. */
export function TrialLine() {
  const [a, set] = useState(access); useEffect(() => { const h = () => set(access()); addEventListener('access', h); return () => removeEventListener('access', h); }, []); // While there is time left, the corner of the page already says so.
  if (a.open || a.again) return null;
  return <p className="trial over">Your free trial has ended. <a href="#account">Get access</a></p>;
}
export function PlanPanel() {
  const [o, set] = useState<Offer>({ price: '', payUrl: '' }), [code, setCode] = useState(''), [a, setA] = useState(access), { busy, error, run } = useAction();
  useEffect(() => { void offer().then(set); }, []);
  // Plans are sold on PlugMySite, where the account already is. No separate checkout here.
  const [plan, again] = o.signin ? [new URL('/plan?plan=all', o.signin).href, o.signin] : ['', ''];
  const packs = PACKAGES.filter((p) => p.ads > 0);
  return <><section className="flow narrow"><h2>What you have now</h2>
    {a.email && <p className="dim">Signed in as {a.email}.</p>}
    <p>{a.again ? 'You are looking around. Sign up free for seven days of videos.' : a.paid ? `You have full access until ${new Date(a.until - 1).toLocaleDateString([], { dateStyle: 'long', timeZone: 'UTC' })}.` : a.open ? `Your free trial has ${timeLeft(a.ends)} left.` : 'Your free trial has ended. Your work is still here, and you can read, edit and save copies of it.'}{o.price && !a.paid ? ` After the trial: ${o.price}.` : ''}</p>
    {plan && !a.paid && <><p>Plug Crew on PlugMySite includes this studio and the AI line suggestions. Subscribe there with {a.email || 'the email you use here'}, then come back through Refresh my access. The price is shown before you pay.</p>
      <div className="acts"><a className="btn main" href={plan}>Upgrade on PlugMySite</a><a className="btn plain" href={again}>Refresh my access</a></div></>}
    <div className="acts">{o.payUrl ? <a className="btn main" href={o.payUrl} target="_blank" rel="noreferrer">Pay and get your code</a> : <a className="btn plain" href="#help">Ask us something</a>}</div>
    <form className="inline" onSubmit={(e) => { e.preventDefault(); void run('code', async () => { await unlock(code); setA(access()); setCode(''); }); }}><Field label="Have a code?"><input value={code} maxLength={60} autoComplete="off" spellCheck={false} placeholder="FD-" onChange={(e) => setCode(e.target.value)} /></Field><Button type="submit" busy={!!busy} disabled={!code.trim()}>Use this code</Button></form><Problem>{error}</Problem></section>
    <section><h2>What you can have</h2><ul className="plans"><li><h3>Look around</h3><p className="dim">No account.</p><p className="cost"><b>Free</b></p><ul><li>Every tab, template and effect</li><li>Change anything and watch it play</li><li>Seven days of finished videos when you sign up</li></ul></li>
      {packs.map((p) => <li key={p.id}><h3>{p.name}</h3><p className="dim">{p.about}</p><p className="cost"><b>{usd(p.price)}</b> once</p><ul><li>{p.ads === 1 ? 'One video' : `${p.ads} videos`} made for you, checked by a person</li><li>{p.studio === 14 ? 'Two weeks' : 'Three months'} in the studio, as many videos as you like</li><li>Every template, effect and caption style</li>{p.id === 'short' && o.clips && <li>{INCLUDED} credits for AI video</li>}</ul><a className="btn main" href="/#create">Get it</a></li>)}</ul></section></>;
}
