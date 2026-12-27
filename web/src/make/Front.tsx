import { TRADE_LINKS } from '../../../src/core/guides.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, draftCard, TEMPLATES, template } from '../../../src/core/cards.ts';
import { draftFilm } from '../../../src/core/draft.ts';
import { format } from '../../../src/core/formats.ts';
import { unpack } from '../../../src/core/pack.ts';
import { PLAYBOOKS, playbook, TOOLBOX } from '../../../src/core/playbooks.ts';
import { Brief } from '../../../src/core/schema.ts';
import { DEMOS, forBudget, Make, makeBrand, makeFilm, story, THEMES } from '../../../src/core/shop.ts';
import { STRUCTURES } from '../../../src/core/structures.ts';
import { sendLead } from '../lead.ts';
import { CardStyles, CardView, cardPng, saveAs } from '../pages/Cards.tsx';
import { ADS } from '../../../src/core/realads.ts';
import { Films, Loop, Quiet } from '../Filmed.tsx';
import { Frame } from '../Preview.tsx';
import { DESIGN_ADS, DesignWall, NICHE_ADS, NicheWall, WAY_ADS, WayWall } from '../Graphic.tsx';
import { calm, demo, useInfo } from './api.ts';
import { BudgetSlider, Packages, Plans } from './Budget.tsx';
import { openNext, startFrom, keepDraft, readDraft } from './draft.ts';

const VIRAL = ['old-way', 'odd-number', 'pain-point', 'dare', 'x-for-y', 'pov', 'system-map'];
const Clip = ({ id, label }: { id: string; label: string }) => <Quiet src={demo(id, 'clip.mp4')} poster={demo(id, '1.jpg')} label={label} />;

/** One moving row of 3D scenes. It waits while someone is looking closely, and stands still for reduced motion. */
function Reel() {
  const ref = useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => { const el = ref.current; if (!el) return; const end = el.scrollWidth - el.clientWidth - 4;
    el.scrollTo({ left: dir > 0 && el.scrollLeft >= end ? 0 : dir < 0 && el.scrollLeft <= 4 ? el.scrollWidth : el.scrollLeft + dir * ((el.firstElementChild as HTMLElement).offsetWidth + 14), behavior: calm() ? 'auto' : 'smooth' }); };
  useEffect(() => { if (calm()) return; const t = setInterval(() => { const box = ref.current?.parentElement; if (!box || document.hidden || box.matches(':hover') || box.contains(document.activeElement)) return;
    const r = box.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) move(1); }, 2600); return () => clearInterval(t); }, []);
  return <div className="reel3d"><ul ref={ref}>{DEMOS.slice(0, 10).map((d) => <li key={d.id}><a href={`#create-${d.id}`}><Clip id={d.id} label={`3D scene: ${d.note}`} /><b>{story(d.make.story).name}</b><small>{story(d.make.story).for}</small></a></li>)}</ul>
    <div className="steps"><button type="button" className="btn" aria-label="Previous film" onClick={() => move(-1)}>←</button><button type="button" className="btn" aria-label="Next film" onClick={() => move(1)}>→</button></div></div>;
}

