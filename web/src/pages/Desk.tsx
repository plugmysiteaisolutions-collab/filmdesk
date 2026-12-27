import { APP, HERE } from '../where.ts';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { type Card, draftCard } from '../../../src/core/cards.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { THEMES } from '../../../src/core/shop.ts';
import { type Asset, backend, type Brand, call, CHANNELS, day, type Film, go, type Home, iso, type Options, type Play, type RenderRow, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { sendLead } from '../lead.ts';
import { readDraft } from '../make/draft.ts';
import { styled } from '../../../src/core/styles.ts';
import { Quiet, RealAd } from '../Filmed.tsx';
import { AdStrip } from '../Strip.tsx';
import { type Offer, offer } from '../trial.ts';
import { Take } from './Films.tsx';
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

/** The shortest way to an ad: a website address, and one press. */
function Ask({ first }: { first: string }) {
  const [url, setUrl] = useState(first.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')), [ad, setAd] = useState<Offer['ad']>(); useEffect(() => { void offer().then((o) => setAd(o.ad)); }, []);
  return <section className="start-ask"><form onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem('site', url.trim()); go('films/site'); }}><input aria-label="Your website" required value={url} maxLength={500} placeholder="yourbusiness.com" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setUrl(e.target.value)} /><Button kind="main" type="submit">Make an ad from my website</Button></form>
    <p className="dim">We read your website and write the ad from it.{ad ? ` Watch it first. It is ${ad.price} once if you want to keep it.` : ''}</p></section>;
}

export function DeskPage({ options }: { options: Options }) {
  const { data: h, error, load } = useData<Home>('/home'), brand = useData<Saved<Brand> | null>('/brand'), films = useData<Saved<Film>[]>('/films'), cards = useData<Saved<Card>[]>('/cards'), plays = useData<Saved<Play>[]>('/plays'), made = useData<RenderRow[]>('/renders'), assets = useData<Saved<Asset>[]>('/assets');
  if (!h || brand.data === undefined || !films.data || !cards.data || !plays.data || (!made.data && !made.error) || (!assets.data && !assets.error)) return <Page title="Start"><Waiting error={error} /></Page>;
  if (!brand.data) return <Welcome options={options} onDone={() => { scrollTo(0, 0); void load(); void brand.load(); }} />;
  const b = brand.data, dayMeme = options.templates.filter((t) => t.kind === 'meme' && !t.picture)[new Date().getDate() % 8]!, today = iso();
  const have = (to: string, name: string, text: string, look: ReactNode) => <li><a href={to}><i aria-hidden="true">{look}</i><div><b>{name}</b><span>{text}</span></div></a></li>, loop = (at: string) => <Quiet src={`/films/light/${at}.mp4`} poster={`/films/light/${at}.webp`} now />;
  return <Page title={`Let’s make an ad for ${b.name}`}><CardStyles />
    {!APP && <Ask first={b.website} />}
    {films.data.length + cards.data.length > 0 && <section className="start-row"><header><h2>Pick up where you left off</h2><a href="#films">All films</a></header><ul className="recent">{films.data.slice(0, 4).map((f) => <li key={f.id}><a href={`#films/${f.id}`}><div className="thumb"><Frame scene={f.scenes[0]!} brand={styled(b, f)} format={options.formats.find((x) => x.id === f.brief.formats[0])!} {...(assets.data ? { assets: assets.data } : {})} /></div><b>{f.title}</b></a><Take film={f} last={made.data?.find((r) => r.filmId === f.id && r.files.includes('film.mp4') && r.created >= f.updatedAt)} /></li>)}{cards.data.slice(0, 2).map((c) => <li key={c.id}><a href={`#cards/${c.id}`}><div className="thumb"><CardView card={c} brand={b} /></div><b>{c.lines[0]?.replaceAll('*', '')}</b></a></li>)}</ul></section>}
    <section className="start-row"><header><h2>Start from a finished ad</h2><p className="dim">Tap one. Then change the words, pictures and voice.</p></header><AdStrip picked="" onPick={(ad) => { sessionStorage.setItem('ad', ad); go('films/real'); }} /></section>
    <section className="start-row"><header><h2>Or tell us what you have</h2></header><ul className="haves">
      {have('#films/mine', 'A video of me talking', 'We cut the pauses, write the captions and show your product.', loop('niche/advice'))}
      {have('#films/clips', 'A long video', 'Turn a podcast, call or webinar into short clips.', loop('niche/podcast'))}
      {have('#films/real/way-list', 'Photos', 'Add motion, music and words with an effect.', loop('way/list'))}
      {have('#automations/reviews', 'Customer reviews', 'Paste them. Get a video, a picture and a caption for each.', loop('niche/food'))}
      {have('#films/new', 'Only an idea', `Pick one of ${options.structures.length} stories and get the script and the film.`, loop('design/cut-paper'))}
      {have('#cards', 'Something to say', `${options.templates.length} layouts for posts and memes. Type and download.`, <CardView card={draftCard(dayMeme.id, b)} brand={b} />)}</ul>
      <p className="dim">Not sure what to post? <a href="#playbooks">{options.playbooks.length} playbooks</a> tell you what to make and when.</p></section>
    {plays.data.some((p) => p.done.length < (options.playbooks.find((x) => x.id === p.playbook)?.steps.length ?? 0)) && <section><h2>Playbooks you are running</h2><ul className="rows">{plays.data.map((p) => { const book = options.playbooks.find((x) => x.id === p.playbook)!, next = book.steps.find((s) => !p.done.includes(s.id)); return next && <li key={p.id}><span><a href={`#playbooks/${p.id}`}>{book.name}</a><small>Next: {next.title}</small></span></li>; })}</ul></section>}
    {h.next.length > 0 && <section><h2>Going out next</h2><ul className="rows">{h.next.map((x) => <li key={x.id}><span>{x.title}<small>{CHANNELS[x.channel]}</small></span><span className="dim n">{x.date === today ? 'Today' : day(x.date)}</span></li>)}</ul></section>}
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
