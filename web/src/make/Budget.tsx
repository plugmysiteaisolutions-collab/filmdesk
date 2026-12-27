import { useId, useRef, useState } from 'react';
import { forBudget, includes, type Package } from '../../../src/core/shop.ts';
import { LIVE, money, SHOWING, site, useInfo } from './api.ts';

/** On our own site every film is priced for its project, so a package shows where its price starts. */
export const cost = (p: Pick<Package, 'price' | 'from'>) => `${p.from || LIVE ? 'From ' : ''}${money(p.price)}`;
/** The slider moves in even steps between the prices, so a small budget is as easy to set as a large one. */
export function BudgetSlider({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const info = useInfo(), id = useId(), { pick, covered, short, next } = forBudget(info, value), top = Math.max(...info.packages.map((p) => p.price)) * 1.3, low = 50, k = Math.log(top / low), at = Math.round((Math.log(Math.max(low, value) / low) / k) * 100);
  const set = (x: number) => { const n = low * Math.exp((k * x) / 100), step = n < 500 ? 10 : n < 2000 ? 50 : 100; onChange(Math.round(n / step) * step); };
  return <div className="budget"><label htmlFor={id}>Your budget <output>{money(value)}</output></label><input id={id} type="range" min={0} max={100} value={at} onChange={(e) => set(Number(e.target.value))} aria-valuetext={money(value)} />
    <p role="status">{covered ? <><b>{pick.name}</b> fits, at {cost(pick)}.{next && ` ${money(next.price - value)} more gets you ${next.name}.`}</> : <>Films start at {money(pick.price)}, {money(short)} above this budget.</>}</p></div>;
}
export function Packages({ value, best, onPick, action, credits }: { /** Shows what each film takes from a member's month. */ credits?: boolean; value?: string; best: string; onPick: (id: string) => void; action?: string }) {
  const { packages } = useInfo();
  return <ul className="packs">{packages.map((p) => <li key={p.id} className={(value ?? best) === p.id ? 'on' : ''}><h3>{p.name}</h3><p className="cost">{credits && p.credits ? `${p.credits} ${p.credits === 1 ? 'credit' : 'credits'}` : cost(p)}</p><p>{p.about}</p><ul>{includes(p).map((x) => <li key={x}>{x}</li>)}</ul><p className="days">Ready about {p.days} days after payment</p><button type="button" className={`btn ${(value ?? best) === p.id ? 'main' : ''}`} aria-pressed={value === undefined ? undefined : value === p.id} onClick={() => onPick(p.id)}>{action ?? (value === p.id ? 'Chosen' : `Choose ${p.name}`)}</button></li>)}</ul>;
}

/** Monthly plans, with a short form to ask for one. */
export function Plans() {
  const { plans } = useInfo(), [plan, setPlan] = useState(''), [f, setF] = useState({ name: '', business: '', email: '', need: '' }), [error, setError] = useState(''), [state, setState] = useState<'' | 'busy' | 'sent'>(''), p = plans.find((x) => x.id === plan), form = useRef<HTMLFormElement>(null);
  if (!plans.length) return null; const send = async () => { setState('busy'); setError(''); try { await site.join({ plan, ...f }); setState('sent'); } catch (e) { setError((e as Error).message); setState(''); } };
  return <section className="plans" id="monthly"><header><h2>Need films every month?</h2><p>A plan gives you credits on the first of each month. Unused credits do not carry over.</p></header>
    <ul>{plans.map((x) => <li key={x.id} className={x.id === plan ? 'on' : ''}><h3>{x.name}</h3><p className="cost">{x.quote ? `From ${money(x.price)}` : money(x.price)}<small> a month</small></p><p><b>{x.credits}{x.quote ? ' or more' : ''} credits.</b> {x.about}</p><button type="button" className="btn" aria-pressed={x.id === plan} onClick={() => { setPlan(x.id); setState(''); setTimeout(() => form.current?.querySelector('input')?.focus(), 30); }}>{x.quote ? 'Ask for a quote' : `Ask for ${x.name}`}</button></li>)}</ul>
    {p && (state === 'sent' ? <p className="heads" role="status">{SHOWING ? 'On the real site, this request now reaches the owner. This copy sent nothing.' : 'Thank you. We will email you how to pay, then your private link.'}</p> : <form ref={form} onSubmit={(e) => { e.preventDefault(); void send(); }}><h3>{p.quote ? 'Tell us what you need' : `Join ${p.name}`}</h3><div className="twoup">{([['name', 'Your name', 'name'], ['business', 'Business', 'organization'], ['email', 'Email', 'email']] as const).map(([k, l, a]) => <label className="field" key={k}>{l}<input type={k === 'email' ? 'email' : 'text'} autoComplete={a} required={k !== 'business'} maxLength={80} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}</div>
      <label className="field">{p.quote ? 'How many films a month, where will you post them, and what is your budget?' : 'Anything we should know?'}<textarea rows={3} maxLength={1000} required={p.quote} value={f.need} onChange={(e) => setF({ ...f, need: e.target.value })} /></label>{error && <p className="bad" role="alert">{error}</p>}<button className="btn main" disabled={state === 'busy'}>Send request</button></form>)}</section>;
}
