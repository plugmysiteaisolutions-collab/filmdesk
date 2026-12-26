import { useState } from 'react';
import { signUp } from './trial.ts';
import { Button, Field, Problem } from './ui.tsx';

/** Email and phone, the same sign-up as at the front door, for pages that need to know who is paying. */
export function SignUpForm() {
  const [email, setEmail] = useState(''), [phone, setPhone] = useState(''), [ok, setOk] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <form className="flow narrow" onSubmit={(e) => { e.preventDefault(); setBusy(true); setError(''); void signUp(email, phone, ok).then((r) => { if (r.ok) return location.reload(); setBusy(false); setError(r.error); }); }}>
    <Field label="Email"><input type="email" required maxLength={120} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
    <Field label="Phone number" hint="Signed up before? Use the same email and number."><input type="tel" required maxLength={30} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
    <label className="check"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>, and Filmdesk (PlugMySite) may contact me by email, phone call or text. Reply STOP to stop texts.</span></label>
    <Problem>{error}</Problem><Button type="submit" kind="main" busy={busy}>Sign in</Button>
  </form>;
}
