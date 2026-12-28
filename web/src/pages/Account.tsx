import { proof } from '../trial.ts';
import { SignUpForm } from '../SignUpForm.tsx';
import { useEffect, useState } from 'react';
import { TRIAL_DAYS, timeLeft } from '../../../src/core/trial.ts';
import { access, ASK, signOut } from '../trial.ts';
import { Button, Page } from '../ui.tsx';
import { PlanPanel } from './Plan.tsx';

/** Who is here and how long they have, kept up to date. */
function useAccess() {
  const [a, set] = useState(access);
  // Looked at again every half minute, so the countdown moves while the page is open.
  useEffect(() => { const h = () => set(access()); addEventListener('access', h); const t = setInterval(h, 30_000); return () => { removeEventListener('access', h); clearInterval(t); }; }, []);
  return a;
}
const day = (t: number) => new Date(t - 1).toLocaleDateString([], { dateStyle: 'long' });
const moment = (t: number) => new Date(t).toLocaleString([], { dateStyle: 'long', timeStyle: 'short' });
const status = (a: ReturnType<typeof access>) => (a.again ? 'Looking around' : a.paid ? 'Full access' : a.open ? `Free trial, ${timeLeft(a.ends)} left` : 'Trial ended');

/** How much of the free week is left, one block a day. */
function Days({ left }: { left: number }) {
  return <div className="days-bar" role="img" aria-label={`${left} of ${TRIAL_DAYS} free days left`}>{Array.from({ length: TRIAL_DAYS }, (_, i) => <i key={i} className={i < left ? 'on' : ''} />)}</div>;
}

/** The corner of every page: who is signed in, what they have left, and where to go about it. */
export function AccountMenu({ at }: { at: string }) {
  const a = useAccess(), [open, set] = useState(false), name = a.email.split('@')[0] || 'You';
  useEffect(() => set(false), [at]);
  useEffect(() => { if (!open) return; const key = (e: KeyboardEvent) => e.key === 'Escape' && set(false); addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [open]);
  return <div className="account">
    <button type="button" className="account-btn" aria-expanded={open} aria-label={`Your account. ${status(a)}`} onClick={() => set(!open)}><span className="avatar">{name[0]!.toUpperCase()}</span><span className="account-state">{a.again ? 'Sign up' : a.paid ? 'Full access' : `${timeLeft(a.ends)} left`}</span></button>
    {open && <div className="account-pop">
      <p><b>{name}</b><br /><span className="dim">{a.email || 'Using this browser'}</span></p>
      <p>{status(a)}{!a.paid && a.open && <><br /><span className="dim">Ends {moment(a.ends)}</span></>}</p>{a.again && <p className="dim">Try everything first. Sign up when you want to keep a video.</p>}{!a.paid && !a.again && <Days left={a.left} />}
      {a.again ? <button type="button" className="btn main" onClick={() => { set(false); dispatchEvent(new Event(ASK)); }}>Sign up free</button> : <a className="btn main" href="#account">{a.paid ? 'Your profile' : 'Upgrade'}</a>}
      {!a.paid && !a.again && <a className="btn plain" href="#account">Your profile</a>}
      {a.email && <Button kind="quiet" onClick={signOut}>Sign out</Button>}
    </div>}
  </div>;
}

export function AccountPage() {
  const a = useAccess();
  return <Page title="Your *profile*" lead="Your details, your time left and your plan.">
    <section className="flow narrow"><dl className="facts">
      <div><dt>Email</dt><dd>{a.email || 'Not given'}</dd></div>
      <div><dt>Phone</dt><dd>{a.phone || (a.again ? 'Not given' : 'Given when you signed up')}</dd></div>
      <div><dt>Status</dt><dd>{status(a)}</dd></div>
      {a.paid ? <div><dt>Access until</dt><dd>{day(a.until)}</dd></div> : a.ends > 0 && <><div><dt>Trial started</dt><dd>{moment(a.ends - TRIAL_DAYS * 864e5)}</dd></div><div><dt>Trial ends</dt><dd>{moment(a.ends)}</dd></div></>}
    </dl>{!a.paid && !a.again && <Days left={a.left} />}</section>
    {(a.again || !proof().pass) && <section className="flow"><h2>Sign in</h2><SignUpForm /></section>}
    <PlanPanel />
    <section className="flow narrow"><h2>This browser</h2><p>Your films and brand are saved in this browser, not on our servers. Signing out keeps them here, so anyone who signs in on this computer can see them.</p>
      {a.email && <div className="acts"><Button onClick={signOut}>Sign out</Button></div>}</section>
  </Page>;
}
