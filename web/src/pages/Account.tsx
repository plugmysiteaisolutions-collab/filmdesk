import { proof, peeking } from '../trial.ts';
import { SignUpForm } from '../SignUpForm.tsx';
import { useEffect, useState } from 'react';
import { TRIAL_DAYS } from '../../../src/core/trial.ts';
import { access, signOut } from '../trial.ts';
import { Button, Page } from '../ui.tsx';
import { PlanPanel } from './Plan.tsx';

/** Who is here and how long they have, kept up to date. */
function useAccess() {
  const [a, set] = useState(access);
  useEffect(() => { const h = () => set(access()); addEventListener('access', h); return () => removeEventListener('access', h); }, []);
  return a;
}
const day = (t: number) => new Date(t - 1).toLocaleDateString([], { dateStyle: 'long' });
const status = (a: ReturnType<typeof access>) => (peeking() ? 'Sneak peek. Sign up free to download' : a.again ? 'Please sign in again' : a.paid ? 'Full access' : a.open ? `Free trial, ${a.left} ${a.left === 1 ? 'day' : 'days'} left` : 'Trial ended');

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
    <button type="button" className="account-btn" aria-expanded={open} aria-label={`Your account. ${status(a)}`} onClick={() => set(!open)}><span className="avatar">{name[0]!.toUpperCase()}</span><span className="account-state">{peeking() ? 'Sign up free' : a.again ? 'Sign in' : a.paid ? 'Full access' : `${a.left} ${a.left === 1 ? 'day' : 'days'} left`}</span></button>
    {open && <div className="account-pop">
      <p><b>{name}</b><br /><span className="dim">{a.email || 'Using this browser'}</span></p>
      <p>{status(a)}</p>{!a.paid && !a.again && <Days left={a.left} />}
      <a className="btn main" href="#account">{a.paid ? 'Your profile' : 'Upgrade'}</a>
      {!a.paid && <a className="btn plain" href="#account">Your profile</a>}
      {a.email && <Button kind="quiet" onClick={signOut}>Sign out</Button>}
    </div>}
  </div>;
}

export function AccountPage() {
  const a = useAccess();
  return <Page title="Your profile" lead="Your details, your time left and your plan.">
    <section className="flow narrow"><dl className="facts">
      <div><dt>Email</dt><dd>{a.email || 'Not given'}</dd></div>
      <div><dt>Phone</dt><dd>{a.phone || 'Given when you signed up'}</dd></div>
      <div><dt>Status</dt><dd>{status(a)}</dd></div>
      {a.until > 0 && <div><dt>{a.paid ? 'Access until' : 'Trial ends'}</dt><dd>{day(a.until)}</dd></div>}
    </dl>{!a.paid && !a.again && <Days left={a.left} />}</section>
    {(a.again || !proof().pass) && <section className="flow"><h2>Sign in</h2><SignUpForm /></section>}
    <PlanPanel />
    <section className="flow narrow"><h2>This browser</h2><p>Your films and brand are saved in this browser, not on our servers. Signing out keeps them here, so anyone who signs in on this computer can see them.</p>
      {a.email && <div className="acts"><Button onClick={signOut}>Sign out</Button></div>}</section>
  </Page>;
}
