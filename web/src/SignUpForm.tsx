import { useState } from 'react';
import { confirmCode, signUp } from './trial.ts';
import { Button, Field, Problem } from './ui.tsx';

/** The same two steps as at the front door, for pages that need to know who is paying. */
export function SignUpForm() {
  const [email, setEmail] = useState(''), [phone, setPhone] = useState(''), [ok, setOk] = useState(false), [code, setCode] = useState(''), [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const go = async () => {
    setBusy(true); setError('');
    const r = await (sent ? confirmCode(email, phone, code) : signUp(email, phone, ok));
    if (!r.ok) { setBusy(false); return setError(r.error); }
    if (sent) return location.reload();
    setSent(true); setBusy(false);
  };
  return <form className="flow narrow" onSubmit={(e) => { e.preventDefault(); void go(); }}>
    {sent ? <>
      <p>We emailed a 6-number code to <b>{email}</b>. It works for 10 minutes; check spam too.</p>
      <Field label="Code"><input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
      <Problem>{error}</Problem><Button type="submit" kind="main" busy={busy}>Sign in</Button>
      <button type="button" className="link" onClick={() => { setSent(false); setCode(''); setError(''); }}>Send a new code</button>
    </> : <>
      <Field label="Email"><input type="email" required maxLength={120} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Phone number"><input type="tel" required maxLength={30} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      <label className="check"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>, and Filmdesk (PlugMySite) may contact me by email, phone call or text. Reply STOP to stop texts.</span></label>
      <Problem>{error}</Problem><Button type="submit" kind="main" busy={busy}>Email me a code</Button>
    </>}
  </form>;
}
