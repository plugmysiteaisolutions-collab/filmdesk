import { type ReactNode, useEffect, useId, useMemo, useState } from 'react';
import { format, FORMATS } from '../../../src/core/formats.ts';
import type { Brand } from '../../../src/core/schema.ts';
import { creditsFor, DEMOS, forBudget, type Make, makeBrand, makeChecks, makeFilm, OrderAsk, quote, STORIES, story, THEMES } from '../../../src/core/shop.ts';
import { Frame, Pictures, Player } from '../Preview.tsx';
import { demo, type Membership, money, type OrderView, SHOWING, shrink, site, type Uploads, useInfo } from './api.ts';
import { BudgetSlider, Packages } from './Budget.tsx';
import { type Draft, dropDraft, keepDraft, readDraft } from './draft.ts';

const FONTS: Array<[Brand['font'], string]> = [['outfit', 'Outfit'], ['montserrat', 'Montserrat'], ['anton', 'Anton'], ['inter', 'Inter']];
const NONE: never[] = [];
/** The draft has to draw while someone is still typing, so half-finished fields get a stand-in. */
export function drawable(m: Make): Make { let website = ''; try { const u = new URL(m.website); if (/^https?:$/.test(u.protocol)) website = m.website; } catch { /* Not finished yet. */ } return { ...m, name: m.name.trim() || 'Your business', website }; }

function Text({ label, hint, value, onChange, max, area, ...rest }: { label: string; hint?: string; value: string; onChange: (v: string) => void; max: number; area?: number; type?: string; placeholder?: string; autoComplete?: string }) {
  const id = useId(), p = { id, value, maxLength: max, 'aria-describedby': hint ? `${id}h` : undefined, onChange: (e: { target: { value: string } }) => onChange(e.target.value), ...rest };
  return <div className="field"><label htmlFor={id}>{label}</label>{area ? <textarea rows={area} {...p} /> : <input {...p} />}{hint && <small id={`${id}h`}>{hint}</small>}</div>;
}
const Part = ({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) => <section className="part"><h2>{title}</h2>{lead && <p>{lead}</p>}{children}</section>;

/** Every choice about the film itself. The order page uses it again for changes. */
function Choices({ make, set, uploads, setUploads }: { make: Make; set: (m: Partial<Make>) => void; uploads: Uploads; setUploads: (u: Uploads) => void }) {
  const s = story(make.story), seen = drawable(make), film = useMemo(() => makeFilm(seen), [seen]), openings = useMemo(() => [0, 1, 2].map((n) => makeFilm({ ...seen, edits: {} }, n).scenes[0]!.headline.replaceAll('*', '')), [seen]), [bad, setBad] = useState(''), name = useId();
  const pick = async (k: 'logo' | 'picture', f?: File) => { if (!f) return; try { const data = await shrink(f, k === 'logo' ? 800 : 1600); setBad(''); setUploads({ ...uploads, [k]: data }); set({ [k]: k }); } catch (e) { setBad((e as Error).message); } };
  const own = !THEMES.some((t) => JSON.stringify(t.colors) === JSON.stringify(make.colors));
  return <>
    <Part title="Your business"><Text label="Business name" value={make.name} max={60} autoComplete="organization" onChange={(v) => set({ name: v })} />
      <fieldset className="kinds"><legend>Which story fits?</legend>{STORIES.map((x) => { const d = DEMOS.find((y) => y.make.story === x.id)!; return <label key={x.id}><input type="radio" name={`${name}k`} checked={x.id === make.story} onChange={() => set({ story: x.id, opening: 0, edits: {} })} /><span><img src={demo(d.id, '1.jpg')} alt="" width={54} height={96} loading="lazy" /><span><b>{x.name}</b><small>{x.for}</small></span></span></label>; })}</fieldset>
      <Text label="What do you sell?" hint="Separate with commas. Four or more fills a whole wall in the film." value={make.what} max={300} placeholder={s.what} onChange={(v) => set({ what: v })} />
      <Text label="Website" type="url" autoComplete="url" value={make.website} max={200} placeholder="https://" onChange={(v) => set({ website: v })} />
      <Text label="One thing you can prove" hint="For example: Family owned since 1998. Leave it empty if you are not sure." value={make.facts[0] ?? ''} max={90} onChange={(v) => set({ facts: v ? [v] : [] })} />
      <div className="files">{([['logo', 'Your logo'], ['picture', 'Your website or product screen']] as const).map(([k, l]) => <div key={k}><span>{l}</span>{(uploads[k] || make[k]) && <button type="button" className="text" onClick={() => { const { [k]: _, ...rest } = uploads; setUploads(rest); set({ [k]: '' }); }}>Remove</button>}<label className="btn"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { void pick(k, e.target.files?.[0]); e.target.value = ''; }} />{uploads[k] || make[k] ? 'Replace' : 'Add'}<span className="hide"> {l.toLowerCase()}</span></label></div>)}</div>{bad && <p className="bad" role="alert">{bad}</p>}</Part>
    <Part title="The words" lead="These lines are a first draft. Change anything that is not true for you.">
      <fieldset className="lines"><legend>How should it open?</legend>{openings.map((o, i) => <label key={i}><input type="radio" name={`${name}o`} checked={make.opening === i} onChange={() => set({ opening: i })} /><span>{o}</span></label>)}</fieldset>
      <Text label="Your promise" value={make.claim} max={60} placeholder={s.claim.replaceAll('*', '').replace('{first}', 'Your service')} onChange={(v) => set({ claim: v })} />
      <div className="twoup"><Text label="What should people do?" value={make.action} max={40} placeholder={s.action} onChange={(v) => set({ action: v })} /><Text label="Last line" value={make.closing} max={50} placeholder="Optional" onChange={(v) => set({ closing: v })} /></div>
      <details><summary>Edit every line</summary><p>Put *stars* around words to highlight them.</p><ol className="script">{film.scenes.map((x) => { const e = make.edits[x.id], base = e ?? { headline: x.headline, sub: x.sub }, put = (c: Partial<typeof base>) => set({ edits: { ...make.edits, [x.id]: { headline: base.headline, sub: base.sub, ...c } } }); return <li key={x.id}><div className="lab"><b>{x.role}</b>{e && <button type="button" className="text" onClick={() => { const { [x.id]: _, ...rest } = make.edits; set({ edits: rest }); }}>Undo my change</button>}</div><input aria-label={`${x.role}, main line`} value={base.headline} maxLength={90} onChange={(v) => put({ headline: v.target.value })} /><input aria-label={`${x.role}, small line`} value={base.sub} maxLength={80} placeholder="Small line, optional" onChange={(v) => put({ sub: v.target.value })} /></li>; })}</ol></details></Part>
    <Part title="The look"><fieldset className="themes"><legend>Colors</legend>{THEMES.map((t) => <label key={t.id}><input type="radio" name={`${name}t`} checked={JSON.stringify(t.colors) === JSON.stringify(make.colors)} onChange={() => set({ colors: t.colors })} /><span><i style={{ background: `linear-gradient(120deg,${t.colors.primary} 0 58%,${t.colors.accent} 58% 82%,${t.colors.paper} 82%)` }} />{t.name}</span></label>)}</fieldset>
      <details open={own || undefined}><summary>Use my own colors</summary><div className="own">{([['primary', 'Main'], ['accent', 'Highlight'], ['ink', 'Text'], ['paper', 'Background']] as const).map(([k, l]) => <label key={k}><input type="color" value={make.colors[k]} onChange={(e) => set({ colors: { ...make.colors, [k]: e.target.value } })} />{l}</label>)}</div></details>
      <fieldset className="fonts"><legend>Headline style</legend>{FONTS.map(([f, l]) => <label key={f}><input type="radio" name={`${name}f`} checked={make.font === f} onChange={() => set({ font: f })} /><span className={`f-${f}`}>{l}</span></label>)}</fieldset></Part>
  </>;
}