/** Everything the front page points to. Each has its own page, so the front page stays short. */
export const MORE = ['ads', 'memes', 'playbooks', 'openings', 'examples', 'contact'] as const;
export const TITLES: Record<(typeof MORE)[number], string> = { ads: 'Video ads to make your own', memes: 'Make a meme', playbooks: 'Playbooks for what to post', openings: 'Openings borrowed from X', examples: '3D films and prices', contact: 'Tell us what you need' };
/** Links from before the front page was made shorter. */
export const MOVED: Record<string, (typeof MORE)[number]> = { niches: 'ads', designs: 'ads', watch: 'ads', films: 'openings', monthly: 'examples' };
export function MorePage({ page }: { page: (typeof MORE)[number] }) {
  const info = useInfo(), [theme, setTheme] = useState(0), [budget, setBudget] = useState(500), [tale, setTale] = useState('old-way'), name = readDraft().make.name;
  const mine = useMemo(() => Make.parse({ story: 'local', name: name.trim() || 'Your brand', colors: THEMES[theme]!.colors, font: 'outfit' }), [name, theme]), brand = useMemo(() => makeBrand(mine), [mine]);
  const film = useMemo(() => draftFilm(brand, Brief.parse({ structure: tale, formats: ['reel'] })), [brand, tale]), keep = () => startFrom({ name: name.trim(), colors: THEMES[theme]!.colors }, '', budget);
  const order = (pack = '') => { startFrom({ name: name.trim(), colors: THEMES[theme]!.colors }, pack, budget); location.hash = 'create'; };
  return <main id="main" tabIndex={-1} className="front more-page"><CardStyles />
    {page === 'ads' ? <>
    <section className="niches-front" id="niches"><header><h2>Pick your kind of business. <em>Start from its video.</em></h2><p>{NICHE_ADS.length} finished edits with moving graphics, music and lettering that suit the work. Swap in your own words, pictures and colors. They end on “Your Brand”, and the prices are samples.</p></header>
      <NicheWall href="/studio#films/real" onPick={(ad) => { keep(); openNext(ad); }} />
      <nav className="trades" aria-label="Ideas by kind of business"><b>Openings, shot lists and examples for</b>{TRADE_LINKS.map(([to, name]) => <a key={to} href={to}>{name}</a>)}</nav></section>

    <section className="niches-front" id="designs"><header><h2>{DESIGN_ADS.length} designs. <em>Put any of them on your video.</em></h2><p>Each one changes the paper, the cards and the lettering. They work on filmed ads and on your own talking videos. They end on “Your Brand”, and the prices are samples.</p></header>
      <DesignWall href="/studio#films/real" onPick={(ad) => { keep(); openNext(ad); }} /></section>

    <section className="niches-front" id="effects"><header><h2>{WAY_ADS.length} effects. <em>For any photo or clip.</em></h2><p>Fish eye, glowing circle, counted list, photo in photo and more. Pick one, bring your own pictures, and change the words. For the ones you film yourself, read <a href="/video-effects">how to film them</a>.</p></header>
      <WayWall href="/studio#films/real" onPick={(ad) => { keep(); openNext(ad); }} /></section>

    <section className="strip finished" id="watch"><header><h2>Ten ads we made. <em>Press play.</em></h2><p>We made these for PlugMySite, the company behind GetFilmdesk, with stock clips and a script. Most have a made voice. Turn your sound on.</p></header>
      <Films onMake={(ad) => { keep(); openNext(ad); }} /></section>

    <section className="strip" id="ads"><header><h2>Real footage. <em>Your words.</em></h2><p>Each one is a finished edit with sound and a script. Change what it says, swap any shot for your own picture or video, and add your voice.</p></header>
      <ul>{ADS.filter((a) => !a.look && !a.design && !a.way).map((a) => <li key={a.id}><a href={`/studio#films/real/${a.id}`} onClick={() => { keep(); openNext(a.id); }}><Loop id={a.shots.at(-1)!.id} /><b>{a.name}</b><span>{a.use}</span></a></li>)}</ul></section>

    </> : page === 'openings' ? <section className="tales" id="films"><header><h2>Seven openings borrowed from X</h2><p>Each one is a full film with a script, pictures, music and a video file. There are {STRUCTURES.length} story types in the studio.</p>
      <fieldset className="dabs"><legend>Your colors</legend>{THEMES.map((t, i) => <label key={t.id} title={t.name}><input type="radio" name="dab" aria-label={t.name} checked={i === theme} onChange={() => setTheme(i)} /><span style={{ background: `linear-gradient(120deg,${t.colors.primary} 0 58%,${t.colors.accent} 58%)` }} /></label>)}</fieldset></header>
      <div className="tale"><ul>{VIRAL.map((id) => { const s = STRUCTURES.find((x) => x.id === id)!; return <li key={id}><button type="button" aria-pressed={id === tale} onClick={() => { setTale(id); }}><b>{s.name}</b><span>{s.use}</span></button></li>; })}</ul>
        <div><ol aria-label="The scenes of this film">{film.scenes.slice(0, 4).map((s) => <li key={s.id}><Frame scene={s} brand={brand} format={format('reel')} /></li>)}</ol>{STRUCTURES.find((x) => x.id === tale)?.evidence && <p>{STRUCTURES.find((x) => x.id === tale)!.evidence}</p>}</div></div></section>
      : page === 'memes' ? <MemeMaker brand={brand} onOpen={keep} />
      : page === 'playbooks' ? <section id="playbooks" className="plansheet"><header><h2>Run it like a team that does this every week</h2><p>{PLAYBOOKS.length} playbooks tell you what to make, what to post and when. Tick off the steps and send the posts to your calendar.</p></header><Sheet onOpen={keep} />
      <p className="kit"><b>Going further?</b> The studio lists {TOOLBOX.length} open-source tools that teams pair with it, such as {TOOLBOX.slice(0, 3).map((t) => t.name).join(', ')} and Remotion, with their licenses.</p></section>
      : page === 'examples' ? <>
    <section id="examples" className="wall"><header><h2>Or have us finish it in 3D</h2><p>Your name goes where it says Your Brand. The scenes are real output from our 3D workshop.</p></header><Reel /></section>
    <section id="prices" className="prices"><header><h2>Try the studio free for 7 days. 3D films have a price.</h2><p>Move the slider and we show the most complete film it covers.</p></header><BudgetSlider value={budget} onChange={setBudget} /><Packages best={forBudget(info, budget).pick.id} onPick={order} /></section>
    <Plans />
    <section className="how"><h2>What happens after you send a film</h2><ol><li><b>We draw your storyboard</b><p>One finished picture for each scene, sent by email. This part is free.</p></li><li><b>You say yes, or change it</b><p>Reply with what is off and we draw it again.</p></li><li><b>We make it</b><p>If you have not paid yet, you pay now. A person checks the finished film before you get it.</p></li><li><b>You download it</b><p>In every shape you ordered, ready to post.</p></li></ol><button type="button" className="btn main" onClick={() => order()}>Send us a film</button></section>
    </> : <Contact company={name} />}
  </main>;
}

