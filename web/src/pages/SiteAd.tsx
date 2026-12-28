import { apart } from '../local/whose.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import type { AdPlan, Idea, Part } from '../../../src/core/adideas.ts';
import type { SkinId } from '../../../src/core/inserts.ts';
import { presetOf } from '../../../src/core/presets.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { MOST, type SiteAdAsk, type SiteDraft, siteFilm, star, WEAR } from '../../../src/core/sitead.ts';
import { style as styleOf, styled } from '../../../src/core/styles.ts';
import { type Asset, backend, type Brand, call, type Film, file, go, type Saved, useAction, useData } from '../api.ts';
import { NicheLooks } from '../Niche.tsx';
import { readable } from '../photo.ts';
import { Quiet } from '../Filmed.tsx';
import { Player } from '../Preview.tsx';
import { SiteAsk } from '../SiteAsk.tsx';
import { AD_DAYS, adGate, covered, type Gate, keepTicket, spent, ticketFor } from '../ticket.ts';
import { adBought, offer as prices } from '../trial.ts';
import { Button, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';

type Pic = { asset: Saved<Asset>; /** Where on the website it was. */ url?: string; /** A screenshot, shown whole. */ wide: boolean; /** Wider than it is tall. */ flat?: boolean; alt: string; /** What the page calls this picture. */ near?: string; /** Has nothing behind it, so it is not picked for you. */ cut?: boolean };
type Shot = { key: string; part: Part; picture: string; text: string; voice?: string | undefined; whole: boolean; wide: boolean; big: string; points: string[]; who: string };
type Wear = NonNullable<SiteAdAsk['style']>;
type Work = Omit<SiteDraft, 'logos'> & { pics: Pic[]; logo: string; /** A dark logo with nothing behind it cannot be seen on a dark ending. */ darkLogo: boolean; /** Saved for this ad only, so they go again when they are not used. */ added: string[] };
const src = (id: string) => file(`/assets/${encodeURIComponent(id)}`), save = (url: string) => call<Saved<Asset>>('/site/picture', 'POST', { url });
/** Its size, and whether it is a screenshot (mostly one plain gray, white or black) or a cut-out with nothing behind it. */
const look = async (id: string) => {
  const i = new Image(); i.src = src(id); await i.decode(); const n = 40, c = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d')!; c.drawImage(i, 0, 0, n, n);
  const d = c.getImageData(0, 0, n, n).data, plain = new Map<number, number>(); let clear = 0, light = 0;
  for (let k = 0; k < d.length; k += 4) { if (d[k + 3]! < 200) { clear++; continue; } const v = [d[k]!, d[k + 1]!, d[k + 2]!]; light += (v[0]! + v[1]! + v[2]!) / 3; if (Math.max(...v) - Math.min(...v) < 14) { const s = v[0]! >> 4; plain.set(s, (plain.get(s) ?? 0) + 1); } }
  return { w: i.naturalWidth, h: i.naturalHeight, screen: Math.max(0, ...plain.values()) > n * n * 0.33, cut: clear > n * n * 0.12, dark: light / Math.max(1, n * n - clear) < 90 };
};
/** Runs a few at a time, and leaves out what fails. */
async function some<A, B>(list: A[], run: (x: A) => Promise<B | null>) { const out: Array<B | null> = Array(list.length).fill(null); let at = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (at < list.length) { const i = at++; out[i] = await run(list[i]!).catch(() => null); } })); return out.filter((x) => x !== null) as B[]; }

/** Type a website and get an ad made from its own pictures and words. */
export function SiteAdPage() {
  const { data: brand, error: bad } = useData<Brand | null>('/brand');
  if (brand === undefined) return <Page title="Website to *ad*"><Waiting error={bad} /></Page>;
  return <Start brand={brand} />;
}

