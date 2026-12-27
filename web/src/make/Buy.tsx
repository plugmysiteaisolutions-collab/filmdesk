import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { FORMATS } from '../../../src/core/formats.ts';
import { called, DEMOS, includes, type Make, makeChecks, makeFilm, OrderAsk, STORIES, story, studioTime, THEMES } from '../../../src/core/shop.ts';
import { checkout, money, shrink, site, type Uploads, useInfo } from './api.ts';
import { cost } from './Budget.tsx';
import { drawable, FONTS, Text, Watch } from './Create.tsx';
import { type Draft, dropDraft, keepDraft, readDraft } from './draft.ts';
import { AD_GROUPS, adFile, adsIn, EVERY } from './Landing.tsx';
import { Quiet } from '../Filmed.tsx';
import './buy.css';

const FILM = ['Film', 'Business', 'Words and look', 'Order'], ADS = ['Film', 'Business', 'Your videos', 'Order'];
const PLACES = FORMATS.filter((f) => !['short', 'story', 'vertical-ad'].includes(f.id));

/** Ordering a film: choose it, say who you are, check the words, pay. The price is the price of the film you chose, all the way through. */
export function BuyPage({ from }: { from: string }) {
  const info = useInfo(), example = DEMOS.find((d) => d.id === from), films = info.packages.filter((p) => !p.from), quoted = info.packages.find((p) => p.from), chosen = films.find((p) => p.id === from);
  const [d, setD] = useState<Draft>(() => { const old = readDraft(); return example ? { ...old, make: { ...old.make, story: example.make.story, opening: 0, edits: {}, colors: example.make.colors, font: example.make.font } } : chosen ? { ...old, pack: chosen.id, order: chosen.id === old.pack ? old.order : '' } : old; });
  const [at, setAt] = useState(() => Number(history.state?.step) || (chosen ? 1 : 0)), [honest, setHonest] = useState(false), [error, setError] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState<'' | 'pay' | 'free'>(''), head = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { const t = setTimeout(() => keepDraft(d), 400); return () => clearTimeout(t); }, [d]);
  // The browser's own Back button goes back one step, and not off the page.
  useEffect(() => { const back = () => setAt(Number(history.state?.step) || (chosen ? 1 : 0)); addEventListener('popstate', back); return () => removeEventListener('popstate', back); }, []);
  useEffect(() => { if (!moved.current) { moved.current = true; return; } scrollTo(0, 0); head.current?.focus({ preventScroll: true }); setError(''); }, [at]);
  const p = films.find((x) => x.id === d.pack) ?? films.find((x) => x.ads > 1) ?? films[0]!, STEPS = p.ads ? ADS : FILM, picks = (d.ads ?? []).filter((id) => EVERY.some((a) => a.id === id)).slice(0, p.ads), change = (x: Partial<Draft>) => setD((o) => ({ ...o, ...x, order: '' })), set = (m: Partial<Make>) => setD((o) => ({ ...o, order: '', make: { ...o.make, ...m } }));
  // What a film includes is what gets ordered, so nothing can add to its price.
  const make: Make = useMemo(() => ({ ...d.make, length: p.full ? 'full' : 'short', formats: d.make.formats.slice(0, p.shapes) }), [d.make, p]), s = story(make.story), seen = drawable(make), film = useMemo(() => makeFilm(seen), [seen]), checks = useMemo(() => makeChecks(seen), [seen]);
  const openings = useMemo(() => [0, 1, 2].map((n) => makeFilm({ ...seen, edits: {} }, n).scenes[0]!.headline.replaceAll('*', '')), [seen]);
  const step = (n: number) => { if (n > 1 && !make.name.trim()) { if (at !== 1) { history.pushState({ step: 1 }, ''); setAt(1); } setTimeout(() => setError('Add your business name first. It goes into the film.'), 30); return; } if (n > 2 && picks.length < p.ads) { if (at !== 2) { history.pushState({ step: 2 }, ''); setAt(2); } setTimeout(() => setError(p.ads === 1 ? 'Pick your video first.' : `Pick ${p.ads} videos first. You have ${picks.length}.`), 30); return; } history.pushState({ step: n }, ''); setAt(n); };
  const place = (id: string) => set({ formats: p.shapes === 1 ? [id] : make.formats.includes(id) ? (make.formats.length > 1 ? make.formats.filter((x) => x !== id) : make.formats) : [...make.formats, id].slice(-p.shapes) });
  const send = async (how: 'pay' | 'free') => {
    setError(''); const order = OrderAsk.safeParse({ make: { ...make, facts: make.facts.filter(Boolean) }, package: p.id, openings: p.openings, ads: picks, budget: Math.max(50, p.price), contact: d.contact, notes: d.notes, member: '', useCredits: false, honest }); if (!order.success) { setError([...new Set(order.error.issues.map((i) => i.message))].join('. ')); return; }
    setBusy(how); try {
      if (how === 'free') { const o = await site.create(order.data, d.uploads); dropDraft(); location.hash = `sent-${o.code}`; return; }
      const o = await checkout(order.data, d.order ?? ''); keepDraft({ ...d, order: o.code }); if (o.url) location.assign(o.url); else location.hash = `pay-${o.code}`;
    } catch (e) { setError((e as Error).message); setBusy(''); }
  };
  const colors = <><fieldset className="buy-colors"><legend>Colors</legend>{THEMES.map((t) => <label key={t.id} title={t.name}><input type="radio" name="theme" aria-label={t.name} checked={JSON.stringify(t.colors) === JSON.stringify(make.colors)} onChange={() => set({ colors: t.colors })} /><span style={{ background: `linear-gradient(120deg,${t.colors.primary} 0 58%,${t.colors.accent} 58% 82%,${t.colors.paper} 82%)` }} /></label>)}</fieldset>
        <details><summary>Use my own colors</summary><div className="own">{([['primary', 'Main'], ['accent', 'Highlight'], ['ink', 'Text'], ['paper', 'Background']] as const).map(([k, l]) => <label key={k}><input type="color" value={make.colors[k]} onChange={(e) => set({ colors: { ...make.colors, [k]: e.target.value } })} />{l}</label>)}</div></details></>;
  const places = <fieldset className="buy-places"><legend>Where will you post it?</legend><p className="dim">{p.shapes === 1 ? p.ads > 1 ? 'Both videos come in this size.' : `${p.name} comes in one size.` : `Pick up to ${p.shapes}. They are all in the price.`}</p>{PLACES.map((f) => <label key={f.id}><input type={p.shapes === 1 ? 'radio' : 'checkbox'} name="place" checked={make.formats.includes(f.id)} onChange={() => place(f.id)} /><span>{f.name}</span></label>)}</fieldset>;
  const next = <div className="buy-go">{at > 0 && <button type="button" className="btn" onClick={() => step(at - 1)}>Back</button>}<p><b>{p.name}</b> <span>{money(p.price)}</span></p>{at < 3 && <button type="button" className="btn main" onClick={() => step(at + 1)}>Next: {STEPS[at + 1]!.toLowerCase()}</button>}</div>;
  return <main id="main" tabIndex={-1} className={`buy at${at}`}>
    <ol className="buy-steps" aria-label="Steps">{STEPS.map((x, i) => <li key={x}><button type="button" aria-current={i === at ? 'step' : undefined} className={i < at ? 'past' : ''} onClick={() => step(i)}><i>{i + 1}</i>{x}</button></li>)}</ol>
    {at === 0 ? <section className="buy-films"><h1 ref={head} tabIndex={-1}>What do you want us to make?</h1><p className="lead">One price for everything on the card. Nothing is added later.</p>
      <ul>{films.map((x) => <li key={x.id} className={x.id === p.id ? 'on' : ''}><h2>{x.name}</h2><strong>{money(x.price)}</strong><p>{x.about}</p><ul>{includes(x).map((t) => <li key={t}>{t}</li>)}<li>Ready about {x.days} days after you approve the storyboard</li></ul><button type="button" className={`btn ${x.id === p.id ? 'main' : ''}`} onClick={() => { change({ pack: x.id }); step(1); }}>Choose {x.name}</button></li>)}</ul>
      <div className="buy-else">{quoted && <p><b>Your own product in 3D?</b> <a href="#contact">Ask for a quote, {cost(quoted).toLowerCase()}</a></p>}</div></section>
    : <><h1 ref={head} tabIndex={-1}>{['', 'Tell us about your business', p.ads ? (p.ads === 1 ? 'Pick your video' : `Pick your ${p.ads} videos`) : 'Check the words and the look', 'Your order'][at]}</h1><div className="buy-work"><div className="buy-form">
      {at === 1 && <><Text label="Business name" value={make.name} max={60} autoComplete="organization" onChange={(v) => { setError(''); set({ name: v }); }} />{error && <p className="bad" role="alert">{error}</p>}
        <label className="field">Kind of business<select value={make.story} onChange={(e) => set({ story: e.target.value as Make['story'], opening: 0, edits: {} })}>{STORIES.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.for.toLowerCase()})</option>)}</select></label>
        <Text label="What do you sell?" hint="Separate with commas." value={make.what} max={300} placeholder={s.what} onChange={(v) => set({ what: v })} />
        <div className="buy-two"><Text label="Website" type="url" autoComplete="url" value={make.website} max={200} placeholder="https://" onChange={(v) => set({ website: v })} /><Text label="One thing you can prove" value={make.facts[0] ?? ''} max={90} placeholder="Family owned since 1998" onChange={(v) => set({ facts: v ? [v] : [] })} /></div>
        <Files uploads={d.uploads} make={make} onPick={async (k, f) => { try { const data = await shrink(f, k === 'logo' ? 800 : 1600); setBad(''); setD((o) => ({ ...o, uploads: { ...o.uploads, [k]: data }, make: { ...o.make, [k]: k } })); } catch (e) { setBad((e as Error).message); } }} onDrop={(k) => setD((o) => { const { [k]: _, ...rest } = o.uploads; return { ...o, uploads: rest, make: { ...o.make, [k]: '' } }; })} />{bad && <p className="bad" role="alert">{bad}</p>}</>}
      {at === 2 && p.ads > 0 && <PickAds most={p.ads} picks={picks} error={error} onPick={(ads) => { setError(''); change({ ads }); }}>
        <div className="buy-two"><Text label="What is the main thing to say?" hint="Optional. We suggest a line if you leave it empty." value={make.claim} max={60} placeholder="Same-day repairs, priced first" onChange={(v) => set({ claim: v })} /><Text label="What should people do?" value={make.action} max={40} placeholder={s.action} onChange={(v) => set({ action: v })} /></div>{colors}{places}</PickAds>}
      {at === 2 && !p.ads && <>
        <fieldset className="lines"><legend>First line</legend>{openings.map((o, i) => <label key={i}><input type="radio" name="open" checked={make.opening === i} onChange={() => set({ opening: i })} /><span>{o}</span></label>)}</fieldset>{p.openings > 1 && <p className="dim">{p.name} comes with {p.openings} first lines to test. We make this one and the next.</p>}
        <div className="buy-two"><Text label="Your promise" value={make.claim} max={60} placeholder={s.claim.replaceAll('*', '').replace('{first}', 'Your service')} onChange={(v) => set({ claim: v })} /><Text label="What should people do?" value={make.action} max={40} placeholder={s.action} onChange={(v) => set({ action: v })} /></div>
        <details><summary>Change every line</summary><p>Put *stars* around words to highlight them.</p><ol className="script">{film.scenes.map((x) => { const e = make.edits[x.id], base = e ?? { headline: x.headline, sub: x.sub }, put = (c: Partial<typeof base>) => set({ edits: { ...make.edits, [x.id]: { headline: base.headline, sub: base.sub, ...c } } }); return <li key={x.id}><div className="lab"><b>{x.role}</b>{e && <button type="button" className="text" onClick={() => { const { [x.id]: _, ...rest } = make.edits; set({ edits: rest }); }}>Undo my change</button>}</div><input aria-label={`${x.role}, main line`} value={base.headline} maxLength={90} onChange={(v) => put({ headline: v.target.value })} /><input aria-label={`${x.role}, small line`} value={base.sub} maxLength={80} placeholder="Small line, optional" onChange={(v) => put({ sub: v.target.value })} /></li>; })}</ol></details>
        {colors}
        <fieldset className="buy-fonts"><legend>Lettering</legend>{FONTS.map(([f, l]) => <label key={f}><input type="radio" name="font" checked={make.font === f} onChange={() => set({ font: f })} /><span className={`f-${f}`}>{l}</span></label>)}</fieldset>
        {places}</>}
      {at === 3 && <><table className="buy-sum"><tbody><tr><th scope="row">{called(p)} for {make.name}<small>{p.ads ? picks.map(named).join(' and ') : p.full ? 'About 40 seconds, in 3D' : 'About 20 seconds'}, {make.formats.map((x) => FORMATS.find((f) => f.id === x)?.name).join(', ')}, {p.rounds} {p.rounds === 1 ? 'round' : 'rounds'} of changes</small>{p.studio > 0 && <small>{studioTime(p.studio)} in the studio{p.studio > 60 && ', with as many videos as you like from our templates'}, from the day you pay</small>}</th><td>{money(p.price)}</td></tr></tbody><tfoot><tr><th scope="row">Total, paid once</th><td>{money(p.price)}</td></tr></tfoot></table>
        <div className="buy-two"><Text label="Your name" autoComplete="name" value={d.contact.name} max={80} onChange={(name) => change({ contact: { ...d.contact, name } })} /><Text label="Email" type="email" autoComplete="email" value={d.contact.email} max={120} onChange={(email) => change({ contact: { ...d.contact, email } })} /></div>
        <Text label="Anything else we should know?" area={2} value={d.notes} max={1000} onChange={(notes) => change({ notes })} />
        {!p.ads && checks.length > 0 && <div className="heads"><b>Have a look first</b><ul>{checks.map((c) => <li key={c}>{c}</li>)}</ul></div>}
        <label className="tick"><input type="checkbox" checked={honest} onChange={(e) => { setHonest(e.target.checked); setError(''); }} />{p.ads ? 'Everything I wrote here is true for my business.' : 'Every line in this film is true for my business.'}</label>{error && <p className="bad" role="alert">{error}</p>}
        <div className="buy-pay"><button type="button" className="btn main big" disabled={!!busy} onClick={() => void send('pay')}>{busy === 'pay' ? 'Opening the payment page' : `Pay ${money(p.price)} by card`}</button><button type="button" className="btn big" disabled={!!busy} onClick={() => void send('free')}>{busy === 'free' ? 'Sending' : 'Send me the free storyboard first'}</button></div>
        <p className="dim">Either way, you approve the storyboard before we finish {p.ads ? (p.ads === 1 ? 'your video' : 'your videos') : 'the film'}. <a href="/terms">Terms</a></p></>}
      {next}</div>{p.ads ? <Picked picks={picks} most={p.ads} /> : <Watch make={make} uploads={d.uploads} />}</div></>}</main>;
}

