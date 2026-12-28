import { useState } from 'react';
import { BUILDS, orderLink, PLANS, TRADES } from '../../../src/core/offers.ts';
import { sendLead } from '../lead.ts';
import { type Brand, usd, useAction, useData } from '../api.ts';
import { Button, Dialog, Field, Page, Problem } from '../ui.tsx';

/** What the company behind the studio really sells. What has a price is ordered on its site, and the rest is a message to us. */
export function ServicesPage() {
  const [about, setAbout] = useState<string | null>(null), needs = [...new Set(BUILDS.map((b) => b.need))], out = { target: '_blank', rel: 'noreferrer' } as const;
  return <Page title="The ad worked. *Now what?*" lead="PlugMySite, the company behind GetFilmdesk, runs what comes after the click: the counter, the payments, the replies.">
    <section><h2>Start with a plan</h2><p className="dim">14 days free. Cancel any time. Card processing fees are separate.</p><ul className="plans">{PLANS.map((p) => <li key={p.id}><h3>{p.name}</h3><p className="dim">{p.what}</p><p className="cost"><b>{usd(p.monthly!)}</b> a month</p><ul>{p.has!.map((x) => <li key={x}>{x}</li>)}</ul><a className="btn main" href={orderLink(p.path, p.id)} {...out}>Try it free</a></li>)}</ul></section>
    <section><h2>Already set up for your trade</h2><p className="dim">Open one and look around. Plug Counter includes one, Plug Growth includes all of them.</p><div className="chips">{TRADES.map(([n, path]) => <a key={path} className="btn plain" href={orderLink(`/${path}`, path)} {...out}>{n}</a>)}</div></section>
    <section><h2>Things we build for you</h2><p className="dim">With Plug Crew or Plug Growth. Read about one, or ask us for a price.</p><div className="builds">{needs.map((n) => <div key={n}><h3>{n}</h3><ul>{BUILDS.filter((b) => b.need === n).map((b) => <li key={b.id}><a href={orderLink(b.path, b.id)} {...out}><b>{b.name}</b><span>{b.what}</span></a><Button kind="quiet" onClick={() => setAbout(b.name)}>Ask for a price</Button></li>)}</ul></div>)}</div></section>
    <section className="invite"><div><h2>Something else?</h2><p>A new website, custom software, several locations. Tell us what you need, and a person answers.</p></div><Button kind="main" onClick={() => setAbout('')}>Contact us</Button><a className="btn plain" href={orderLink('/book', 'book')} {...out}>Book a call</a></section>
    {about !== null && <Dialog title={about ? `Ask about ${about}` : 'Contact us'} onClose={() => setAbout(null)}><Ask about={about} /></Dialog>}
  </Page>;
}
function Ask({ about }: { about: string }) {
  const { data: brand } = useData<Brand | null>('/brand'), [f, set] = useState({ name: '', email: '', phone: '', text: '', website: '' }), [code, setCode] = useState(''), { busy, error, run } = useAction(), put = (k: keyof typeof f) => (e: { target: { value: string } }) => set({ ...f, [k]: e.target.value });
  if (code) return <p>We have it. Your reference is <b>{code}</b>. We answer by email.</p>;
  return <form className="flow" onSubmit={(e) => { e.preventDefault(); void run('send', async () => setCode(await sendLead({ kind: 'help', ...f, company: brand?.name ?? '', text: `${about ? `About: ${about}. ` : ''}${f.text}`.trim() }))); }}><div className="grid"><Field label="Your name"><input required maxLength={80} autoComplete="name" value={f.name} onChange={put('name')} /></Field><Field label="Email"><input type="email" required maxLength={120} autoComplete="email" value={f.email} onChange={put('email')} /></Field></div><Field label="What do you need?"><textarea rows={4} required={!about} maxLength={1100} value={f.text} onChange={put('text')} /></Field><input className="hide" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={f.website} onChange={put('website')} /><Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Send</Button></form>;
}