function Watch({ make, uploads, onUse }: { make: Make; uploads: Uploads; onUse?: (m: Make) => void }) {
  const seen = drawable(make), film = useMemo(() => makeFilm(seen), [seen]), brand = useMemo(() => makeBrand(seen), [seen]), [at, setAt] = useState(0), [shape, setShape] = useState(''), [solid, setSolid] = useState(false), [saved, setSaved] = useState<Make[]>([]), scene = Math.min(at, film.scenes.length - 1);
  const f = format(make.formats.includes(shape) ? shape : make.formats[0]!), d = DEMOS.find((x) => x.make.story === make.story)!, role = film.scenes[scene]!.role, like = useMemo(() => { const list = makeFilm(d.make).scenes, same = list.findIndex((x) => x.visual === film.scenes[scene]!.visual && x.role === role), near = same >= 0 ? same : list.findIndex((x) => x.role === role); return Math.max(0, near) + 1; }, [d, film, scene, role]);
  const src = useMemo(() => (id: string) => uploads[id as keyof Uploads] ?? '', [uploads]);
  return <Pictures value={src}><aside className="watch" aria-label="Your draft"><div className="tabs"><button type="button" aria-pressed={!solid} onClick={() => setSolid(false)}>Your draft</button><button type="button" aria-pressed={solid} onClick={() => setSolid(true)}>3D example</button></div>
    {solid ? <figure className="solid"><img src={demo(d.id, `${like}.jpg`)} alt={`A finished 3D scene from ${d.make.name}`} width={540} height={960} /><figcaption>How this scene looks when it is finished, from {d.make.name}, a made-up business.</figcaption></figure> : <Player key={film.scenes.length} film={film} brand={brand} format={f} assets={NONE} scene={scene} onScene={setAt} />}
    {!solid && make.formats.length > 1 && <div className="tabs small">{make.formats.map((x) => <button key={x} type="button" aria-pressed={f.id === x} onClick={() => setShape(x)}>{format(x).name}</button>)}</div>}
    <ol className="dots">{film.scenes.map((s, i) => <li key={s.id}><button type="button" aria-current={i === scene || undefined} aria-label={`Scene ${i + 1}, ${s.role}`} onClick={() => setAt(i)}><span>{s.role}</span></button></li>)}</ol>
    {onUse && <div className="saved"><button type="button" className="btn" disabled={saved.length > 2} onClick={() => setSaved([...saved, make])}>Save this version</button>{saved.map((v, i) => <div key={i}><button type="button" className="ver" aria-label={`Go back to version ${i + 1}`} onClick={() => onUse(v)}><Frame scene={makeFilm(drawable(v)).scenes[0]!} brand={makeBrand(drawable(v))} format={format(v.formats[0]!)} assets={NONE} /></button><button type="button" className="text" aria-label={`Remove version ${i + 1}`} onClick={() => setSaved(saved.filter((_, k) => k !== i))}>Remove</button></div>)}</div>}</aside></Pictures>;
}