/** A drawing of what happens: the pictures of a page go into a film. */
const FromSite = ({ url, busy }: { url: string; busy: boolean }) => <div className={`fromsite${busy ? ' busy' : ''}`} aria-hidden="true">
  <div className="site-win"><p><i /><i /><i /><span>{url.replace(/^https?:\/\//, '') || 'yourbusiness.com'}</span></p><div><b /><b /><u /></div><ul>{['cheer', 'buzz', 'book'].map((x) => <li key={x}><img src={`/real/light/${x}.webp`} alt="" /></li>)}</ul></div>
  <div className="site-film"><Quiet src="/films/light/niche/shop.mp4" poster="/films/light/niche/shop.webp" now /></div></div>;

function Start({ brand }: { brand: Brand | null }) {
  const [url, setUrl] = useState(() => sessionStorage.getItem('site') ?? localStorage.getItem(apart('filmdesk.site')) ?? brand?.website ?? ''), [work, setWork] = useState<Work>(), [note, setNote] = useState(''), { busy, error, run } = useAction(), begun = useRef(false);
  const drop = async (ids: string[]) => { await Promise.all(ids.map((id) => call(`/assets/${id}`, 'DELETE').catch(() => null))); };
  const read = () => run('read', async () => {
    sessionStorage.removeItem('site'); try { localStorage.setItem(apart('filmdesk.site'), url.trim()); } catch { /* Storage is off. */ } setNote('Reading your website: what you sell, who it is for, and what you can prove');
    try {
      const had = new Set((await call<Saved<Asset>[]>('/assets')).map((a) => a.id)), { logos, ...d } = await call<SiteDraft>('/site/read', 'POST', { url: url.trim() });
      setNote('Getting the pictures');
      const mine: string[] = [], keep = (a: Saved<Asset>) => { if (!had.has(a.id)) mine.push(a.id); return a; };
      const got = await some(d.pictures, async (p) => { const asset = keep(await save(p.url)), { w, h, screen, cut } = await look(asset.id); return { asset, url: p.url, flat: w / h > 1.05, alt: p.alt, near: p.near, share: p.share, cut, wide: screen && !cut && w / h > 0.8, small: Math.min(w, h) }; });
      const mark = (await some(logos.slice(0, 3), async (u) => { const a = keep(await save(u)), l = await look(a.id); return { id: a.id, dark: l.dark && l.cut }; }))[0], darkLogo = !!mark?.dark, logo = mark?.id ?? '';
      // Tiny pictures look soft on a phone, and the picture made for shared links often has words on it already.
      const rank = (p: (typeof got)[number]) => (p.small >= 600 ? 0 : 1) + (p.share ? 2 : 0) + (p.cut ? 4 : 0), pics = got.filter((p) => p.small >= 300).sort((a, b) => rank(a) - rank(b)), used = new Set([logo, ...pics.map((p) => p.asset.id)]);
      await drop(mine.filter((id) => !used.has(id))); setWork({ ...d, pics, logo, darkLogo, added: mine.filter((id) => used.has(id)) });
    } finally { setNote(''); }
  });
  useEffect(() => { if (begun.current) return; begun.current = true; if (sessionStorage.getItem('site') || (ticketFor('') && localStorage.getItem(apart('filmdesk.site')))) void read(); }, []);
  if (work) return <Maker key={work.website} work={work} saved={brand} onBack={() => { void drop(work.added); setWork(undefined); }} drop={drop} />;
  const steps = [['We read it', 'What you sell, who buys it and what you can prove, from your own pages.'], ['You pick the ad', 'Your own pictures and words, cut to music. Change any line or picture.'], ['It gets made', 'Every size for every app, as a file you download and post.']] as const;
  return <Page title="Your website, turned into *an ad*" lead="Type the address. Use a site you own or have permission to use." side={<FromSite url={url} busy={busy === 'read'} />} under={<><SiteAsk first={url} busy={busy === 'read'} onType={setUrl} onGo={() => void read()} />{note && <p className="note reading-now" role="status">{note}</p>}<Problem>{error}</Problem></>}>
    <ol className="three">{steps.map(([name, text]) => <li key={name}><b>{name}</b><p>{text}</p></li>)}</ol>
    <p className="dim">No website yet? <a href="#films/real">Start from our filmed clips</a> or <a href="#films/mine">bring your own video</a>.</p>
  </Page>;
}

const LOOK: { id: SkinId; name: string }[] = [{ id: 'brand', name: 'Your colors' }, { id: 'canvas', name: 'Clean white' }, { id: 'glass', name: 'Dark glass' }, { id: 'cream', name: 'Warm serif' }, { id: 'block', name: 'Loud' }, { id: 'neon', name: 'Glow' }, { id: 'dots', name: 'Dark dots' }, { id: 'blueprint', name: 'Blueprint' }, { id: 'cobalt', name: 'Cobalt' }, { id: 'peach', name: 'Peach' }, { id: 'torn', name: 'Paper' }, { id: 'retro', name: 'Old desktop' }, { id: 'pink', name: 'Pink' }];
const CARDS: { id: Exclude<Part, 'picture' | 'offer'>; name: string }[] = [{ id: 'question', name: 'Big words' }, { id: 'number', name: 'A number' }, { id: 'list', name: 'A list' }, { id: 'versus', name: 'Old way, this way' }, { id: 'quote', name: 'A review' }];
let made = 0;
const shot = (x: Partial<Shot>): Shot => ({ key: `s${++made}`, part: 'picture', picture: '', text: '', whole: false, wide: false, big: '', points: [], who: '', ...x });
const withPic = (p: Pic) => ({ picture: p.asset.id, whole: p.wide, wide: !!p.flat });
/** A small copy of a picture, so the AI can see what it shows. */
const small = async (id: string) => {
  const i = new Image(); i.src = src(id); await i.decode(); const k = Math.min(1, 320 / Math.max(i.naturalWidth, i.naturalHeight)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(i.naturalWidth * k)), height: Math.max(1, Math.round(i.naturalHeight * k)) }), g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); let out = ''; for (const q of [0.6, 0.4, 0.2]) { out = c.toDataURL('image/jpeg', q); if (out.length < 20_000) break; } return out.length < 40_000 ? out : '';
};
/** The scenes of an idea. One whose picture could not be loaded keeps its words. */
const shotsOf = (idea: Idea, pic: (n: number) => Pic | undefined): Shot[] => idea.scenes.flatMap((s) => { const p = s.picture === null ? undefined : pic(s.picture), voice = s.voice || undefined; return s.part !== 'picture' ? [shot({ part: s.part, text: s.line, voice, big: s.big, points: s.points, who: s.who })] : p ? [shot({ ...withPic(p), text: s.line, voice })] : s.line ? [shot({ part: 'question', text: s.line, voice })] : []; }).slice(0, MOST);

