import { useEffect, useMemo, useRef, useState } from 'react';
import { FORMATS } from '../../../src/core/formats.ts';
import { DEMOS, includes, type Make, makeChecks, makeFilm, OrderAsk, STORIES, story, THEMES } from '../../../src/core/shop.ts';
import { checkout, money, shrink, site, type Uploads, useInfo } from './api.ts';
import { cost } from './Budget.tsx';
import { drawable, FONTS, Text, Watch } from './Create.tsx';
import { type Draft, dropDraft, keepDraft, readDraft } from './draft.ts';
import './buy.css';

const STEPS = ['Film', 'Business', 'Words and look', 'Order'] as const;
const PLACES = FORMATS.filter((f) => !['short', 'story', 'vertical-ad'].includes(f.id));

/** Ordering a film: choose it, say who you are, check the words, pay. The price is the price of the film you chose, all the way through. */
export function BuyPage({ from }: { from: string }) {
  const info = useInfo(), example = DEMOS.find((d) => d.id === from), films = info.packages.filter((p) => !p.from), quoted = info.packages.find((p) => p.from);
  const [d, setD] = useState<Draft>(() => { const old = readDraft(); return example ? { ...old, make: { ...old.make, story: example.make.story, opening: 0, edits: {}, colors: example.make.colors, font: example.make.font } } : old; });
  const [at, setAt] = useState(() => Number(history.state?.step) || 0), [honest, setHonest] = useState(false), [error, setError] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState<'' | 'pay' | 'free'>(''), head = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { const t = setTimeout(() => keepDraft(d), 400); return () => clearTimeout(t); }, [d]);
  // The browser's own Back button goes back one step, and not off the page.
  useEffect(() => { const back = () => setAt(Number(history.state?.step) || 0); addEventListener('popstate', back); return () => removeEventListener('popstate', back); }, []);
  useEffect(() => { if (!moved.current) { moved.current = true; return; } scrollTo(0, 0); head.current?.focus({ preventScroll: true }); setError(''); }, [at]);
  const p = films.find((x) => x.id === d.pack) ?? films[0]!, change = (x: Partial<Draft>) => setD((o) => ({ ...o, ...x, order: '' })), set = (m: Partial<Make>) => setD((o) => ({ ...o, order: '', make: { ...o.make, ...m } }));
  // What a film includes is what gets ordered, so nothing can add to its price.
  const make: Make = useMemo(() => ({ ...d.make, length: p.full ? 'full' : 'short', formats: d.make.formats.slice(0, p.shapes) }), [d.make, p]), s = story(make.story), seen = drawable(make), film = useMemo(() => makeFilm(seen), [seen]), checks = useMemo(() => makeChecks(seen), [seen]);
  const openings = useMemo(() => [0, 1, 2].map((n) => makeFilm({ ...seen, edits: {} }, n).scenes[0]!.headline.replaceAll('*', '')), [seen]);
  const step = (n: number) => { if (n > 1 && !make.name.trim()) { if (at !== 1) { history.pushState({ step: 1 }, ''); setAt(1); } setTimeout(() => setError('Add your business name first. It goes into the film.'), 30); return; } history.pushState({ step: n }, ''); setAt(n); };
  const place = (id: string) => set({ formats: p.shapes === 1 ? [id] : make.formats.includes(id) ? (make.formats.length > 1 ? make.formats.filter((x) => x !== id) : make.formats) : [...make.formats, id].slice(-p.shapes) });
  const send = async (how: 'pay' | 'free') => {
    setError(''); const order = OrderAsk.safeParse({ make: { ...make, facts: make.facts.filter(Boolean) }, package: p.id, openings: p.openings, budget: Math.max(50, p.price), contact: d.contact, notes: d.notes, member: '', useCredits: false, honest }); if (!order.success) { setError([...new Set(order.error.issues.map((i) => i.message))].join('. ')); return; }
    setBusy(how); try {
      if (how === 'free') { const o = await site.create(order.data, d.uploads); dropDraft(); location.hash = `sent-${o.code}`; return; }
      const o = await checkout(order.data, d.order ?? ''); keepDraft({ ...d, order: o.code }); if (o.url) location.assign(o.url); else location.hash = `pay-${o.code}`;
    } catch (e) { setError((e as Error).message); setBusy(''); }
  };
  const next = <div className="buy-go">{at > 0 && <button type="button" className="btn" onClick={() => step(at - 1)}>Back</button>}<p><b>{p.name}</b> <span>{money(p.price)}</span></p>{at < 3 && <button type="button" className="btn main" onClick={() => step(at + 1)}>Next: {STEPS[at + 1]!.toLowerCase()}</button>}</div>;
  return <main id="main" tabIndex={-1} className={`buy at${at}`}>
    <ol className="buy-steps" aria-label="Steps">{STEPS.map((x, i) => <li key={x}><button type="button" aria-current={i === at ? 'step' : undefined} className={i < at ? 'past' : ''} onClick={() => step(i)}><i>{i + 1}</i>{x}</button></li>)}</ol>
    {at === 0 ? <section className="buy-films"><h1 ref={head} tabIndex={-1}>Which film do you want?</h1><p className="lead">The price is for the whole film. Nothing is added later.</p>
      <ul>{films.map((x) => <li key={x.id} className={x.id === p.id ? 'on' : ''}><h2>{x.name}</h2><strong>{money(x.price)}</strong><p>{x.about}</p><ul>{includes(x).map((t) => <li key={t}>{t}</li>)}<li>Ready about {x.days} days after you approve the storyboard</li></ul><button type="button" className={`btn ${x.id === p.id ? 'main' : ''}`} onClick={() => { change({ pack: x.id }); step(1); }}>Choose {x.name}</button></li>)}</ul>
      <div className="buy-else"><p><b>Only need one basic ad?</b> <a href="#website">Get one from your website for $49</a></p>{quoted && <p><b>Your own product in 3D?</b> <a href="#contact">Ask for a quote, {cost(quoted).toLowerCase()}</a></p>}</div></section>
    : <><h1 ref={head} tabIndex={-1}>{['', 'Tell us about your business', 'Check the words and the look', 'Your order'][at]}</h1><div className="buy-work"><div className="buy-form">
      {at === 1 && <><Text label="Business name" value={make.name} max={60} autoComplete="organization" onChange={(v) => { setError(''); set({ name: v }); }} />{error && <p className="bad" role="alert">{error}</p>}
        <label className="field">Kind of business<select value={make.story} onChange={(e) => set({ story: e.target.value as Make['story'], opening: 0, edits: {} })}>{STORIES.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.for.toLowerCase()})</option>)}</select></label>
        <Text label="What do you sell?" hint="Separate with commas." value={make.what} max={300} placeholder={s.what} onChange={(v) => set({ what: v })} />
        <div className="buy-two"><Text label="Website" type="url" autoComplete="url" value={make.website} max={200} placeholder="https://" onChange={(v) => set({ website: v })} /><Text label="One thing you can prove" value={make.facts[0] ?? ''} max={90} placeholder="Family owned since 1998" onChange={(v) => set({ facts: v ? [v] : [] })} /></div>
        <Files uploads={d.uploads} make={make} onPick={async (k, f) => { try { const data = await shrink(f, k === 'logo' ? 800 : 1600); setBad(''); setD((o) => ({ ...o, uploads: { ...o.uploads, [k]: data }, make: { ...o.make, [k]: k } })); } catch (e) { setBad((e as Error).message); } }} onDrop={(k) => setD((o) => { const { [k]: _, ...rest } = o.uploads; return { ...o, uploads: rest, make: { ...o.make, [k]: '' } }; })} />{bad && <p className="bad" role="alert">{bad}</p>}</>}
      {at === 2 && <>
        <fieldset className="lines"><legend>First line</legend>{openings.map((o, i) => <label key={i}><input type="radio" name="open" checked={make.opening === i} onChange={() => set({ opening: i })} /><span>{o}</span></label>)}</fieldset>{p.openings > 1 && <p className="dim">{p.name} comes with {p.openings} first lines to test. We make this one and the next.</p>}
        <div className="buy-two"><Text label="Your promise" value={make.claim} max={60} placeholder={s.claim.replaceAll('*', '').replace('{first}', 'Your service')} onChange={(v) => set({ claim: v })} /><Text label="What should people do?" value={make.action} max={40} placeholder={s.action} onChange={(v) => set({ action: v })} /></div>
        <details><summary>Change every line</summary><p>Put *stars* around words to highlight them.</p><ol className="script">{film.scenes.map((x) => { const e = make.edits[x.id], base = e ?? { headline: x.headline, sub: x.sub }, put = (c: Partial<typeof base>) => set({ edits: { ...make.edits, [x.id]: { headline: base.headline, sub: base.sub, ...c } } }); return <li key={x.id}><div className="lab"><b>{x.role}</b>{e && <button type="button" className="text" onClick={() => { const { [x.id]: _, ...rest } = make.edits; set({ edits: rest }); }}>Undo my change</button>}</div><input aria-label={`${x.role}, main line`} value={base.headline} maxLength={90} onChange={(v) => put({ headline: v.target.value })} /><input aria-label={`${x.role}, small line`} value={base.sub} maxLength={80} placeholder="Small line, optional" onChange={(v) => put({ sub: v.target.value })} /></li>; })}</ol></details>
        <fieldset className="buy-colors"><legend>Colors</legend>{THEMES.map((t) => <label key={t.id} title={t.name}><input type="radio" name="theme" aria-label={t.name} checked={JSON.stringify(t.colors) === JSON.stringify(make.colors)} onChange={() => set({ colors: t.colors })} /><span style={{ background: `linear-gradient(120deg,${t.colors.primary} 0 58%,${t.colors.accent} 58% 82%,${t.colors.paper} 82%)` }} /></label>)}</fieldset>
        <details><summary>Use my own colors</summary><div className="own">{([['primary', 'Main'], ['accent', 'Highlight'], ['ink', 'Text'], ['paper', 'Background']] as const).map(([k, l]) => <label key={k}><input type="color" value={make.colors[k]} onChange={(e) => set({ colors: { ...make.colors, [k]: e.target.value } })} />{l}</label>)}</div></details>
        <fieldset className="buy-fonts"><legend>Lettering</legend>{FONTS.map(([f, l]) => <label key={f}><input type="radio" name="font" checked={make.font === f} onChange={() => set({ font: f })} /><span className={`f-${f}`}>{l}</span></label>)}</fieldset>
        <fieldset className="buy-places"><legend>Where will you post it?</legend><p className="dim">{p.shapes === 1 ? `${p.name} comes in one size.` : `Pick up to ${p.shapes}. They are all in the price.`}</p>{PLACES.map((f) => <label key={f.id}><input type={p.shapes === 1 ? 'radio' : 'checkbox'} name="place" checked={make.formats.includes(f.id)} onChange={() => place(f.id)} /><span>{f.name}</span></label>)}</fieldset></>}
      {at === 3 && <><table className="buy-sum"><tbody><tr><th scope="row">{p.name} film for {make.name}<small>{p.full ? 'About 40 seconds, in 3D' : 'About 20 seconds'}, {make.formats.map((x) => FORMATS.find((f) => f.id === x)?.name).join(', ')}, {p.rounds} {p.rounds === 1 ? 'round' : 'rounds'} of changes</small></th><td>{money(p.price)}</td></tr></tbody><tfoot><tr><th scope="row">Total, paid once</th><td>{money(p.price)}</td></tr></tfoot></table>
        <div className="buy-two"><Text label="Your name" autoComplete="name" value={d.contact.name} max={80} onChange={(name) => change({ contact: { ...d.contact, name } })} /><Text label="Email" type="email" autoComplete="email" value={d.contact.email} max={120} onChange={(email) => change({ contact: { ...d.contact, email } })} /></div>
        <Text label="Anything else we should know?" area={2} value={d.notes} max={1000} onChange={(notes) => change({ notes })} />
        {checks.length > 0 && <div className="heads"><b>Have a look first</b><ul>{checks.map((c) => <li key={c}>{c}</li>)}</ul></div>}
        <label className="tick"><input type="checkbox" checked={honest} onChange={(e) => { setHonest(e.target.checked); setError(''); }} />Every line in this film is true for my business.</label>{error && <p className="bad" role="alert">{error}</p>}
        <div className="buy-pay"><button type="button" className="btn main big" disabled={!!busy} onClick={() => void send('pay')}>{busy === 'pay' ? 'Opening the payment page' : `Pay ${money(p.price)} by card`}</button><button type="button" className="btn big" disabled={!!busy} onClick={() => void send('free')}>{busy === 'free' ? 'Sending' : 'Send me the free storyboard first'}</button></div>
        <p className="dim">Either way, you approve the storyboard before we finish the film. <a href="/terms">Terms</a></p></>}
      {next}</div><Watch make={make} uploads={d.uploads} /></div></>}</main>;
}

