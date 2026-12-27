import { useState } from 'react';
import { useAction } from './api.ts';
import { sendLead } from './lead.ts';
import { Button, Problem } from './ui.tsx';
import { HERE } from './where.ts';

/** Asks the team to delete the account. Both app stores want this to start inside the app. */
export function DeleteAccount({ email, phone }: { email: string; phone: string }) {
  const [code, setCode] = useState(''), { busy, error, run } = useAction();
  const ask = () => { if (confirm(`Ask us to delete the account ${email}? You will not be able to sign in with it again. The films ${HERE} stay until you remove them.`)) void run('delete', async () => { setCode(await sendLead({ kind: 'help', name: email.split('@')[0] || 'Customer', email, ...(phone ? { phone } : {}), text: 'Please delete my account, with my email, my phone number and everything kept under them. I asked for this from my profile in the studio.' })); }); };
  return <section className="flow narrow"><h2>Delete your account</h2>
    {code ? <p role="status">We have your request. Your reference is <b>{code}</b>. We write to {email} when your account is deleted.</p> : <><p>This removes your email, your phone number and your account from our records. A person on our team does it and writes to you when it is done.</p><Problem>{error}</Problem><div className="acts"><Button busy={!!busy} onClick={ask}>Delete my account</Button></div></>}
  </section>;
}
