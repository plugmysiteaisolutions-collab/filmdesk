import { useState } from 'react';
import { confirmCode, signUp } from './trial.ts';
import { Button, Field, Problem } from './ui.tsx';
import { APP } from './where.ts';

/** Sign-in lives on PlugMySite, which sends the visitor back here with the studio open. */
export function SignUpForm() {
  if (APP) return <PhoneSignUp />;
  return <div className="flow narrow">
    <p>Sign in or create your account on PlugMySite, then you come straight back.</p>
    <a className="btn main" href="https://plugmysite.com/filmdesk">Sign in or create account</a>
  </div>;
}

/** In the phone app nothing can send the visitor back, so the same two steps happen here: email and phone, then the code from the email. */
function PhoneSignUp() {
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
      <p>We emailed a 6-number code to <b>{email}</b>. It works for 10 minutes. Check your spam folder too.</p>
      <Field label="Code"><input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
      <Problem>{error}</Problem><Button type="submit" kind="main" busy={busy}>Sign in</Button>
      <button type="button" className="link" onClick={() => { setSent(false); setCode(''); setError(''); }}>Send a new code</button>
    </> : <>
      <Field label="Email"><input type="email" required maxLength={120} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Phone number"><input type="tel" required maxLength={30} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      <label className="check"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>I agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>, and GetFilmdesk (PlugMySite) may contact me by email, phone call or text. Reply STOP to stop texts.</span></label>
      <Problem>{error}</Problem><Button type="submit" kind="main" busy={busy}>Email me a code</Button>
    </>}
  </form>;
}