const EASY = TEMPLATES.filter((t) => t.kind === 'meme' && !t.picture);
function MemeMaker({ brand, onOpen }: { brand: ReturnType<typeof makeBrand>; onOpen: () => void }) {
  const [c, set] = useState<Card>(() => ({ ...draftCard('buttons', brand), tone: 'light' })), [bad, setBad] = useState(''), t = template(c.template);
  return <section id="memes" className="memes"><header><h2>Make a meme now</h2><p>Pick a layout, change the words, download the picture. Every layout is drawn by us, so there is nothing to license.</p></header>
    <div className="tabs wrap">{EASY.map((x) => <button key={x.id} type="button" aria-pressed={x.id === c.template} onClick={() => set({ ...draftCard(x.id, brand), size: c.size })}>{x.name}</button>)}</div>
    <div className="maker"><CardView card={c} brand={brand} /><div>{t.slots.map((s, i) => <label className="field" key={`${t.id}${i}`}>{s.label}<input maxLength={s.max} value={c.lines[i] ?? ''} onChange={(e) => set({ ...c, lines: t.slots.map((_, n) => (n === i ? e.target.value : c.lines[n] ?? '')) })} /></label>)}
      <div className="acts"><button type="button" className="btn main" onClick={() => { setBad(''); cardPng(c, brand, () => '').then((b) => saveAs(b, `${c.template}.png`), (e: Error) => setBad(/trial/.test(e.message) ? e.message : 'This browser could not save the picture. Try Chrome, Edge or Safari.')); }}>Download picture</button><a className="btn" href={`/studio#cards/new-${c.template}`} onClick={onOpen}>More options</a></div>{bad && <p className="bad" role="alert">{bad}</p>}</div></div></section>;
}
function Sheet({ onOpen }: { onOpen: () => void }) {
  const [id, setId] = useState('x-launch'), b = playbook(id)!, who = { studio: 'Studio', you: 'You', team: 'Us' };
  return <div className="sheet"><ul>{PLAYBOOKS.map((p) => <li key={p.id}><button type="button" aria-pressed={p.id === id} onClick={() => setId(p.id)}><b>{p.name}</b><span>{p.time}</span></button></li>)}</ul>
    <div><p>{b.why}</p><ol>{b.steps.slice(0, 7).map((s) => <li key={s.id}><i>Day {s.day}</i><b>{s.title}</b><span>{who[s.who]}</span></li>)}</ol><div className="acts"><a className="btn" href={`/studio#playbooks/about-${id}`} onClick={onOpen}>{b.steps.length > 7 ? `See all ${b.steps.length} steps` : 'Open this playbook'}</a><small>Based on {new URL(b.sources[0]!).hostname.replace('www.', '')}{b.sources.length > 1 ? ` and ${b.sources.length - 1} more` : ''}</small></div></div></div>;
}

