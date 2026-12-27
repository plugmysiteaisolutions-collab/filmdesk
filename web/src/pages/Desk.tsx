import { APP, HERE } from '../where.ts';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { type Card, draftCard } from '../../../src/core/cards.ts';
import { draftFilm } from '../../../src/core/draft.ts';
import { Brand as Shape, Brief } from '../../../src/core/schema.ts';
import { THEMES } from '../../../src/core/shop.ts';
import { backend, type Brand, call, CHANNELS, day, type Film, go, type Home, iso, type Options, type Play, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { sendLead } from '../lead.ts';
import { readDraft } from '../make/draft.ts';
import { CutDemo as CutLook, RealAd } from '../Filmed.tsx';
import { Frame } from '../Preview.tsx';
import { Button, Field, Page, Problem, Waiting } from '../ui.tsx';
import { CardStyles, CardView, saveAs } from './Cards.tsx';
import { filmLink } from './Shared.tsx';
import { PlanPanel } from './Plan.tsx';

/** The first visit: four answers, and every page after this one is about their business. */
function Welcome({ options, onDone }: { options: Options; onDone: () => void }) {
  const [b, set] = useState(() => { const d = readDraft().make; return Shape.parse({ name: d.name || 'x', what: d.what, website: /^https?:/.test(d.website) ? d.website : '', colors: d.colors, font: d.font }); }), [named, setNamed] = useState(!!readDraft().make.name), { busy, error, run } = useAction(), up = (x: Partial<Brand>) => set({ ...b, ...x });
  const seen = { ...b, name: named ? b.name || 'Your business' : 'Your business' }, shown = useMemo(() => seen, [b, named]);
  return <Page title="First, who is the ad for?" lead="It goes into every film and post. You can change it any time."><CardStyles /><div className="welcome">
    <form className="flow" onSubmit={(e) => { e.preventDefault(); void run('go', async () => { await call('/brand', 'PUT', b); onDone(); }); }}><Field label="Business name"><input required maxLength={80} autoComplete="organization" value={named ? b.name : ''} onChange={(e) => { setNamed(true); up({ name: e.target.value }); }} /></Field>
      <Field label="What do you sell?" hint="Separate with commas."><input required={b.industry === 'other'} maxLength={400} value={b.what} placeholder="Scheduling software, Team calendar" onChange={(e) => up({ what: e.target.value })} /></Field><Field label="Trade"><select value={b.industry} onChange={(e) => up({ industry: e.target.value })}>{options.industries.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
      <fieldset className="swatches"><legend>Colors</legend>{THEMES.map((t) => <label key={t.id}><input type="radio" name="theme" checked={JSON.stringify(t.colors) === JSON.stringify(b.colors)} onChange={() => up({ colors: t.colors })} /><span><i style={{ background: `linear-gradient(120deg,${t.colors.primary} 0 58%,${t.colors.accent} 58% 82%,${t.colors.paper} 82%)` }} />{t.name}</span></label>)}</fieldset>
      <Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Open my studio</Button></form>
    <div className="sample filmed" aria-hidden="true"><RealAd brand={shown} /></div></div></Page>;
}

export function DeskPage({ options }: { options: Options }) {
  const { data: h, error, load } = useData<Home>('/home'), brand = useData<Saved<Brand> | null>('/brand'), films = useData<Saved<Film>[]>('/films'), cards = useData<Saved<Card>[]>('/cards'), plays = useData<Saved<Play>[]>('/plays');
  if (!h || brand.data === undefined || !films.data || !cards.data || !plays.data) return <Page title="Start"><Waiting error={error} /></Page>;
  if (!brand.data) return <Welcome options={options} onDone={() => { scrollTo(0, 0); void load(); void brand.load(); }} />;
  const b = brand.data, reel = options.formats.find((f) => f.id === 'reel')!, sample = draftFilm(b, Brief.parse({ structure: 'old-way', formats: ['reel'] })).scenes[0]!, dayMeme = options.templates.filter((t) => t.kind === 'meme' && !t.picture)[new Date().getDate() % 8]!, today = iso();
  const way = (to: string, name: string, text: string, look: ReactNode) => <li><a href={to}><div className="look" aria-hidden="true">{look}</div><b>{name}</b><span>{text}</span></a></li>;
  return <Page title={`What are we making for ${b.name}?`}><CardStyles />
    <section className="lead-way"><div><h2>Your ad is already cut</h2><p>Real people, real footage, sound and a script with {b.name} in it. Change the words, swap in your own pictures and videos, add your voice and download it.</p><a className="btn main" href="#films/real">Open this ad</a> <a className="btn plain" href="#films/site">Make one from my website</a></div><RealAd brand={b} /></section>
    <ul className="ways">{way('#films/mine', 'Your own video', 'Film yourself or bring a clip. Cut it, caption it, cover it with your product.', <CutLook brand={b} />)}{way('#films/new', 'An animated film', `${options.structures.length} story types, with script, music and video file.`, <Frame scene={sample} brand={b} format={reel} />)}{way('#cards', 'A meme or a post', `${options.templates.length} layouts. Type the words and download the picture.`, <CardView card={draftCard(dayMeme.id, b)} brand={b} />)}</ul>
    <p className="dim">Not sure what to post? <a href="#playbooks">{options.playbooks.length} playbooks</a> tell you what to make and when, from a launch to a weekly routine.</p>
    {plays.data.some((p) => p.done.length < (options.playbooks.find((x) => x.id === p.playbook)?.steps.length ?? 0)) && <section><h2>Playbooks you are running</h2><ul className="rows">{plays.data.map((p) => { const book = options.playbooks.find((x) => x.id === p.playbook)!, next = book.steps.find((s) => !p.done.includes(s.id)); return next && <li key={p.id}><span><a href={`#playbooks/${p.id}`}>{book.name}</a><small>Next: {next.title}</small></span></li>; })}</ul></section>}
    {h.next.length > 0 && <section><h2>Going out next</h2><ul className="rows">{h.next.map((x) => <li key={x.id}><span>{x.title}<small>{CHANNELS[x.channel]}</small></span><span className="dim n">{x.date === today ? 'Today' : day(x.date)}</span></li>)}</ul></section>}
    {films.data.length + cards.data.length > 0 && <section><h2>Your work</h2><ul className="shelf">{films.data.slice(0, 6).map((f) => <li key={f.id}><a href={`#films/${f.id}`}><Frame scene={f.scenes[0]!} brand={b} format={options.formats.find((x) => x.id === f.brief.formats[0])!} /><b>{f.title}</b></a></li>)}{cards.data.slice(0, 6).map((c) => <li key={c.id}><a href={`#cards/${c.id}`}><CardView card={c} brand={b} /><b>{c.lines[0]?.replaceAll('*', '')}</b></a></li>)}</ul></section>}
    <section className="invite"><div><h2>Want it finished in 3D?</h2><p>Send us a draft and we make it in 3D, with music. We confirm the price with you before anything starts.</p></div><a className="btn main" href="#help">Have us make it</a></section></Page>;
}

/** Asks the team for help, with the film attached as a link. */
export function HelpPage({ about }: { about: string }) {
  const id = about.startsWith('film-') ? about.slice(5) : '', film = useData<Reviewed | null>(id ? `/films/${id}` : '/brand'), { data: b } = useData<Brand | null>('/brand'), [f, setF] = useState({ name: '', email: '', phone: '', text: '', website: '' }), [code, setCode] = useState(''), { busy, error, run } = useAction(), one = id && film.data && 'film' in film.data ? film.data.film : null;
  useEffect(() => { const c = readDraft().contact; setF((x) => ({ ...x, name: x.name || c.name, email: x.email || c.email })); }, []);
  if (code) return <Page title="We have it"><p>Your reference is <b>{code}</b>. We reply by email with a price and a date. The email comes from PlugMySite, the company behind GetFilmdesk.</p><div><a className="btn plain" href="#home">Back to my studio</a></div></Page>;
  const send = () => run('send', async () => { let text = f.text.trim(); if (one && b) { const link = await filmLink(one, b); text = [text, `Film: ${one.title}, ${one.scenes.length} scenes, ${one.scenes.reduce((n, s) => n + s.seconds, 0)} seconds, ${one.brief.formats.join(', ')}`, link.length < 2600 ? `Open it here: ${link}` : `Script: ${one.scenes.map((s) => s.headline.replaceAll('*', '')).join(' / ').slice(0, 1800)}`].filter(Boolean).join('\n\n'); } setCode(await sendLead({ kind: one ? 'film' : 'help', ...f, company: b?.name ?? '', text })); });
  const put = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return <Page title={one ? 'Have us make this film' : 'Have us make it'} lead="Tell us what you need. We confirm the price with you before anything starts."><form className="flow narrow" onSubmit={(e) => { e.preventDefault(); void send(); }}>
    {one && <p className="note">We attach your draft of "{one.title}". Your photos and logo stay on your computer, and we ask for them by email.</p>}<div className="grid"><Field label="Your name"><input required maxLength={80} autoComplete="name" value={f.name} onChange={put('name')} /></Field><Field label="Email"><input type="email" required maxLength={120} autoComplete="email" value={f.email} onChange={put('email')} /></Field><Field label="Phone" hint="Optional"><input type="tel" maxLength={40} autoComplete="tel" value={f.phone} onChange={put('phone')} /></Field></div>
    <Field label={one ? 'Anything we should know?' : 'What do you need?'}><textarea rows={5} required={!one} maxLength={1200} value={f.text} onChange={put('text')} /></Field><input className="hide" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={f.website} onChange={put('website')} />
    <Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Send</Button></form></Page>;
}

export function SettingsPage() {
  const { busy, error, run } = useAction(), [note, setNote] = useState('');
  return <Page title="Saving and help"><PlanPanel /><section><h2>Your work lives {HERE}</h2><p>We cannot see it, and nothing is uploaded. If you {APP ? 'delete the app' : 'clear this browser’s data'}, it is gone, so download a copy now and then. You can open the copy on another computer. Finished videos are not part of the copy, so download those on their own.</p><Problem>{error}</Problem>{note && <p className="note" role="status">{note}</p>}
    <div className="acts"><Button kind="main" busy={busy === 'out'} onClick={() => void run('out', async () => { saveAs(await backend.backup!(), `filmdesk-studio-${iso()}.json`); setNote(APP ? 'Your copy is ready.' : 'Your copy is in your downloads.'); })}>Download a copy</Button><label className="btn plain">{busy === 'in' ? 'Opening' : 'Open a copy'}<input type="file" className="hide" accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f && confirm('Open this copy? Items with the same name in this studio are replaced.')) void run('in', async () => { await backend.restore!(f); go('home'); location.reload(); }); }} /></label></div></section>
    <section><h2>What this studio does not do</h2><p>It does not post for you. It gives you the file, the words and a calendar, and you press post. Videos made here use the motion look. The 3D look is made by our team.</p><div><a className="btn plain" href="#help">Ask us something</a></div></section></Page>;
}
