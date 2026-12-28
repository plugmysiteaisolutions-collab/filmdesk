import { useEffect, useMemo, useState } from 'react';
import { type Card, draftCard } from '../../../src/core/cards.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { THEMES } from '../../../src/core/shop.ts';
import { type Asset, backend, type Brand, call, CHANNELS, day, type Film, go, type Home, iso, type Options, type Play, type RenderRow, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { sendLead } from '../lead.ts';
import { readDraft } from '../make/draft.ts';
import { styled } from '../../../src/core/styles.ts';
import { Quiet, RealAd } from '../Filmed.tsx';
import { Reel, Reels, Way } from '../Peek.tsx';
import { AdStrip } from '../Strip.tsx';
import { NICHE_ADS } from '../Graphic.tsx';
import { presetFor } from '../../../src/core/presets.ts';
import { SiteAsk } from '../SiteAsk.tsx';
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
  return <Page title="First, who is *the ad* for?" lead="It goes into every film and post. You can change it any time."><CardStyles /><div className="welcome">
    <form className="flow" onSubmit={(e) => { e.preventDefault(); void run('go', async () => { await call('/brand', 'PUT', b); if (sessionStorage.getItem('ad-next')) go('films/real'); else onDone(); }); }}><Field label="Business name"><input required maxLength={80} autoComplete="organization" value={named ? b.name : ''} onChange={(e) => { setNamed(true); up({ name: e.target.value }); }} /></Field>
      <Field label="What do you sell?" hint="Separate with commas."><input required={b.industry === 'other'} maxLength={400} value={b.what} placeholder="Scheduling software, Team calendar" onChange={(e) => up({ what: e.target.value })} /></Field><Field label="Trade"><select value={b.industry} onChange={(e) => up({ industry: e.target.value })}>{options.industries.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
      <fieldset className="swatches"><legend>Colors</legend>{THEMES.map((t) => <label key={t.id}><input type="radio" name="theme" checked={JSON.stringify(t.colors) === JSON.stringify(b.colors)} onChange={() => up({ colors: t.colors })} /><span><i style={{ background: `linear-gradient(120deg,${t.colors.primary} 0 58%,${t.colors.accent} 58% 82%,${t.colors.paper} 82%)` }} />{t.name}</span></label>)}</fieldset>
      <Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Open my studio</Button></form>
    <div className="sample filmed" aria-hidden="true"><RealAd brand={shown} /></div></div></Page>;
}

/** Three finished ads side by side. The one in front is for this kind of business. */
function Trio({ kind }: { kind: string }) {
  const ids = [kind, ...['software', 'shop', 'trades', 'food'].filter((x) => x !== kind)].slice(0, 3), name = (id: string) => NICHE_ADS.find((a) => a.id === `for-${id}`)?.name ?? '';
  return <div className="trio">{[ids[1]!, ids[0]!, ids[2]!].map((id, i) => <a key={id} href="#films/real" onClick={() => sessionStorage.setItem('ad', `for-${id}`)} aria-label={`Open the ad for ${name(id)}`}><Quiet src={`/films/light/niche/${id}.mp4`} poster={`/films/light/niche/${id}.webp`} now />{i === 1 && <span>{name(id)}</span>}</a>)}</div>;
}

export function DeskPage({ options }: { options: Options }) {
  const { data: h, error, load } = useData<Home>('/home'), brand = useData<Saved<Brand> | null>('/brand'), films = useData<Saved<Film>[]>('/films'), cards = useData<Saved<Card>[]>('/cards'), plays = useData<Saved<Play>[]>('/plays'), made = useData<RenderRow[]>('/renders'), assets = useData<Saved<Asset>[]>('/assets');
  if (!h || brand.data === undefined || !films.data || !cards.data || !plays.data || (!made.data && !made.error) || (!assets.data && !assets.error)) return <Page title="Start"><Waiting error={error} /></Page>;
  if (!brand.data) return <Welcome options={options} onDone={() => { scrollTo(0, 0); void load(); void brand.load(); }} />;
  const b = brand.data, today = iso();
  const guess = presetFor(b).id, kind = NICHE_ADS.some((a) => a.id === `for-${guess}`) ? guess : 'software';
  return <Page title={`Let’s make an ad for *${b.name.replaceAll('*', '')}*`} side={<Trio kind={kind} />} under={<SiteAsk first={b.website} onGo={(url) => { sessionStorage.setItem('site', url); go('films/site'); }} />}><CardStyles />
    {films.data.length + cards.data.length > 0 && <section className="start-row"><header><h2>Pick up where you left off</h2><a href="#films">All films</a></header><ul className="recent">{films.data.slice(0, 4).map((f) => <li key={f.id}><a href={`#films/${f.id}`}><div className="thumb"><Frame scene={f.scenes[0]!} brand={styled(b, f)} format={options.formats.find((x) => x.id === f.brief.formats[0])!} {...(assets.data ? { assets: assets.data } : {})} /></div><b>{f.title}</b></a><Take film={f} last={made.data?.find((r) => r.filmId === f.id && r.files.includes('film.mp4') && r.created >= f.updatedAt)} /></li>)}{cards.data.slice(0, 2).map((c) => <li key={c.id}><a href={`#cards/${c.id}`}><div className="thumb"><CardView card={c} brand={b} /></div><b>{c.lines[0]?.replaceAll('*', '')}</b></a></li>)}</ul></section>}
    <section className="start-row"><header><h2 className="big">Start from <em>what you have</em></h2></header><ul className="haves">
      <Way to="#films/mine" name="A video of me talking" text="We cut the pauses, write the captions and show your product." look={<Reels at={['niche/advice', 'design/chapters', 'niche/coach']} />} wide />
      <Way to="#cards" name="Something to say" text={`${options.templates.length} layouts for ads, posts and memes. Type, then download a picture or a video.`} look={<span className="fan">{['billboard', 'claim', 'missing'].map((id) => options.templates.some((t) => t.id === id) && <CardView key={id} card={draftCard(id, b)} brand={b} />)}</span>} wide />
      <Way to="#films/clips" name="A long video" text="Turn a podcast, call or webinar into short clips." look={<Reel at="niche/podcast" />} />
      <Way to="#films/real/way-list" name="Photos" text="Add motion, music and words with an effect." look={<Reel at="way/list" />} />
      <Way to="#automations/reviews" name="Customer reviews" text="Paste them. Get a video, a picture and a caption for each." look={<Reel at="niche/food" />} />
      <Way to="#films/new" name="Only an idea" text={`Pick one of ${options.structures.length} stories and get the script and the film.`} look={<Reel at="design/cut-paper" />} /></ul>
      <p className="dim">Not sure what to post? <a href="#playbooks">{options.playbooks.length} playbooks</a> tell you what to make and when.</p></section>
    <section className="start-row"><header><h2 className="big">Or pick <em>a finished ad</em></h2><p className="dim">Tap one. Then change the words, pictures and voice.</p></header><AdStrip picked="" onPick={(ad) => { sessionStorage.setItem('ad', ad); go('films/real'); }} /></section>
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
  return <Page title="Saving and *help*"><PlanPanel /><section><h2>Your work lives in this browser</h2><p>We cannot see it, and nothing is uploaded. If you clear this browser’s data, it is gone, so download a copy now and then. You can open the copy on another computer. Finished videos are not part of the copy, so download those on their own.</p><Problem>{error}</Problem>{note && <p className="note" role="status">{note}</p>}
    <div className="acts"><Button kind="main" busy={busy === 'out'} onClick={() => void run('out', async () => { saveAs(await backend.backup!(), `filmdesk-studio-${iso()}.json`); setNote('Your copy is in your downloads.'); })}>Download a copy</Button><label className="btn plain">{busy === 'in' ? 'Opening' : 'Open a copy'}<input type="file" className="hide" accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f && confirm('Open this copy? Items with the same name in this studio are replaced.')) void run('in', async () => { await backend.restore!(f); go('home'); location.reload(); }); }} /></label></div></section>
    <section><h2>What this studio does not do</h2><p>It does not post for you. It gives you the file, the words and a calendar, and you press post. Videos made here use the motion look. The 3D look is made by our team.</p><div><a className="btn plain" href="#help">Ask us something</a></div></section></Page>;
}
