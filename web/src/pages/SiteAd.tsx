import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import { presetOf } from '../../../src/core/presets.ts';
import { NicheLooks } from '../Niche.tsx';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { MOST, type SiteAdAsk, type SiteDraft, siteFilm, star, WEAR } from '../../../src/core/sitead.ts';
import { style as styleOf, styled } from '../../../src/core/styles.ts';
import { type Asset, type Brand, call, type Film, file, go, type Saved, useAction, useData } from '../api.ts';
import { readable } from '../photo.ts';
import { Player } from '../Preview.tsx';
import { Button, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';

type Pic = { asset: Saved<Asset>; wide: boolean; alt: string; /** What the page calls this picture. */ near?: string; /** Has nothing behind it, so it is not picked for you. */ cut?: boolean };
type Shot = { picture: string; text: string; whole: boolean };
type Work = Omit<SiteDraft, 'pictures' | 'logos'> & { pics: Pic[]; logo: string; /** A dark logo with nothing behind it cannot be seen on a dark ending. */ darkLogo: boolean; /** Saved for this ad only, so they go again when they are not used. */ added: string[] };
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
  if (brand === undefined) return <Page title="Website to ad"><Waiting error={bad} /></Page>;
  return <Start brand={brand} />;
}

function Start({ brand }: { brand: Brand | null }) {
  const [url, setUrl] = useState(() => sessionStorage.getItem('site') ?? brand?.website ?? ''), [work, setWork] = useState<Work>(), [note, setNote] = useState(''), { busy, error, run } = useAction(), begun = useRef(false);
  const drop = async (ids: string[]) => { await Promise.all(ids.map((id) => call(`/assets/${id}`, 'DELETE').catch(() => null))); };
  const read = () => run('read', async () => {
    sessionStorage.removeItem('site'); setNote('Reading the page');
    try {
      const had = new Set((await call<Saved<Asset>[]>('/assets')).map((a) => a.id)), { pictures, logos, ...d } = await call<SiteDraft>('/site/read', 'POST', { url: url.trim() });
      setNote('Getting the pictures');
      const mine: string[] = [], keep = (a: Saved<Asset>) => { if (!had.has(a.id)) mine.push(a.id); return a; };
      const got = await some(pictures, async (p) => { const asset = keep(await save(p.url)), { w, h, screen, cut } = await look(asset.id); return { asset, alt: p.alt, near: p.near, share: p.share, cut, wide: screen && !cut && w / h > 0.8, small: Math.min(w, h) }; });
      const mark = (await some(logos.slice(0, 3), async (u) => { const a = keep(await save(u)), l = await look(a.id); return { id: a.id, dark: l.dark && l.cut }; }))[0], darkLogo = !!mark?.dark, logo = mark?.id ?? '';
      // Tiny pictures look soft on a phone, and the picture made for shared links often has words on it already.
      const rank = (p: (typeof got)[number]) => (p.small >= 600 ? 0 : 1) + (p.share ? 2 : 0) + (p.cut ? 4 : 0), pics = got.filter((p) => p.small >= 300).sort((a, b) => rank(a) - rank(b)), used = new Set([logo, ...pics.map((p) => p.asset.id)]);
      await drop(mine.filter((id) => !used.has(id))); setWork({ ...d, pics, logo, darkLogo, added: mine.filter((id) => used.has(id)) });
    } finally { setNote(''); }
  });
  useEffect(() => { if (begun.current) return; begun.current = true; if (sessionStorage.getItem('site')) void read(); }, []);
  if (work) return <Maker key={work.website} work={work} saved={brand} onBack={() => { void drop(work.added); setWork(undefined); }} drop={drop} />;
  return <Page title="Website to ad" lead="Type your website. We build a first ad from its own pictures and words, and you check everything before it is made.">
    <form className="inline" onSubmit={(e) => { e.preventDefault(); void read(); }}><Field label="Your website" hint="Use a site you own or have permission to use."><input required value={url} maxLength={500} placeholder="yourbusiness.com" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setUrl(e.target.value)} /></Field><Button kind="main" type="submit" busy={busy === 'read'}>{busy === 'read' ? 'Reading' : 'Get my ad'}</Button></form>
    {note && <p className="note" role="status">{note}</p>}<Problem>{error}</Problem>
    <p className="dim">No footage and no website yet? <a href="#films/real">Start from our filmed clips</a></p>
  </Page>;
}