export function CreatePage({ from }: { from: string }) {
  const info = useInfo(), example = DEMOS.find((d) => d.id === from);
  const [d, setD] = useState<Draft>(() => { const old = readDraft(); return example ? { ...old, make: { ...old.make, story: example.make.story, opening: 0, edits: {}, colors: example.make.colors, font: example.make.font } } : old; }), [honest, setHonest] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false), [member, setMember] = useState<Membership>();
  useEffect(() => { if (d.member) site.member(d.member).then(setMember, () => change({ member: '' })); }, []);
  useEffect(() => { const t = setTimeout(() => keepDraft(d), 400); return () => clearTimeout(t); }, [d]);
  const change = (x: Partial<Draft>) => setD((o) => ({ ...o, ...x })), set = (m: Partial<Make>) => setD((o) => ({ ...o, make: { ...o.make, ...m } }));
  const best = forBudget(info, d.budget).pick, p = info.packages.find((x) => x.id === d.pack) ?? best, make: Make = useMemo(() => ({ ...d.make, length: p.full ? 'full' : 'short' }), [d.make, p.full]), openings = Math.max(d.openings, 1), q = quote(info, p, make.formats.length, openings), checks = useMemo(() => makeChecks(drawable(make)), [make]), need = member ? creditsFor(p, make.formats.length, openings) : 0, covered = !!member && need > 0 && need <= member.left;
  const choose = (id: string) => { const n = info.packages.find((x) => x.id === id)!; change({ pack: id, openings: Math.max(1, n.openings) }); };
  const send = async () => {
    setError(''); const order = OrderAsk.safeParse({ make: { ...make, facts: make.facts.filter(Boolean) }, package: p.id, openings, budget: d.budget, contact: d.contact, notes: d.notes, member: member?.code ?? '', useCredits: covered, honest }); if (!order.success) { setError(order.error.issues.map((i) => i.message).join('. ')); return; }
    setBusy(true); try { const o = await site.create(order.data, d.uploads); if (!SHOWING) dropDraft(); location.hash = `order-${o.code}`; } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return <main id="main" tabIndex={-1} className="create"><div className="form"><h1>Make your film</h1><Choices make={make} set={set} uploads={d.uploads} setUploads={(uploads) => change({ uploads })} />
    <Part title="Shapes and budget"><fieldset className="shapes"><legend>Where will you post it?</legend>{FORMATS.filter((f) => !['short', 'story', 'vertical-ad'].includes(f.id)).map((f) => <label key={f.id}><input type="checkbox" checked={make.formats.includes(f.id)} disabled={make.formats.length === 1 && make.formats[0] === f.id} onChange={(e) => set({ formats: e.target.checked ? [...make.formats, f.id].slice(0, 6) : make.formats.filter((x) => x !== f.id) })} /><span><i style={{ aspectRatio: `${f.w}/${f.h}`, height: f.h >= f.w ? 26 : 15 }} />{f.name}</span></label>)}</fieldset>
      <fieldset className="lines row"><legend>Openings to test</legend>{[1, 2, 3].map((n) => <label key={n}><input type="radio" name="openings" checked={openings === n} onChange={() => change({ openings: n })} /><span>{n === 1 ? 'One' : n === 2 ? 'Two' : 'Three'}</span></label>)}</fieldset>
      {member ? <p className="heads">You have <b>{member.left} credits</b> left this month.</p> : <BudgetSlider value={d.budget} onChange={(budget) => { const b = forBudget(info, budget).pick; change({ budget, pack: b.id, openings: b.openings }); }} />}<Packages credits={!!member} value={p.id} best={best.id} onPick={choose} />
      <div className="sum">{covered ? <table><tfoot><tr><th scope="row">This film</th><td>{need} {need === 1 ? 'credit' : 'credits'}</td></tr></tfoot></table> : <><table><tbody>{q.lines.map((l) => <tr key={l.text}><th scope="row">{l.text}</th><td>{money(l.amount)}</td></tr>)}</tbody><tfoot><tr><th scope="row">{q.from ? 'Starting price' : 'Total'}</th><td>{money(q.total)}</td></tr></tfoot></table>{member && <p>{need ? `This film takes ${need} credits, more than you have left, so it is priced on its own.` : 'This film is priced on its own.'}</p>}{!member && q.total > d.budget && <p>This is {money(q.total - d.budget)} above your budget.</p>}{q.from && <p>We confirm the price with you before anything starts.</p>}</>}</div></Part>
    <Part title="Send it" lead="You get a private page with your storyboard. Nothing is charged before you approve it."><div className="twoup"><Text label="Your name" autoComplete="name" value={d.contact.name} max={80} onChange={(name) => change({ contact: { ...d.contact, name } })} /><Text label="Email" type="email" autoComplete="email" value={d.contact.email} max={120} onChange={(email) => change({ contact: { ...d.contact, email } })} /></div>
      <Text label="Anything else we should know?" area={3} value={d.notes} max={1000} onChange={(notes) => change({ notes })} />
      {checks.length > 0 && <div className="heads"><b>Have a look first</b><ul>{checks.map((c) => <li key={c}>{c}</li>)}</ul></div>}
      <label className="tick"><input type="checkbox" checked={honest} onChange={(e) => setHonest(e.target.checked)} />Every line in this film is true for my business.</label>{error && <p className="bad" role="alert">{error}</p>}<button type="button" className="btn main big" aria-busy={busy} disabled={busy} onClick={() => void send()}>{busy ? 'Sending' : 'Send and get my storyboard'}</button></Part></div>
    <Watch make={make} uploads={d.uploads} onUse={(m) => change({ make: m })} /></main>;
}