const named = (id: string) => EVERY.find((a) => a.id === id)?.name ?? id;
/** Finished ads from the collection. A press picks one, and the newest pick replaces the oldest when the package is full. */
function PickAds({ most, picks, error, onPick, children }: { most: number; picks: string[]; error: string; onPick: (ads: string[]) => void; children: ReactNode }) {
  const [group, setGroup] = useState('');
  return <><p className="lead">Each one gets your name, words, pictures and colors. {picks.length} of {most} picked.</p>{error && <p className="bad" role="alert">{error}</p>}
    <div className="chips" role="group" aria-label="Kind of video">{AD_GROUPS.map((g) => <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)}>{g || 'Our picks'}</button>)}</div>
    <ul className="buy-ads" key={group}>{adsIn(group).map((a) => { const on = picks.includes(a.id); return <li key={a.id}><button type="button" aria-pressed={on} onClick={() => onPick(on ? picks.filter((x) => x !== a.id) : [...picks, a.id].slice(-most))}><Quiet src={`${adFile(a.id)}.mp4`} poster={`${adFile(a.id)}.webp`} /><b>{a.name}</b><span>{on ? 'Picked' : 'Pick this'}</span></button></li>; })}</ul>{children}</>;
}
function Picked({ picks, most }: { picks: string[]; most: number }) {
  return <aside className="picked" aria-label="Your videos">{Array.from({ length: most }, (_, i) => picks[i]).map((id, i) => (id ? <figure key={id}><Quiet src={`${adFile(id)}.mp4`} poster={`${adFile(id)}.webp`} /><figcaption>{named(id)}</figcaption></figure> : <p key={i}>{most === 1 ? 'Your video' : `Video ${i + 1}`}<small>You pick it from our collection</small></p>))}</aside>;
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
  return <main id="main" className="alone"><h1>Paid. We are on it.</h1><p>{p ? `${called(p)}, ${money(r.amount / 100)}. ` : ''}Your reference is <b>{r.code}</b>.</p><p>Next, we draw your storyboard and email it to you. We finish it after you approve it. The email comes from PlugMySite, the company behind GetFilmdesk. If you added a logo or a picture, reply to that email with it.</p>{p && p.studio > 0 && <p>The studio is open for you for {studioTime(p.studio).toLowerCase()}, without our mark. Sign in with the email you paid with.{p.ads > 1 && ` If you want a bigger film in that time, reply to our email. The ${money(p.price)} counts toward it.`}</p>}<a className="btn main" href="/studio">Open the studio</a></main>;
}
/** The order is in, and the payment is not: they pressed back, or cards could not be taken. */
export function UnpaidPage({ code }: { code: string }) {
  const d = readDraft(), info = useInfo(), p = info.packages.find((x) => x.id === d.pack) ?? info.packages[0]!;
  return <main id="main" className="alone"><h1>Your order is saved. It is not paid yet.</h1><p>Your reference is <b>{code}</b>. You have not been charged.</p><p>Try the payment again, or wait for our email with your free storyboard and a link to pay.</p><div className="acts"><a className="btn main" href="#create" onClick={() => setTimeout(() => { history.replaceState({ step: 3 }, ''); dispatchEvent(new PopStateEvent('popstate')); }, 60)}>{d.make.name ? `Pay ${money(p.price)} by card` : 'Back to my order'}</a><a className="btn" href="#">Go to the front page</a></div></main>;
}