function Files({ uploads, make, onPick, onDrop }: { uploads: Uploads; make: Make; onPick: (k: 'logo' | 'picture', f: File) => Promise<void>; onDrop: (k: 'logo' | 'picture') => void }) {
  return <div className="buy-files">{([['logo', 'Logo'], ['picture', 'Picture of your website or product']] as const).map(([k, l]) => { const has = uploads[k]; return <div key={k}>{has ? <img src={has} alt="" /> : <i aria-hidden="true" />}<span>{l}<small>{has || make[k] ? 'Shown in your draft. We ask for the file by email.' : 'Optional'}</small></span>{has && <button type="button" className="text" onClick={() => onDrop(k)}>Remove</button>}<label className="btn"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onPick(k, f); }} />{has ? 'Replace' : 'Add'}<span className="hide"> {l.toLowerCase()}</span></label></div>; })}</div>;
}

/** Back from the payment page with a finished payment. */
export function PaidPage({ session, onLeave }: { session: string; onLeave: () => void }) {
  const info = useInfo(), [r, setR] = useState<{ paid: boolean; item: string; code: string; amount: number } | null>(), [bad, setBad] = useState('');
  const check = () => { setBad(''); setR(undefined); fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ session }) }).then(async (x) => { const d = await x.json(); if (!x.ok) throw new Error(d.error); setR(d); if (d.paid) dropDraft(); }).catch(() => setBad('We could not check your payment just now. If you got a receipt by email, it went through.')); };
  useEffect(check, []); const p = info.packages.find((x) => x.id === r?.item);
  if (bad) return <main id="main" className="alone"><h1>One moment</h1><p role="alert">{bad}</p><div className="acts"><button type="button" className="btn main" onClick={check}>Check again</button><a className="btn" href="#contact" onClick={onLeave}>Write to us</a></div></main>;
  if (!r) return <main id="main" className="alone"><p role="status">Checking your payment</p></main>;
  if (!r.paid) return <main id="main" className="alone"><h1>This payment is not finished</h1><p>Your film is still here, so you can try again.</p><a className="btn main" href="#create" onClick={onLeave}>Back to my order</a></main>;
  return <main id="main" className="alone"><h1>Paid. We are on it.</h1><p>{p ? `${p.name} film, ${money(r.amount / 100)}. ` : ''}Your reference is <b>{r.code}</b>.</p><p>Next, we draw your storyboard and email it to you. We finish the film after you approve it. The email comes from PlugMySite, the company behind GetFilmdesk. If you added a logo or a picture, reply to that email with it.</p><a className="btn main" href="/studio">Open the studio</a></main>;
}
/** The order is in, and the payment is not: they pressed back, or cards could not be taken. */
export function UnpaidPage({ code }: { code: string }) {
  const d = readDraft(), info = useInfo(), p = info.packages.find((x) => x.id === d.pack) ?? info.packages[0]!;
  return <main id="main" className="alone"><h1>Your order is saved. It is not paid yet.</h1><p>Your reference is <b>{code}</b>. You have not been charged.</p><p>Try the payment again, or wait for our email with your free storyboard and a link to pay.</p><div className="acts"><a className="btn main" href="#create" onClick={() => setTimeout(() => { history.replaceState({ step: 3 }, ''); dispatchEvent(new PopStateEvent('popstate')); }, 60)}>{d.make.name ? `Pay ${money(p.price)} by card` : 'Back to my order'}</a><a className="btn" href="#">Go to the front page</a></div></main>;
}
