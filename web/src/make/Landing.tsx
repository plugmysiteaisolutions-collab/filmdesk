import { type CSSProperties, type FormEvent, useMemo, useState } from 'react';
import { FAQ } from '../../../src/core/faq.ts';
import { TRADE_LINKS } from '../../../src/core/guides.ts';
import { PLAYBOOKS } from '../../../src/core/playbooks.ts';
import { Make, makeBrand, studioTime, THEMES } from '../../../src/core/shop.ts';
import { TEMPLATES as CARDS } from '../../../src/core/cards.ts';
import { STYLE_IDS } from '../../../src/core/styles.ts';
import { TEMPLATES, templateOf } from '../../../src/core/talk.ts';
import { CutDemo, OPENING, PlayHere, Quiet, RealAd, Watch } from '../Filmed.tsx';
import { ROW } from '../moments.ts';
import { DESIGN_ADS, GROUPS, NEW_ADS, NICHE_ADS, WAY_ADS } from '../Graphic.tsx';
import { useInfo } from './api.ts';
import { cost } from './Budget.tsx';
import { openNext, startFrom } from './draft.ts';
import { Moving } from './Moving.tsx';
import './landing.css';

/** The front page, as drawn in Figma: nine sections, and each one has a single job. Everything else has its own page in Front.tsx. */
const file = (ad: string) => `/films/light/${ad.startsWith('design-') ? 'design' : ad.startsWith('way-') ? 'way' : 'niche'}/${ad.slice(ad.indexOf('-') + 1)}`;
const Tile = ({ ad }: { ad: string }) => <Quiet src={`${file(ad)}.mp4`} poster={`${file(ad)}.webp`} />;
const MOVING = ROW.map((id) => ({ id, still: `${file(id)}.webp`, whole: `${file(id)}.mp4`, clip: `/films/light/row/${id}.mp4` }));
export const BEST = ['way-list', 'design-grid-paper', 'for-food', 'way-fisheye', 'for-clinic', 'way-pull', 'for-trades', 'design-orange-serif'];
export const EVERY = [...NICHE_ADS.map((a) => ({ id: a.id, name: a.name, note: a.look!.shows })), ...DESIGN_ADS.map((a) => ({ id: a.id, name: a.name, note: a.use })), ...WAY_ADS.map((a) => ({ id: a.id, name: a.name, note: a.use }))], EFFECTS = 'Effects';
/** The finished ads for one button above the list. */
export const adsIn = (group: string) => (group === EFFECTS ? EVERY.filter((a) => a.id.startsWith('way-')) : group ? EVERY.filter((a) => a.id.startsWith('design-') && templateOf(a.id.slice(7))?.group === group).slice(0, 8) : BEST.map((id) => EVERY.find((a) => a.id === id)!));
export const AD_GROUPS = ['', EFFECTS, ...GROUPS];
export const adFile = file;
/** A web address has a dot and no spaces. Anything else is a name. */
export const isSite = (x: string) => /^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)*\.[a-z]{2,}(\/\S*)?$/i.test(x);
const words = (n: number) => ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][n] ?? String(n);

function Ask({ value, onChange, onGo, id }: { value: string; onChange: (x: string) => void; onGo: () => void; id: string }) {
  return <form className="ask" onSubmit={(e: FormEvent) => { e.preventDefault(); onGo(); }}><label className="hide" htmlFor={id}>Your company name or website</label><input id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={500} autoComplete="organization" autoCapitalize="none" spellCheck={false} placeholder="Your name or website" /><button className="btn main">Make my ad</button></form>;
}
/** A line of sound with its pauses. They close up as the page scrolls past. */
const Wave = () => <div className="wave" aria-hidden="true">{Array.from({ length: 62 }, (_, i) => <i key={i} className={[13, 14, 15, 16].includes(i % 19) ? 'x' : undefined} style={{ height: Math.round(18 + 66 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.53))) }} />)}</div>;