/** The same choices again, for an order that is not approved yet. */
export function ChangePage({ code }: { code: string }) {
  const [o, setO] = useState<OrderView>(), [make, setMake] = useState<Make>(), [uploads, setUploads] = useState<Uploads>({}), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { site.order(code).then((x) => { setO(x); setMake(x.make); }, (e: Error) => setError(e.message)); }, [code]);
  if (!o || !make) return <main id="main" className="alone">{error ? <p className="bad" role="alert">{error}</p> : <p role="status">Loading</p>}</main>;
  // Pictures sent with the order are shown from the server until they are replaced.
  const shown: Uploads = { ...(o.make.logo && make.logo ? { logo: `/shop/orders/${code}/files/own/logo` } : {}), ...(o.make.picture && make.picture ? { picture: `/shop/orders/${code}/files/own/picture` } : {}), ...uploads }, view: Make = { ...make, logo: make.logo ? 'logo' : '', picture: make.picture ? 'picture' : '' };
  const send = async () => { setBusy(true); setError(''); try { await site.change(code, { make: view, uploads }); location.hash = `order-${code}`; } catch (e) { setError((e as Error).message); setBusy(false); } };
  return <main id="main" tabIndex={-1} className="create"><div className="form"><h1>Change your film</h1><Choices make={view} set={(m) => setMake((x) => ({ ...x!, ...m }))} uploads={shown} setUploads={(u) => setUploads(Object.fromEntries(Object.entries(u).filter(([, v]) => v?.startsWith('data:'))))} />
    <Part title="Send your changes" lead={`We draw a new storyboard. You have ${o.roundsLeft} ${o.roundsLeft === 1 ? 'round' : 'rounds'} of changes left.`}>{error && <p className="bad" role="alert">{error}</p>}<div className="acts"><button type="button" className="btn main big" disabled={busy || !o.roundsLeft} onClick={() => void send()}>{busy ? 'Sending' : 'Send changes'}</button><a className="btn big" href={`#order-${code}`}>Cancel</a></div></Part></div><Watch make={view} uploads={shown} /></main>;
}