function Maker({ work, saved, onBack, drop }: { work: Work; saved: Brand | null; onBack: () => void; drop: (ids: string[]) => Promise<void> }) {
  const [pics, setPics] = useState(work.pics), [added, setAdded] = useState(work.added), [name, setName] = useState(work.name), [plan, setPlan] = useState<AdPlan>(), [chosen, setChosen] = useState(0), sent = useRef<Pic[]>([]);
  const ideas = plan?.ideas ?? work.ideas, picOf = (n: number) => (plan ? sent.current[n] : pics.find((p) => p.url === work.pictures[n]?.url));
  const start = () => { const first = work.ideas[0], list = first ? shotsOf(first, (n) => work.pics.find((p) => p.url === work.pictures[n]?.url)) : []; return list.length ? list : [...work.pics.slice(0, 4).map((p, i) => shot({ ...withPic(p), text: i ? '' : star(work.openings[0] ?? '') })), ...(work.pics.length ? [] : [shot({ part: 'question', text: star(work.openings[0] ?? '') })])]; };
  const [shots, setShots] = useState<Shot[]>(start), [skin, setSkin] = useState<SkinId>(work.ideas[0]?.skin ?? 'brand');
  // The kind of business sets the lettering on pictures, the highlight and the music. Colors found on the website win over its highlight.
  const [niche, setNiche] = useState(work.niche), [wear, setWear] = useState(presetOf(work.niche).look as Wear), [tint, setTint] = useState(work.colors.length ? '' : presetOf(work.niche).accent);
  const [offer, setOffer] = useState(() => { const o = work.offers.find((x) => /\bfree\b|% off/i.test(x)); return o ? star(o) : ''; }), [end, setEnd] = useState(work.ends[0]!), [logo, setLogo] = useState(work.logo), [main, setMain] = useState(work.colors[0] ?? '#15181c'), [accent, setAccent] = useState(work.colors[1] ?? work.colors[0] ?? '#ffcf33');
  const [style, setStyle] = useState<'depth' | 'flat'>('depth'), [ok, setOk] = useState(false), [keep, setKeep] = useState(false), [at, setAt] = useState(0), [wish, setWish] = useState(''), { busy, error, run } = useAction();
  // On our own site each payment makes one website's ad. A studio on the owner's computer sells nothing.
  const [sale, setSale] = useState<{ price: string; url: string } | null>(), [gate, setGate] = useState<Gate>(() => (!backend.live || covered(work.website) ? 'open' : 'unknown')), [code, setCode] = useState(''), locked = gate !== 'open';
  useEffect(() => { if (!backend.live) return; void prices().then((o) => setSale(o.ad ?? null)); void adGate(work.website).then(setGate); }, []);
  // A saved business keeps its own look until someone asks to replace it.
  const own = !saved || keep, brand = useMemo(() => { const base = Shape.parse(own ? { ...(saved ?? {}), name: name.trim() || 'Your business', logo } : saved); return own ? { ...base, colors: { ...base.colors, primary: main, accent } } : base; }, [saved, own, name, logo, main, accent]);
  const ask: SiteAdAsk = { name: name.trim() || 'Your business', website: work.website, shots: shots.map(({ key: _, voice, ...s }) => ({ ...s, points: s.points.filter(Boolean), ...(voice === undefined ? {} : { voice }) })), offer, end, look: style, skin, niche, style: wear, accent: tint, logo: own ? logo : '', ending: own && logo && work.darkLogo ? 'light' : 'dark', ...(own ? { colors: brand.colors } : {}), keep, confirmed: true };
  const film = useMemo<Film | null>(() => { try { return shots.length ? siteFilm(ask) : null; } catch { return null; } }, [name, shots, offer, end, style, skin, niche, wear, tint, logo, own]);
  const sample = film?.scenes.find((s) => s.visual === 'footage' && s.headline);
  const put = (i: number, x: Partial<Shot>) => { setShots(shots.map((s, n) => (n === i ? { ...s, ...x } : s))); setAt(i); }, say = (i: number, text: string) => put(i, { text, voice: undefined });
  const pick = (n: number, from = ideas, find = picOf) => { const idea = from[n]!; setChosen(n); setShots(shotsOf(idea, find)); setSkin(idea.skin); if (idea.end) setEnd(idea.end); setAt(0); };
  const toggle = (p: Pic) => { const i = shots.findIndex((s) => s.picture === p.asset.id); if (i >= 0) { setShots(shots.filter((_, n) => n !== i)); setAt(0); return; } if (shots.length >= MOST) return; const said = new Set(shots.map((s) => s.text.replaceAll('*', ''))), line = p.near && !said.has(p.near) ? p.near : ''; setShots([...shots, shot({ ...withPic(p), text: line && star(line) })]); setAt(shots.length); };
  const move = (i: number) => { const l = [...shots]; [l[i - 1], l[i]] = [l[i]!, l[i - 1]!]; setShots(l); setAt(i - 1); }, remove = (i: number) => { setShots(shots.filter((_, n) => n !== i)); setAt(Math.max(0, i - 1)); };
  const add = (files: File[]) => run('add', async () => { for (const f of files.slice(0, 8)) { const r = await readable(f), asset = await call<Saved<Asset>>(`/assets?name=${encodeURIComponent(r.name)}`, 'POST', r as Blob), l = await look(asset.id), p: Pic = { asset, wide: false, flat: l.w / l.h > 1.05, alt: '' }; setPics((x) => [...x, p]); setAdded((x) => [...x, asset.id]); setShots((x) => (x.length < MOST ? [...x, shot(withPic(p))] : x)); } });
  const write = () => run('write', async () => {
    const list = pics.slice(0, 8), images = await Promise.all(list.map((p) => small(p.asset.id).catch(() => ''))), d = await call<AdPlan>('/site/ideas', 'POST', { name: name.trim() || work.name, website: work.website, words: work.words.slice(0, 26_000), wish, pictures: list.map((p, i) => ({ about: (p.near || p.alt).slice(0, 160), image: images[i] })) });
    const end = spent(work.website); if (end) adBought(end); setGate('open'); sent.current = list; setPlan(d); pick(0, d.ideas, (n) => list[n]); scrollTo({ top: 0, behavior: 'smooth' });
  });
  const make = () => run('make', async () => { if (locked) throw new Error('Get this ad first, then make it.'); const f = await call<Saved<Film>>('/site/ad', 'POST', { ...ask, name: name.trim(), confirmed: ok }), used = new Set([logo, ...shots.map((s) => s.picture)]); await drop(added.filter((id) => !used.has(id) || (id === logo && !own))); go(`films/${f.id}`); });
  /** Words found on the page, one tap away. The stars go in by themselves. */
  const Found = ({ list, on, set }: { list: string[]; on: string; set: (t: string) => void }) => (list.length ? <div className="found">{list.map((t) => <button key={t} type="button" aria-pressed={on.replaceAll('*', '') === t} onClick={() => set(star(t))}>{t}</button>)}</div> : null);
  const now = Math.min(at, shots.length - 1), r = plan?.reading, facts: [string, string[]][] = r ? [['What it sells', [r.sells]], ['Who buys it', [r.who]], ['Their problem', [r.problem]], ['What they get', [r.promise]], ['How it talks', [r.tone]], ['What it can prove', r.proof], ['Would make it stronger', r.missing]] : [['Says it does', [work.openings.find((o) => !o.startsWith('Meet ')) ?? '']], ['Can prove', work.proof.slice(0, 4)], ['Customers say', work.quotes.slice(0, 1).map((q) => `“${q.text}”`)], ['Offers', work.offers.slice(0, 3)], ['Asks people to', work.ends.slice(0, 1)]], shown = facts.map(([k, v]) => [k, v.filter(Boolean)] as const).filter(([, v]) => v.length);
  const lines = [...work.lines.slice(0, 7)];
  return <Page title={`An ad for ${name.trim() || 'your business'}`} lead={plan ? 'Three different ads, written from your own website. Pick one, change anything, then make it.' : 'A first draft from the words and pictures on your website.'} action={<Button onClick={onBack}>Use another website</Button>}>
    <div className={`editor real site${locked ? ' unpaid' : ''}`}>
      <section className="left">{film ? <Player key={`${chosen}-${shots.length}-${plan ? 1 : 0}`} film={film} brand={styled(brand, film)} format={format('reel')} assets={pics.map((p) => p.asset)} scene={Math.min(at, film.scenes.length - 1)} onScene={setAt} /> : <p className="note">Pick a picture to see your ad.</p>}</section>
      <form className="right" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        {shown.length > 0 && <section className="reading"><h2>{r ? 'How we read your business' : 'What we found on your website'}</h2><dl>{shown.map(([k, v]) => <div key={k}><dt>{k}</dt>{v.map((x) => <dd key={x}>{x}</dd>)}</div>)}</dl></section>}
        {!plan && <section className="think">{locked && sale && !sale.url && !ticketFor(work.website) ? <><h2>Want this one finished for you?</h2><p>For <b>{sale.price}, paid once</b>, a person on our team makes your video from this website, with your words, pictures and colors. You also get two weeks in the studio.</p>
          <div className="acts"><a className="btn main" href="/#create-ad">Get my video for {sale.price}</a></div>
          <details><summary>I have a code</summary><div className="inline"><Field label="Your code"><input value={code} maxLength={260} placeholder="AD-" autoComplete="off" spellCheck={false} onChange={(e) => setCode(e.target.value)} /></Field><Button busy={busy === 'write'} disabled={!!busy || !code.trim()} onClick={() => { keepTicket(code); void write(); }}>Use it</Button></div></details><Problem>{busy ? '' : error}</Problem></> : <><h2>Have AI write it properly</h2><p>It reads up to four pages of your website, looks at your pictures, works out who buys from you and why, then writes three different ads with a voiceover for each.</p>
          {locked && !sale ? <p>{sale === undefined ? 'Checking the price.' : 'We could not check the price. Reload the page to try again.'}</p> : locked && sale ? <><p><b>{sale.price}, once.</b> One payment covers this website for {AD_DAYS} days: three ads to choose from, your changes, the finished video in every size, and the whole studio while it lasts.</p>
            <div className="acts">{sale.url && <a className="btn main" href={sale.url}>Get my ad for {sale.price}</a>}</div>
            <div className="inline"><Field label="Already paid?" hint="Paste the code we sent you."><input value={code} maxLength={260} placeholder="AD-" autoComplete="off" spellCheck={false} onChange={(e) => setCode(e.target.value)} /></Field><Button busy={busy === 'write'} disabled={!!busy || !code.trim()} onClick={() => { keepTicket(code); void write(); }}>Use it</Button></div></>
            : <><Field label="Anything it should know?" hint="Optional. For example, push the free trial."><input value={wish} maxLength={300} onChange={(e) => setWish(e.target.value)} /></Field><div className="acts"><Button kind="main" busy={busy === 'write'} disabled={!!busy} onClick={() => void write()}>{busy === 'write' ? 'Reading and writing, about a minute' : 'Write three ads'}</Button></div></>}
          {locked && ticketFor(work.website) && <div className="acts"><Button kind="main" busy={busy === 'write'} disabled={!!busy} onClick={() => void write()}>{busy === 'write' ? 'Reading and writing, about a minute' : 'Your payment came through. Write three ads'}</Button></div>}<Problem>{busy ? '' : error}</Problem></>}</section>}
        {ideas.length > 1 && <fieldset className="ideas"><legend>{plan ? 'Three ideas' : 'First drafts'}</legend>{ideas.map((x, n) => <button key={x.name + n} type="button" aria-pressed={chosen === n} onClick={() => pick(n)}><b>{x.name}</b><span>{x.why}</span></button>)}</fieldset>}
        <Pick label="How it moves" options={[{ id: 'depth', name: '3D, with a moving camera' }, { id: 'flat', name: 'Simple, words over pictures' }]} value={style} onChange={setStyle} />
        {style === 'flat' && <fieldset className="shots"><legend>Cards</legend><div className="found">{LOOK.map((l) => <button key={l.id} type="button" aria-pressed={skin === l.id} onClick={() => setSkin(l.id)}>{l.name}</button>)}</div></fieldset>}
        {sample && <NicheLooks scene={{ ...sample, items: [] }} brand={brand} format={format('reel')} assets={pics.map((p) => p.asset)} near={work.niche} picked={wear === presetOf(niche).look ? niche : ''} onPick={(p) => { setNiche(p.id); setWear(p.look as Wear); setTint(p.accent); }} />}
        {sample && <details><summary>Change the lettering on pictures</summary><Pick label="Lettering" options={WEAR.map((id) => ({ id, name: styleOf(id).name }))} value={wear} onChange={setWear} /></details>}
        {shots.length > 0 && <fieldset className="shots"><legend>Scenes</legend><p className="dim">Put *stars* around the words to highlight.</p>
          <ol>{shots.map((s, i) => { const label = s.part === 'picture' ? 'Picture' : CARDS.find((c) => c.id === s.part)?.name ?? 'Card', n = `scene ${i + 1}`; return <li key={s.key}><button type="button" className={`shotpic${s.picture ? '' : ' words'}`} aria-label={`Show ${n}`} aria-pressed={at === i} onClick={() => setAt(i)}>{s.picture ? <img src={src(s.picture)} alt="" /> : <span>{s.big || label}</span>}</button><div><b>{i + 1}. {label}</b>
            {(s.part === 'number' || s.part === 'versus') && <input aria-label={s.part === 'number' ? `The number in ${n}` : `The old way in ${n}`} maxLength={s.part === 'number' ? 12 : 48} value={s.big} placeholder={s.part === 'number' ? '500+' : 'The old way'} onFocus={() => setAt(i)} onChange={(e) => put(i, { big: e.target.value })} />}
            <input aria-label={i ? `Words for ${n}` : 'Opening line'} maxLength={140} value={s.text} placeholder="No words" onFocus={() => setAt(i)} onChange={(e) => say(i, e.target.value)} />
            {s.part === 'list' && [0, 1, 2, 3].map((k) => <input key={k} aria-label={`Item ${k + 1} in ${n}`} maxLength={48} value={s.points[k] ?? ''} placeholder={`Item ${k + 1}`} onFocus={() => setAt(i)} onChange={(e) => put(i, { points: [0, 1, 2, 3].map((q) => (q === k ? e.target.value : s.points[q] ?? '')) })} />)}
            {s.part === 'quote' && <input aria-label={`Who said it in ${n}`} maxLength={60} value={s.who} placeholder="Who said it" onFocus={() => setAt(i)} onChange={(e) => put(i, { who: e.target.value })} />}
            {i === now && <>{s.part === 'quote' ? <p className="dim">Use a customer’s real words, exactly as they wrote them.</p> : s.part !== 'list' && <Found list={i ? [...new Set([pics.find((p) => p.asset.id === s.picture)?.near ?? '', ...lines])].filter(Boolean) : work.openings} on={s.text} set={(text) => say(i, text)} />}
              <Field label="The voice says"><input maxLength={260} value={s.voice ?? s.text.replaceAll('*', '')} onChange={(e) => put(i, { voice: e.target.value })} /></Field></>}
            <div className="acts">{s.part === 'picture' && <label className="check"><input type="checkbox" checked={s.whole} onChange={(e) => put(i, { whole: e.target.checked })} /> Show the whole picture</label>}{i > 0 && <Button kind="quiet" onClick={() => move(i)}>Move earlier</Button>}{shots.length > 1 && <Button kind="quiet" onClick={() => remove(i)}>Remove</Button>}</div></div></li>; })}</ol>
          {shots.length < MOST && <div className="found" role="group" aria-label="Add a scene">{CARDS.map((c) => <button key={c.id} type="button" onClick={() => { const fact = work.quotes[0]; setShots([...shots, shot({ part: c.id, ...(c.id === 'quote' && fact ? { text: star(fact.text), who: fact.who } : c.id === 'list' ? { text: 'What you *get*', points: lines.slice(0, 3).map((x) => x.slice(0, 48)) } : {}) })]); setAt(shots.length); }}>+ {c.name}</button>)}</div>}</fieldset>}
        <fieldset className="shots"><legend>Pictures</legend><p className="dim">{pics.length ? 'Tap to add or remove.' : <>We could not get any pictures from that page. Add your own, or <a href="#films/real">start from our filmed clips</a>.</>}</p>
          {pics.length > 0 && <div className="pool">{pics.map((p, n) => { const i = shots.findIndex((s) => s.picture === p.asset.id); return <button key={p.asset.id} type="button" aria-pressed={i >= 0} aria-label={p.alt || `Picture ${n + 1}`} disabled={i < 0 && shots.length >= MOST} onClick={() => toggle(p)}><img src={src(p.asset.id)} alt="" />{i >= 0 && <b>{i + 1}</b>}</button>; })}</div>}
          <label className="btn plain">{busy === 'add' ? 'Adding them' : 'Add my own pictures'}<input type="file" multiple className="hide" aria-label="Add my own pictures" accept="image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void add(f); }} /></label></fieldset>
        <Field label="Offer" hint="Optional. Only use an offer or price that is right today."><input maxLength={100} value={offer} onFocus={() => setAt(shots.length)} onChange={(e) => setOffer(e.target.value)} /></Field><Found list={work.offers} on={offer} set={setOffer} />
        <Field label="Button" hint={`${work.address} shows under it.`}><input maxLength={80} value={end} onFocus={() => setAt(99)} onChange={(e) => setEnd(e.target.value)} /></Field>
        <Field label="Business name"><input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {saved && <label className="check"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> Replace my saved name, colors and logo with the ones from this website</label>}
        {own && <fieldset className="colors"><legend>Colors</legend><label><input type="color" value={main} onChange={(e) => setMain(e.target.value)} />Main</label><label><input type="color" value={tint || accent} onChange={(e) => { setAccent(e.target.value); setTint(''); }} />Highlight</label>{logo && <span className="logo-pick"><img src={src(logo)} alt="The logo we found" /><Button kind="quiet" onClick={() => setLogo('')}>Leave out the logo</Button></span>}</fieldset>}
        <label className="check"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /> I may use these pictures, and the words are true today.</label>
        {(plan || error) && <Problem>{error}</Problem>}
        <Button kind="main" type="submit" busy={!!busy} disabled={!film || locked}>{busy === 'make' ? 'Making it' : 'Make this ad'}</Button>
        <p className="dim">{locked ? (sale ? `The preview loses its mark once it is yours.` : 'Making the video is part of the paid ad.') : 'Next you can add the voice, change the timing and download it.'}</p>
      </form>
    </div>
  </Page>;
}