function Pick({ onPick }: { onPick: (ad: string) => void }) {
  const [group, setGroup] = useState(''), shown = adsIn(group);
  return <section id="pick"><h2 className="large">Pick one. <em>Make it yours.</em></h2><p className="lead">{EVERY.length} finished edits, {NICHE_ADS.length} of them made for one kind of business. Each one ends on your brand, and works on your own footage too.</p>
    <div className="chips" role="group" aria-label="Kind of business">{AD_GROUPS.map((g) => <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)}>{g || 'Our picks'}</button>)}</div>
    <ul className="films" key={group}>{shown.map((a) => <li key={a.id}><PlayHere ad={a.id} name={a.name} note={a.note} href={`/studio#films/real/${a.id}`} onMake={() => onPick(a.id)} /></li>)}</ul>
    <p className="mid"><a className="btn" href="#ads">See all {EVERY.length}</a></p></section>;
}

export function FrontPage() {
  const info = useInfo(), [typed, setTyped] = useState(''), [watch, setWatch] = useState(''), said = typed.trim(), site = isSite(said), name = site ? '' : said.slice(0, 60);
  const brand = useMemo(() => makeBrand(Make.parse({ story: 'local', name: name || 'Your brand', colors: THEMES[0]!.colors, font: 'outfit' })), [name]);
  const keep = () => startFrom({ name, colors: THEMES[0]!.colors }, '', 500), pick = (ad: string) => { keep(); openNext(ad); };
  const go = () => { if (site) { sessionStorage.setItem('site', said); location.href = '/studio#films/site'; } else { keep(); location.href = '/studio'; } };
  const toField = (id: string) => (e: { preventDefault: () => void }) => { e.preventDefault(); document.getElementById(id)?.focus(); };
  const sold = info.packages.filter((p) => !p.from);
  return <main id="main" tabIndex={-1} className="land">
    <section className="first"><h1>Your business, in <span>an ad that looks <em>filmed.</em></span></h1><p className="lead">Type your name or your website. An ad starts playing with your words in it.</p>
      <Ask id="website" value={typed} onChange={(x) => { setTyped(x); setWatch(''); }} onGo={go} /><p className="fine">Free for 7 days. Your films stay in your browser.</p>
      <Moving films={MOVING} onPick={setWatch} onTurn={(by) => setWatch((id) => MOVING[(MOVING.findIndex((f) => f.id === id) + by + MOVING.length) % MOVING.length]!.id)} hold={!!watch} under={watch && <><a className="btn main" href={`/studio#films/real/${watch}`} onClick={() => pick(watch)}>Make this one yours</a><button type="button" className="btn" onClick={() => setWatch('')}>Back to my ad</button></>}>{watch ? <Watch ad={watch} name={EVERY.find((a) => a.id === watch)!.name} /> : <div className="stage" style={{ '--still': `url("${OPENING}")` } as CSSProperties}><RealAd brand={brand} /></div>}</Moving></section>

    <section id="start"><h2>Three ways <em>to start</em></h2><ul className="ways">
      <li><a href="#website" onClick={toField('website')}><Quiet src="/real/light/team.mp4" poster="/real/light/team.webp" /><h3>From your website</h3><p>Paste the address. We write a first ad from your own pictures and words.</p><b>Paste my website</b></a></li>
      <li><a href="#ads"><Tile ad="design-home-tour" /><h3>From your kind of business</h3><p>Pick one of {NICHE_ADS.length} finished edits, then swap in your words, pictures and colors.</p><b>See the {NICHE_ADS.length} edits</b></a></li>
      <li><a href="/studio#films/mine" onClick={keep}><Quiet src="/real/light/solo.mp4" poster="/real/light/solo.webp" /><h3>From your own video</h3><p>Film yourself or bring a clip. Cut the pauses, add captions, show your product.</p><b>Use my video</b></a></li></ul></section>

    <section className="self fresh" id="new"><header><div><h2>New <em>this week</em></h2><p className="lead">The formats people are sharing right now, ready for your pictures and your words.</p></div><a className="btn" href="/studio#films/real">Try one</a></header>
      <ul className="films">{NEW_ADS.map((a) => <li key={a.id}><PlayHere ad={a.id} name={a.name} note={a.use} href={`/studio#films/real/${a.id}`} onMake={() => pick(a.id)} /></li>)}</ul></section>

    <Pick onPick={pick} />

    <section className="self" id="yours"><h2>Or put <em>yourself</em> in it</h2><p className="lead">Film on your phone or laptop. The studio turns it into something people watch to the end.</p>
      <div className="cut"><div className="stage"><CutDemo brand={brand} clip="window-desk-stare" /></div><div><Wave /><dl><div><dt>Cut</dt><dd>Take out the pauses in one press.</dd></div><div><dt>Caption</dt><dd>It listens and writes them. You fix the words.</dd></div><div><dt>Show</dt><dd>Cover any part with your product screen while you talk.</dd></div><div><dt>Speak</dt><dd>Record your voice over any film, or pick a made voice.</dd></div></dl><a className="btn main" href="/studio#films/mine" onClick={keep}>Use my own video</a></div></div></section>

    <section id="steps"><h2 className="small">From a name to a finished film</h2><ol className="steps"><li><b>Type your name</b><p>It lands in the film while you watch.</p></li><li><b>Change the words</b><p>Swap any shot for your own picture or clip.</p></li><li><b>Add your voice</b><p>Record it, or pick a made one.</p></li><li><b>Download it</b><p>Tall, square or wide, up to 4K.</p></li></ol></section>

    <section id="prices"><h2>Free to try. <em>Clear after that.</em></h2><ul className="price">
      <li><h3>The studio</h3><strong>$0</strong><small>for 7 days</small><p>Every design, captions, voice and downloads. Videos and pictures say “Made with GetFilmdesk” in small letters.</p><a className="btn" href="/studio" onClick={keep}>Open the studio</a></li>
{sold.filter((p) => p.ads).map((p) => <li key={p.id} className={p.ads > 1 ? 'on' : ''}><h3>{p.name}</h3><strong>{cost(p)}</strong><small>one price, paid once</small><p>{p.about} {p.studio > 60 ? `The studio stays open for ${studioTime(p.studio).toLowerCase()}, without our mark.` : `Comes with ${studioTime(p.studio).toLowerCase()} in the studio, without our mark.`}</p><a className={`btn ${p.ads > 1 ? 'main' : ''}`} href={`#create-${p.id}`}>{p.ads > 1 ? 'Get two videos' : 'Get one video'}</a></li>)}</ul>
      <div className="all"><p><b>One video and the Business pack both open everything in the studio.</b> Nothing is held back for a bigger plan.</p><ul>{([[EVERY.length, 'finished ads', '#ads'], [TEMPLATES.length, 'video templates', '/video-templates'], [CARDS.length, 'slides, posts and memes', '#memes'], [WAY_ADS.length, 'effects', '/video-effects'], [STYLE_IDS.length, 'caption styles', '/video-captions']] as const).map(([n, what, to]) => <li key={what}><a href={to}><strong>{n}</strong>{what}</a></li>)}</ul></div>
      <p className="fine">Want a film with its own story? {sold.filter((p) => !p.ads).map((p) => `${p.name} is ${cost(p)}`).join(', ')}.{' '}<a href="#create">See every film</a></p></section>

    <section id="more"><h2 className="small">Also in the studio</h2><ul className="more"><li><a href="#memes"><b>Memes</b><span>Pick a layout, change the words</span></a></li><li><a href="#playbooks"><b>Playbooks</b><span>{words(PLAYBOOKS.length)} plans for what to post, and when</span></a></li><li><a href="#openings"><b>Openings</b><span>Seven first lines borrowed from X</span></a></li><li><a href="/studio#films/clips" onClick={keep}><b>Clips</b><span>One long video into many short ones</span></a></li></ul>
      <nav className="trades" aria-label="Ideas by kind of business"><b>Shot lists and examples for</b>{TRADE_LINKS.map(([to, n]) => <a key={to} href={to}>{n}</a>)}</nav></section>

    <section id="questions" className="asked"><h2 className="small">Questions people ask</h2><div>{FAQ.map(([q, a], i) => <details key={q} open={i === 1}><summary>{q}</summary><p>{a}</p></details>)}</div></section>

    <section className="last"><h2 className="large">{name || 'Your name'} <em>goes here.</em></h2><Ask id="again" value={typed} onChange={setTyped} onGo={go} /><p className="fine">Something bigger in mind? <a href="#contact">Tell us</a> or <a href="https://plugmysite.com/book?source=filmdesk">book a call</a>.</p></section></main>;
}
