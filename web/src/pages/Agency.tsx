import { useEffect, useMemo, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import { inkOn } from '../../../src/core/landing.ts';
import { pack, unpack } from '../../../src/core/pack.ts';
import { ANGLES, type Pitch, pitchFilm } from '../../../src/core/pitch.ts';
import { answerMail, Answer, Asked, type Review } from '../../../src/core/review.ts';
import { Brand as Business, Film as FilmShape } from '../../../src/core/schema.ts';
import { styled } from '../../../src/core/styles.ts';
import type { Agency } from '../../../src/server/agency.ts';
import { type Asset, type Brand, call, cash, day, type Film, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { CLIPS, clipUrl, RealAd } from '../Filmed.tsx';
import { access } from '../trial.ts';
import { clientHere, openStudio } from '../local/whose.ts';
import { Pictures, Player } from '../Preview.tsx';
import { Button, copy, Dialog, Field, Page, Problem, Waiting } from '../ui.tsx';

type Overview = ReturnType<Agency['overview']>; type Row = Overview['clients'][number]; type One = ReturnType<Agency['client']>;
const REEL = format('reel'), SAME = Object.fromEntries(CLIPS.map((s) => [s.id, s.id])), changed = () => dispatchEvent(new Event('clients'));
const Badge = ({ c }: { c: Pick<Row, 'name' | 'logo' | 'colors'> }) => <i className="badge" style={c.logo ? undefined : { background: c.colors.accent, color: inkOn(c.colors.accent) }}>{c.logo ? <img src={c.logo} alt="" /> : c.name[0]!.toUpperCase()}</i>;

/** In the menu: whose studio is open. It only shows once there are clients. */
export function WhoseStudio() {
  const { data, load } = useData<Overview>('/agency'); useEffect(() => { const h = () => void load(); addEventListener('clients', h); return () => removeEventListener('clients', h); }, [load]);
  if (!data?.clients.length && !clientHere) return null;
  return <label className={`whose${clientHere ? ' other' : ''}`}><span>Working for</span><select value={clientHere} onChange={(e) => openStudio(e.target.value)}><option value="">Myself</option>{data?.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>;
}

export function AgencyPage() {
  const { data, error, load } = useData<Overview>('/agency'), [adding, setAdding] = useState(false), [f, set] = useState({ name: '', website: '', email: '' }), act = useAction();
  if (!data) return <Page title="Your *clients*"><Waiting error={error} /></Page>;
  const add = () => act.run('add', async () => { await call<Row>('/agency/clients', 'POST', { name: f.name, website: f.website, email: f.email }); set({ name: '', website: '', email: '' }); setAdding(false); await load(); changed(); });
  const form = <form className="flow" onSubmit={(e) => { e.preventDefault(); void add(); }}><Field label="Client's business name"><input required maxLength={80} value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} /></Field><div className="grid"><Field label="Their website" hint="Optional"><input maxLength={300} placeholder="theirbusiness.com" value={f.website} onChange={(e) => set({ ...f, website: e.target.value })} /></Field><Field label="Their email" hint="Optional. For sending work to approve."><input type="email" maxLength={120} value={f.email} onChange={(e) => set({ ...f, email: e.target.value })} /></Field></div><Problem>{act.error}</Problem><Button type="submit" kind="main" busy={act.busy === 'add'}>Add this client</Button></form>;
  return <Page title={data.clients.length ? 'Your *clients*' : 'A studio for *every client*'} lead="Each client gets their own logo, colors, films and campaigns, kept apart. Send work for approval, and hand over a report with your name on it." action={data.clients.length ? <Button kind="main" onClick={() => setAdding(true)}>Add a client</Button> : undefined}>
    {data.clients.length ? <ul className="clientcards">{data.clients.map((c) => <li key={c.id}><a href={`#clients/${c.id}`}><Badge c={c} /><b>{c.name}</b></a><p>{c.films} {c.films === 1 ? 'film' : 'films'}, {c.campaigns} {c.campaigns === 1 ? 'campaign' : 'campaigns'}</p>{c.change ? <span className="tag fix">{c.change} to change</span> : c.waiting ? <span className="tag">{c.waiting} waiting for an answer</span> : null}<Button onClick={() => openStudio(c.id)}>{c.id === clientHere ? 'Go to their studio' : 'Open their studio'}</Button></li>)}</ul> : <First name={f.name}>{form}</First>}
    <EveryClient clients={data.clients} typed={f.name} />
    <Yours key={data.agency.email + data.agency.name} data={data} done={load} />
    {adding && <Dialog title="Add a client" onClose={() => setAdding(false)}>{form}</Dialog>}
  </Page>;
}
/** Before the first client: what they get, following the name as it is typed. */
function First({ name, children }: { name: string; children: React.ReactNode }) {
  const brand = useMemo(() => Business.parse({ name: name.trim() || 'Your client' }), [name]);
  return <section className="firstclient"><div>{children}</div><ol><li><b>Their studio</b><span>Everything you make opens with {name.trim() || 'their name'} and their colors.</span></li><li><b>Their approval</b><span>They open one link, watch, and press approve or say what to change. No account.</span></li><li><b>Their report</b><span>What was made, what was approved and what the ads brought, under your name.</span></li></ol><div className="phone"><RealAd brand={brand} ad="for-shop" script="ready" style="captions-bold" /></div></section>;
}
const SHOW = [['for-shop', 'Online shop'], ['for-trades', 'Home repair'], ['for-clinic', 'Clinic'], ['for-software', 'Software']] as const;
/** The same ad with each client's name in it, side by side. */
function EveryClient({ clients, typed }: { clients: Row[]; typed: string }) {
  const [ad, setAd] = useState<string>(SHOW[0][0]), names = clients.length ? clients.slice(0, 4) : [typed.trim() || 'Your client', 'Another client', 'And one more'].map((name, i) => ({ id: String(i), name, colors: Business.parse({ name }).colors }));
  return <section><div className="sechead"><h2>One ad, every client</h2><div className="chips" role="group" aria-label="Which ad">{SHOW.map(([id, n]) => <button key={id} type="button" className={`btn ${ad === id ? 'main' : 'plain'}`} aria-pressed={ad === id} onClick={() => setAd(id)}>{n}</button>)}</div></div>
    <ul className="everyone">{names.map((c) => <li key={c.id}><RealAd brand={Business.parse({ name: c.name, colors: c.colors })} ad={ad} script="ready" style="captions-bold" /><b>{c.name}</b>{clients.length > 0 && <Button onClick={() => openStudio(c.id, 'films/real', { ad })}>Make it for them</Button>}</li>)}</ul></section>;
}
function Yours({ data, done }: { data: Overview; done: () => Promise<void> }) {
  const [a, set] = useState({ name: data.agency.name, email: data.agency.email || access().email }), [ok, setOk] = useState(false), act = useAction();
  return <section className="youragency"><div><h2>Your agency</h2><p className="dim">Clients see this on approvals and reports, and nothing about GetFilmdesk. Your logo comes from your own <a href="#brand" onClick={(e) => { if (clientHere) { e.preventDefault(); openStudio('', 'brand'); } }}>business details</a>.</p></div><form className="inline" onSubmit={(e) => { e.preventDefault(); void act.run('save', async () => { await call('/agency', 'PUT', a); setOk(true); await done(); }); }}><Field label="Agency name"><input required maxLength={80} value={a.name} onChange={(e) => { set({ ...a, name: e.target.value }); setOk(false); }} /></Field><Field label="Email for their answers"><input type="email" required maxLength={120} value={a.email} onChange={(e) => { set({ ...a, email: e.target.value }); setOk(false); }} /></Field><Button type="submit" busy={!!act.busy}>{ok ? 'Saved' : 'Save'}</Button></form><Problem>{act.error}</Problem></section>;
}

/** Turns a saved film into one that travels: our clips by name, and the client's own files left behind. */
const travels = (f: Film, all: Saved<Asset>[]) => FilmShape.parse({ ...f, scenes: f.scenes.map((s) => { const kept = s.assets.flatMap((a) => { const name = all.find((x) => x.id === a)?.name.replace(/^real-/, ''); return (name && CLIPS.find((c) => clipUrl(c.id).endsWith(`/${name}`))?.id) || []; }); return { ...s, assets: kept, photo: undefined, ...(['footage', 'demo'].includes(s.visual) && !kept.length ? { visual: 'words' as const } : {}) }; }) });

export function AgencyClientPage({ id }: { id: string }) {
  const { data: c, error, load } = useData<One>(`/agency/clients/${id}`), all = useData<Overview>('/agency'), act = useAction(), [link, setLink] = useState<{ title: string; url: string; own: boolean }>();
  if (!c || !all.data) return <Page title="Client"><Waiting error={error || all.error} /></Page>;
  const from = all.data.agency, ask = (what: Review['what'], item: string, title: string) => act.run(item, async () => {
    if (!from.name || !from.email) throw new Error('Add your agency name and email on the Clients page first, so they can answer you.');
    const brand = { ...Business.parse(c.brand), logo: '', screens: { ...c.brand.screens, site: '', app: '' } }; let own = false, items: Asked['items'];
    if (what === 'film') { const [{ film }, files] = await Promise.all([call<Reviewed>(`/films/${item}`, 'GET', undefined, id), call<Saved<Asset>[]>('/assets', 'GET', undefined, id)]), light = travels(film, files); own = film.scenes.some((s, i) => s.assets.length > light.scenes[i]!.assets.length); items = [{ name: title.slice(0, 80), film: light }]; }
    else { const p = await call<Pitch>(`/pitches/${item}`, 'GET', undefined, id); items = p.ads.map((a) => ({ name: ANGLES[a.id].name, film: pitchFilm(a, brand, SAME) })); }
    const r = await call<Saved<Review>>(`/agency/clients/${id}/reviews`, 'POST', { title, what, item }); setLink({ title, own, url: `${location.origin}/watch#review/${await pack(Asked.parse({ client: id, id: r.id, title, from, items, brand }))}` }); await load(); changed();
  });
  const last = (item: string) => c.reviews.find((r) => r.item === item), said = (r: Review | undefined) => (!r ? <span className="dim">Not sent yet</span> : r.answer === 'yes' ? <span className="tag win">Approved by {r.by}, {day(r.answered)}</span> : r.answer === 'change' ? <span className="tag fix">Wants a change</span> : <span className="tag">Sent {day(r.sent)}</span>);
  const row = (what: Review['what'], item: string, title: string, note: string, to: string) => { const r = last(item); return <li key={item}><div><button type="button" className="link" onClick={() => openStudio(id, to)}>{title}</button><span className="dim">{note}</span>{r?.answer === 'change' && <q>{r.note}</q>}</div>{said(r)}<div className="acts"><Button busy={act.busy === item} onClick={() => void ask(what, item, title)}>{r ? 'Send again' : 'Send for approval'}</Button>{r && !r.answer && <Button kind="quiet" onClick={() => void act.run(`yes${item}`, async () => { await call(`/agency/clients/${id}/reviews/${(r as Saved<Review>).id}`, 'PUT', { answer: 'yes', by: c.name }); await load(); changed(); })}>They said yes</Button>}</div></li>; };
  return <Page title={c.name} lead={c.website} action={<><Button kind="danger" onClick={() => { if (confirm(`Delete ${c.name} and everything in their studio: ${c.films} films, ${c.campaigns} campaigns, and their pictures? This cannot be undone.`)) void act.run('delete', async () => { await call(`/agency/clients/${id}`, 'DELETE'); if (clientHere === id) return openStudio('', 'clients'); changed(); go('clients'); }); }}>Delete</Button><a className="btn plain" href={`#clients/${id}/report`}>Report</a><Button kind="main" onClick={() => openStudio(id)}>Open their studio</Button></>}>
    <Problem>{act.error}</Problem>
    {!c.filmList.length && !c.pitches.length ? <section className="empty"><h2>Nothing made yet</h2><p>Open their studio and start with a campaign. It comes back here when you do.</p><div className="acts"><Button kind="main" onClick={() => openStudio(id, 'ads')}>Make a campaign for {c.name}</Button><Button onClick={() => openStudio(id, 'brand')}>Add their logo and colors</Button></div></section> : <>
      {c.pitches.length > 0 && <section><h2>Campaigns</h2><ul className="work">{c.pitches.map((p) => row('campaign', p.id, p.name, `${p.ads} ads${p.spend ? `, ${cash(p.spend)} spent, ${p.leads} ${p.goal.toLowerCase()}` : ''}`, `ads/${p.id}`))}</ul></section>}
      {c.filmList.length > 0 && <section><h2>Films</h2><ul className="work">{c.filmList.map((f) => row('film', f.id, f.title, f.made ? 'Video ready' : 'Not made into a video yet', `films/${f.id}`))}</ul></section>}</>}
    {link && <Dialog title={`Send “${link.title}”`} onClose={() => setLink(undefined)}><div className="flow"><p>{c.name} opens this, watches, and presses approve or writes what to change. Their answer comes to {from.email}.</p>{link.own && <p className="note">Their own photos and videos stay in this browser, so those shots show the words only. Send the finished video along with the link.</p>}<Field label="Link"><input readOnly value={link.url} onFocus={(e) => e.target.select()} /></Field><div className="acts"><Button kind="main" onClick={(e) => void copy(link.url, e.currentTarget)}>Copy the link</Button><a className="btn plain" href={link.url} target="_blank" rel="noreferrer">See what they see</a></div></div></Dialog>}
  </Page>;
}

/** One page for the client, with the agency's name on it. */
export function ReportPage({ id }: { id: string }) {
  const { data: c, error } = useData<One>(`/agency/clients/${id}`), all = useData<Overview>('/agency'), [words, setWords] = useState('');
  if (!c || !all.data) return <Page title="Report"><Waiting error={error || all.error} /></Page>;
  const spend = c.pitches.reduce((n, p) => n + p.spend, 0), yes = c.reviews.filter((r) => r.answer === 'yes').length, ran = c.pitches.filter((p) => p.spend || p.clicks || p.leads), a = all.data;
  return <Page title="Report" action={<Button kind="main" onClick={() => print()}>Print or save as PDF</Button>}><Field label="Your words to them"><textarea className="noprint" rows={2} maxLength={600} value={words} placeholder="What went well, and what comes next." onChange={(e) => setWords(e.target.value)} /></Field>
    <article className="report"><header><div>{a.logo && <img src={a.logo} alt="" />}<b>{a.agency.name || 'Your agency'}</b></div><time>{new Date().toLocaleDateString([], { dateStyle: 'long' })}</time></header><h2>{c.name}</h2>{words && <p className="words">{words}</p>}
      <dl><div><dt>Campaigns</dt><dd>{c.pitches.length}</dd></div><div><dt>Films</dt><dd>{c.filmList.length}</dd></div><div><dt>Approved</dt><dd>{yes}</dd></div>{spend > 0 && <div><dt>Spent on ads</dt><dd>{cash(spend)}</dd></div>}</dl>
      {ran.length > 0 && <><h3>What the ads brought</h3><table><thead><tr><th>Campaign</th><th className="n">Spent</th><th className="n">Clicks</th><th className="n">Results</th><th className="n">Cost for one</th></tr></thead><tbody>{ran.map((p) => <tr key={p.id}><th scope="row">{p.name}{p.best && <small>Best ad: {p.best}</small>}</th><td className="n">{cash(p.spend)}</td><td className="n">{p.clicks}</td><td className="n">{p.leads} {p.goal.toLowerCase()}</td><td className="n">{p.cost ? cash(p.cost) : 'Not yet'}</td></tr>)}</tbody></table></>}
      {c.reviews.length > 0 && <><h3>Your approvals</h3><ul>{c.reviews.map((r) => <li key={r.id}><b>{r.title}</b><span>{r.answer === 'yes' ? `Approved by ${r.by}, ${day(r.answered)}` : r.answer === 'change' ? `Change asked: ${r.note}` : `Sent ${day(r.sent)}, no answer yet`}</span></li>)}</ul></>}
      {!ran.length && <p className="dim">No ad numbers yet. Type them into the campaign's Results, and they appear here.</p>}<footer>{[a.agency.name, a.agency.email].filter(Boolean).join(', ')}</footer></article></Page>;
}

/** What the client opens. It carries the agency's name, and needs no account. */
export function ReviewPage({ packed }: { packed: string }) {
  const [got, set] = useState<Asked>(), [bad, setBad] = useState(''), [i, pick] = useState(0), [scene, setScene] = useState(0), [answer, setAnswer] = useState<Answer['answer'] | ''>(''), [note, setNote] = useState(''), [by, setBy] = useState(''), [mail, setMail] = useState<ReturnType<typeof answerMail>>(), act = useAction();
  useEffect(() => { unpack(packed).then((x) => { const ok = Asked.safeParse(x); if (ok.success) { set(ok.data); document.title = `${ok.data.title}, from ${ok.data.from.name}`; } else setBad('This link is not complete. Ask for it again.'); }, (e: Error) => setBad(e.message)); }, [packed]);
  if (!got) return <main className="review" id="main" tabIndex={-1}><Waiting error={bad} /></main>;
  const one = got.items[i]!, send = () => act.run('send', async () => { const a = Answer.safeParse({ client: got.client, id: got.id, title: got.title, answer, note, by }); if (!a.success) throw new Error(a.error.issues[0]!.message); const m = answerMail(a.data, got.from.email, `${location.origin}/studio#answer/${await pack(a.data)}`); setMail(m); location.href = m.href; });
  return <main className="review" id="main" tabIndex={-1}><header><b>{got.from.name}</b><span>for {got.brand.name}</span></header>
    <div><section><Pictures.Provider value={clipUrl}><Player key={i} film={one.film} brand={styled(got.brand, one.film)} format={REEL} assets={CLIPS} scene={scene} onScene={setScene} /></Pictures.Provider></section>
      <section className="say"><h1>{got.title}</h1>{got.items.length > 1 && <div className="chips" role="group" aria-label="Which ad">{got.items.map((x, n) => <button key={x.name} type="button" className={`btn ${n === i ? 'main' : 'plain'}`} aria-pressed={n === i} onClick={() => { pick(n); setScene(0); }}>{x.name}</button>)}</div>}
        {mail ? <div className="flow" role="status"><h2>Press send in your email</h2><p>Your answer is written there, to {got.from.email}. No email opened? Copy it and send it yourself.</p><div className="acts"><Button onClick={(e) => void copy(`${mail.subject}\n\n${mail.body}`, e.currentTarget)}>Copy my answer</Button><Button kind="quiet" onClick={() => setMail(undefined)}>Change it</Button></div></div>
          : <form className="flow" onSubmit={(e) => { e.preventDefault(); void send(); }}><div className="choice" role="group" aria-label="Your answer"><button type="button" aria-pressed={answer === 'yes'} onClick={() => setAnswer('yes')}>Approve it</button><button type="button" aria-pressed={answer === 'change'} onClick={() => setAnswer('change')}>Ask for a change</button></div>
            {answer && <><Field label={answer === 'yes' ? 'Anything to add?' : 'What should change?'}><textarea rows={4} maxLength={600} required={answer === 'change'} value={note} onChange={(e) => setNote(e.target.value)} /></Field><Field label="Your name"><input required maxLength={80} autoComplete="name" value={by} onChange={(e) => setBy(e.target.value)} /></Field><Problem>{act.error}</Problem><Button type="submit" kind="main" busy={!!act.busy}>Send my answer</Button></>}</form>}</section></div></main>;
}
/** The agency opens the client's answer and keeps it. */
export function AnswerPage({ packed }: { packed: string }) {
  const [got, set] = useState<Answer>(), [bad, setBad] = useState(''), act = useAction();
  useEffect(() => { unpack(packed).then((x) => { const ok = Answer.safeParse(x); if (ok.success) set(ok.data); else setBad('This link is not complete.'); }, (e: Error) => setBad(e.message)); }, [packed]);
  if (!got) return <Page title="Your client's *answer*"><Waiting error={bad} /></Page>;
  return <Page title={got.answer === 'yes' ? '*Approved*' : 'A change, *please*'} lead={`${got.title}, from ${got.by}.`}>{got.note && <blockquote className="verdict">{got.note}</blockquote>}<Problem>{act.error}</Problem><div className="acts"><Button kind="main" busy={!!act.busy} onClick={() => void act.run('keep', async () => { await call(`/agency/clients/${got.client}/reviews/${got.id}`, 'PUT', got); changed(); go(`clients/${got.client}`); })}>Save this answer</Button></div></Page>;
}