function Maker({ work, saved, onBack, drop }: { work: Work; saved: Brand | null; onBack: () => void; drop: (ids: string[]) => Promise<void> }) {
  const [pics, setPics] = useState(work.pics), [added, setAdded] = useState(work.added), [name, setName] = useState(work.name), [style, setStyle] = useState<NonNullable<SiteAdAsk['style']>>(presetOf(work.niche).look as NonNullable<SiteAdAsk['style']>), [niche, setNiche] = useState(work.niche), [tint, setTint] = useState(work.colors.length ? '' : presetOf(work.niche).accent);
  // Only the page itself says what a picture shows. One without a name gets a general line or stays quiet, because the wrong product's name would be untrue.
  const [shots, setShots] = useState<Shot[]>(() => work.pics.filter((p, _, all) => !p.cut || all.every((x) => x.cut)).slice(0, 4).map((p, i) => ({ picture: p.asset.id, whole: p.wide, text: star((i ? p.near || (i === 1 ? work.openings.slice(1).find((o) => !o.startsWith('Meet ')) ?? work.lines[0] : '') : work.openings[0]) ?? '') })));
  const [offer, setOffer] = useState(() => { const o = work.offers.find((x) => /\bfree\b|% off/i.test(x)); return o ? star(o) : ''; }), [end, setEnd] = useState(() => star(work.ends[0]!)), [logo, setLogo] = useState(work.logo), [main, setMain] = useState(work.colors[0] ?? '#15181c'), [accent, setAccent] = useState(work.colors[1] ?? work.colors[0] ?? '#ffcf33');
  const [ok, setOk] = useState(false), [keep, setKeep] = useState(false), [at, setAt] = useState(0), { busy, error, run } = useAction();
  // A saved business keeps its own look until someone asks to replace it.
  const own = !saved || keep, brand = useMemo(() => { const base = Shape.parse(own ? { ...(saved ?? {}), name: name.trim() || 'Your business', logo } : saved); return own ? { ...base, colors: { ...base.colors, primary: main, accent } } : base; }, [saved, own, name, logo, main, accent]);
  const ask = { name: name.trim() || 'Your business', website: work.website, shots, offer, end, niche, style, accent: tint, logo: own ? logo : '', ending: own && logo && work.darkLogo ? 'light' as const : 'dark' as const, ...(own ? { colors: brand.colors } : {}), keep };
  const film = useMemo<Film | null>(() => (shots.length ? siteFilm({ ...ask, confirmed: true }) : null), [name, shots, offer, end, niche, style, tint]);
  const put = (i: number, x: Partial<Shot>) => { setShots(shots.map((s, n) => (n === i ? { ...s, ...x } : s))); setAt(i); };
  const toggle = (p: Pic) => { const i = shots.findIndex((s) => s.picture === p.asset.id); if (i >= 0) { setShots(shots.filter((_, n) => n !== i)); setAt(0); return; } if (shots.length >= MOST) return; const said = new Set(shots.map((s) => s.text.replaceAll('*', ''))), line = p.near && !said.has(p.near) ? p.near : ''; setShots([...shots, { picture: p.asset.id, whole: p.wide, text: line && star(line) }]); setAt(shots.length); };
  const move = (i: number) => { const l = [...shots]; [l[i - 1], l[i]] = [l[i]!, l[i - 1]!]; setShots(l); setAt(i - 1); };
  const add = (files: File[]) => run('add', async () => { for (const f of files.slice(0, 8)) { const r = await readable(f), asset = await call<Saved<Asset>>(`/assets?name=${encodeURIComponent(r.name)}`, 'POST', r as Blob), p = { asset, wide: false, alt: '' }; setPics((l) => [...l, p]); setAdded((l) => [...l, asset.id]); setShots((l) => (l.length < MOST ? [...l, { picture: asset.id, text: '', whole: false }] : l)); } });
  const make = () => run('make', async () => { const f = await call<Saved<Film>>('/site/ad', 'POST', { ...ask, name: name.trim(), confirmed: ok }), used = new Set([logo, ...shots.map((s) => s.picture)]); await drop(added.filter((id) => !used.has(id) || (id === logo && !own))); go(`films/${f.id}`); });
  /** Words found on the page, one tap away. The stars go in by themselves. */
  const Found = ({ list, on, set }: { list: string[]; on: string; set: (t: string) => void }) => (list.length ? <div className="found">{list.map((t) => <button key={t} type="button" aria-pressed={on.replaceAll('*', '') === t} onClick={() => set(star(t))}>{t}</button>)}</div> : null);
  const shot = Math.min(at, shots.length - 1);
  return <Page title={`An ad for ${name.trim() || 'your business'}`} lead="These words and pictures come from the website. Check each one, because the page may be out of date." action={<Button onClick={onBack}>Use another website</Button>}>
    <div className="editor real site">
      <section className="left">{film ? <Player key={shots.length} film={film} brand={styled(brand, film)} format={format('reel')} assets={pics.map((p) => p.asset)} scene={Math.min(at, film.scenes.length - 1)} onScene={setAt} /> : <p className="note">Pick a picture to see your ad.</p>}</section>
      <form className="right" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        <Field label="Business name"><input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <fieldset className="shots"><legend>Pictures</legend><p className="dim">{pics.length ? `Tap to add or remove. Pick up to ${MOST}.` : <>We could not get any pictures from that page. Add your own, or <a href="#films/real">start from our filmed clips</a>.</>}</p>
          {pics.length > 0 && <div className="pool">{pics.map((p, n) => { const i = shots.findIndex((s) => s.picture === p.asset.id); return <button key={p.asset.id} type="button" aria-pressed={i >= 0} aria-label={p.alt || `Picture ${n + 1}`} disabled={i < 0 && shots.length >= MOST} onClick={() => toggle(p)}><img src={src(p.asset.id)} alt="" />{i >= 0 && <b>{i + 1}</b>}</button>; })}</div>}
          <label className="btn plain">{busy === 'add' ? 'Adding them' : 'Add my own pictures'}<input type="file" multiple className="hide" aria-label="Add my own pictures" accept="image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void add(f); }} /></label></fieldset>
        {shots.length > 0 && <fieldset className="shots"><legend>Words</legend><p className="dim">Put *stars* around the words to highlight. Leave a line empty to let the picture speak. Tap a picture to see words from your page.</p>
          <ol>{shots.map((s, i) => <li key={s.picture}><button type="button" className="shotpic" aria-label={`Show picture ${i + 1}`} aria-pressed={at === i} onClick={() => setAt(i)}><img src={src(s.picture)} alt="" /></button><div><b>{i ? `Picture ${i + 1}` : 'Opening'}</b><input aria-label={i ? `Words for picture ${i + 1}` : 'Opening line'} maxLength={80} value={s.text} placeholder="No words" onFocus={() => setAt(i)} onChange={(e) => put(i, { text: e.target.value })} />
            {i === shot && <Found list={i ? [...new Set([pics.find((p) => p.asset.id === s.picture)?.near ?? '', ...work.lines.slice(0, 7)])].filter(Boolean) : work.openings} on={s.text} set={(text) => put(i, { text })} />}
            <div className="acts"><label className="check"><input type="checkbox" checked={s.whole} onChange={(e) => put(i, { whole: e.target.checked })} /> Show the whole picture</label>{i > 0 && <Button kind="quiet" onClick={() => move(i)}>Move earlier</Button>}</div></div></li>)}</ol></fieldset>}
        <Field label="Offer" hint="Optional. Only use an offer or price that is right today."><input maxLength={100} value={offer} onFocus={() => setAt(shots.length)} onChange={(e) => setOffer(e.target.value)} /></Field><Found list={work.offers} on={offer} set={setOffer} />
        <Field label="Last line" hint={`Your name and ${work.address} show under it.`}><input maxLength={80} value={end} onFocus={() => setAt(99)} onChange={(e) => setEnd(e.target.value)} /></Field><Found list={[...new Set([...work.ends, presetOf(niche).end.replaceAll('*', '')])]} on={end} set={setEnd} />
        {film && <NicheLooks scene={film.scenes.find((s) => s.visual === 'footage' && s.headline) ?? film.scenes[0]!} brand={brand} format={format('reel')} assets={pics.map((p) => p.asset)} near={work.niche} picked={style === presetOf(niche).look ? niche : ''} onPick={(p) => { setNiche(p.id); setStyle(p.look as typeof style); setTint(p.accent); }} />}
        <details><summary>Change the lettering</summary><Pick label="Lettering" options={WEAR.map((id) => ({ id, name: styleOf(id).name }))} value={style} onChange={setStyle} /></details>
        {saved && <label className="check"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> Replace my saved name, colors and logo with the ones from this website</label>}
        {own && <fieldset className="colors"><legend>Colors</legend><label><input type="color" value={main} onChange={(e) => setMain(e.target.value)} />Main</label><label><input type="color" value={tint || accent} onChange={(e) => { setAccent(e.target.value); setTint(''); }} />Highlight</label>{logo && <span className="logo-pick"><img src={src(logo)} alt="The logo we found" /><Button kind="quiet" onClick={() => setLogo('')}>Leave out the logo</Button></span>}</fieldset>}
        <label className="check"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} /> I may use these pictures, and the words are true today.</label>
        <Problem>{error}</Problem>
        <Button kind="main" type="submit" busy={!!busy} disabled={!shots.length}>{busy === 'make' ? 'Making it' : 'Make this ad'}</Button>
        <p className="dim">Next you can add a voice, change the timing and download it.</p>
      </form>
    </div>
  </Page>;
}
