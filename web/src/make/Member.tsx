import { useEffect, useState } from 'react';
import { type Membership, site } from './api.ts';
import { keepDraft, readDraft } from './draft.ts';

/** A member's own start page. Opening it once lets this device order with their credits. */
export function MemberPage({ code }: { code: string }) {
  const [m, setM] = useState<Membership>(), [error, setError] = useState('');
  useEffect(() => { site.member(code).then((x) => { setM(x); const d = readDraft(); keepDraft({ ...d, member: code, contact: { ...d.contact, name: d.contact.name || x.name, email: d.contact.email || x.email }, make: { ...d.make, name: d.make.name || x.business } }); }, (e: Error) => setError(e.message)); }, [code]);
  if (!m) return <main id="main" className="alone">{error ? <><h1>We could not open this link</h1><p role="alert">{error}</p></> : <p role="status">Loading</p>}</main>;
  return <main id="main" tabIndex={-1} className="alone"><h1>Welcome, {m.name}</h1><p className="cost">{m.left} of {m.credits} credits left</p><p>{m.plan} plan. Your credits start again on {new Date(`${m.resets}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}.</p><a className="btn main big" href="#create">Make a film</a></main>;
}