function Contact({ company }: { company: string }) {
  const [f, setF] = useState({ name: '', email: '', text: '', website: '' }), [state, setState] = useState<'' | 'busy' | 'sent'>(''), [bad, setBad] = useState(''), put = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const send = async () => { setState('busy'); setBad(''); try { await sendLead({ kind: 'help', company, ...f }); setState('sent'); } catch (e) { setBad((e as Error).message); setState(''); } };
  return <section id="contact" className="contact"><div><h2>Something bigger in mind?</h2><p>A product launch, a film every week, or your own setup with n8n and your posting tools. Tell us and we reply by email.</p><a className="btn" href="https://plugmysite.com/book?source=filmdesk">Book a call</a></div>
    {state === 'sent' ? <p className="heads" role="status">Thank you. We reply by email. It comes from PlugMySite, the company behind GetFilmdesk.</p> : <form onSubmit={(e) => { e.preventDefault(); void send(); }}><div className="twoup"><label className="field">Your name<input required maxLength={80} autoComplete="name" value={f.name} onChange={put('name')} /></label><label className="field">Email<input required type="email" maxLength={120} autoComplete="email" value={f.email} onChange={put('email')} /></label></div><label className="field">What do you need?<textarea required minLength={5} rows={4} maxLength={1500} value={f.text} onChange={put('text')} /></label><input className="hide" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={f.website} onChange={put('website')} />{bad && <p className="bad" role="alert">{bad}</p>}<button className="btn main" disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : 'Send'}</button></form>}</section>;
}

export const SentPage = ({ code }: { code: string }) => <main id="main" tabIndex={-1} className="alone"><h1>We have your film</h1><p>Your reference is <b>{code}</b>. We draw the storyboard and email it to you. The email comes from PlugMySite, the company behind GetFilmdesk. If you added a logo or a picture, reply to that email with it.</p><a className="btn main" href="/studio">Open the studio</a></main>;
/** Opens a film from the link in a request. */
export function BuildPage({ packed }: { packed: string }) {
  const [bad, setBad] = useState('');
  useEffect(() => { unpack(packed).then((x) => { const m = Make.safeParse(x); if (!m.success) return setBad('This link is not a film.'); keepDraft({ ...readDraft(), budget: 500, make: m.data }); location.hash = 'create'; }, (e: Error) => setBad(e.message)); }, [packed]);
  return <main id="main" className="alone">{bad ? <><h1>We could not open this link</h1><p role="alert">{bad}</p></> : <p role="status">Loading</p>}</main>;
}
