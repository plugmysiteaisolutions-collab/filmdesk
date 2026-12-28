import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import { adOf, endLine, lastSaid, type Line, LETTERING, lineSaid, linesFor, realAd, sayFor, scriptOf } from '../../../src/core/realads.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { templateOf } from '../../../src/core/talk.ts';
import { structure } from '../../../src/core/structures.ts';
import { styled } from '../../../src/core/styles.ts';
import { presetFor } from '../../../src/core/presets.ts';
import { NicheLooks } from '../Niche.tsx';
import { DesignPick, GraphicWords, NICHE_ADS, TrickPick } from '../Graphic.tsx';
import { AdStrip } from '../Strip.tsx';
import { OWN } from '../../../src/core/voice.ts';
import { type Asset, type Brand, call, type Film, file, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { CLIPS, clipUrl, still } from '../Filmed.tsx';
import { LETTERS } from '../Look.tsx';
import { MEDIA, readable } from '../photo.ts';
import { Pictures, Player, stillOf } from '../Preview.tsx';
import { type Stage, VoicePicker } from '../Voice.tsx';
import { Button, Page, Pick, Problem, Waiting } from '../ui.tsx';

const clipOf = (id: string) => clipUrl(id) || file(`/assets/${encodeURIComponent(id)}`), STAND_IN = Object.fromEntries(CLIPS.map((s) => [s.id, s.id]));

/** The group of designs to open first, for a kind of business or its group. */
const DESIGN_FOR: Record<string, string> = { 'Startups and tech': 'Tech and SaaS', 'Homes and cars': 'Local business', 'Care and advice': 'Coaches and experts', 'Food, shops and leisure': 'Local business', 'shop-online': 'Online shops', retail: 'Online shops', creator: 'Creators and podcasts', 'real-estate': 'Real estate', fitness: 'Health and fitness' };

/** On a phone the film stays on top, and these open one part of the page under it. A computer shows every part at once. */
const PARTS = [['ads', 'Ads'], ['words', 'Words'], ['look', 'Look'], ['voice', 'Voice'], ['pics', 'Pictures']] as const;

/** Finished ads cut from real footage. Pick one, pick a script and a typeface, change the words, and it becomes a film in the studio. */
export function RealAdsPage({ start = '' }: { /** The ad in the address, from a page outside the studio. */ start?: string }) {
  // Kept for this visit, and taken out of the address, so a reload after picking another one does not bring this one back.
  useState(() => { if (start) sessionStorage.setItem('ad', start); }); useEffect(() => { sessionStorage.removeItem('ad-next'); if (start) history.replaceState(null, '', '#films/real'); }, [start]);
  const { data: brand, error: bad } = useData<Brand | null>('/brand');
  if (brand === undefined) return <Page title="Real footage ad"><Waiting error={bad} /></Page>;
  return <Maker key={brand?.name ?? ''} brand={brand ?? Shape.parse({ name: 'Your business' })} ready={!!brand} />;
}

function Maker({ brand, ready }: { brand: Brand; ready: boolean }) {
  const [adId, setAd] = useState(() => adOf(sessionStorage.getItem('ad') ?? NICHE_ADS.find((a) => a.look!.niche === presetFor(brand).id)?.id ?? NICHE_ADS[0]!.id).id), ad = adOf(adId), first = ad.scripts[0]!, [id, setId] = useState(first.id), [lines, setLines] = useState<Line[]>(() => linesFor(first, brand)), [end, setEnd] = useState<Line>(() => endLine(first, brand)), [say, setSay] = useState<string[]>(() => sayFor(first, linesFor(first, brand), endLine(first, brand), brand)), [narrator, setNarrator] = useState(ad.narrator ?? ''), [voicing, setVoicing] = useState(!!ad.narrator), [stage, setStage] = useState<Stage>({ run: 0 }), [design, setDesign] = useState(ad.design ?? ''), worn = templateOf(design), [style, setStyle] = useState((ad.look ?? ad.way)?.style ?? worn?.look ?? LETTERING[0]!.id), [niche, setNiche] = useState(ad.look?.niche ?? ''), [tint, setTint] = useState((ad.look ?? ad.way)?.accent ?? worn?.accent ?? ''), [at, setAt] = useState(0), [product, setProduct] = useState<{ asset: Saved<Asset>; text: string }>(), [mine, setMine] = useState<Record<string, Saved<Asset>>>({}), { busy, error, run } = useAction();
  const [part, setPart] = useState<(typeof PARTS)[number][0]>('ads'), room = useRef<HTMLDivElement>(null);
  const pick = scriptOf(ad, id), film = useMemo(() => realAd({ ad: adId, design, script: id, lines, end, style, accent: tint, clips: { ...STAND_IN, ...Object.fromEntries(Object.entries(mine).map(([k, a]) => [k, a.id])) }, own: Object.keys(mine), product: product && { asset: product.asset.id, text: product.text }, say, narrator }, brand), [adId, design, id, lines, end, style, tint, mine, product, say, narrator, brand]), proof = structure(pick.tale).evidence;
  const choose = (next: string, from = ad) => { const s = scriptOf(from, next); setId(s.id); const l = linesFor(s, brand), e = endLine(s, brand); setLines(l); setEnd(e); setSay(sayFor(s, l, e, brand)); setAt(0); };
  /** Another edit keeps the kind of script, when it has one like it. */
  const swap = (next: string) => { const to = adOf(next); setAd(next); sessionStorage.setItem('ad', next); choose(id, to); if (to.look || to.design || to.way || ad.look || ad.way || design) { const t = templateOf(to.design ?? ''); setDesign(to.design ?? ''); setStyle((to.look ?? to.way)?.style ?? t?.look ?? LETTERING[0]!.id); setNiche(to.look?.niche ?? ''); setTint((to.look ?? to.way)?.accent ?? t?.accent ?? ''); } if (!narrator.startsWith(OWN)) { setNarrator(to.narrator ?? ''); setVoicing(!!to.narrator); } };
  /** Another design on the same edit. The words, pictures and voice stay. */
  const wear = (next: string) => { const t = templateOf(next); setDesign(next); setNiche(t ? '' : ad.look?.niche ?? ''); setStyle(t?.look ?? (ad.look ?? ad.way)?.style ?? LETTERING[0]!.id); setTint(t?.accent ?? (ad.look ?? ad.way)?.accent ?? ''); };
  /** The page stays where it is when the film is in view, so someone can keep tapping along the row. */
  const pickAd = (x: string) => { swap(x); requestAnimationFrame(() => { const el = document.querySelector('.editor.real .player'); if (el && el.getBoundingClientRect().top > innerHeight * 0.7) el.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' }); }); };
  const turn = ad.shots.findIndex((x) => x.id === ad.turn), sceneOf = (i: number) => (product && i > turn ? i + 1 : i);
  const shotAt = at >= film.scenes.length - 1 ? ad.shots.length : product && at > turn ? at - 1 : at;
  // A new part starts at its top, with what is picked in it in view.
  useLayoutEffect(() => {
    const el = room.current!, top = el.getBoundingClientRect().top + scrollY - 62; if (getComputedStyle(el).display === 'grid' && scrollY > top) scrollTo(0, top);
    el.querySelectorAll<HTMLElement>('.right .chips, .right .niches ul').forEach((row) => { const on = row.querySelector<HTMLElement>('label:has(:checked), [aria-pressed=true]'); if (on) row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - 40; });
  }, [part]);
  // The row of shots follows the film.
  useEffect(() => { const row = room.current!.querySelector('.shotrow'), on = row?.querySelector('[aria-pressed=true]'); if (row && on) row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - 90; }, [shotAt, part]);
  const show = (f: File) => run('product', async () => { const asset = await add(f); setProduct({ asset, text: product?.text ?? `Meet *${brand.name}.*` }); setAt(turn + 1); });
  const add = async (picked: File) => { const f = await readable(picked); return call<Saved<Asset>>(`/assets?name=${encodeURIComponent(f.name)}`, 'POST', f as Blob); };
  /** One file goes on the shot it was picked for. Several fill the shots from there on, in the order they were picked. */
  const swapIn = (files: File[], from: number) => run(`shot${from}`, async () => { let next = mine; for (const [k, f] of files.slice(0, ad.shots.length - from).entries()) { next = { ...next, [ad.shots[from + k]!.id]: await add(f) }; setMine(next); } setAt(sceneOf(from)); });
  const putBack = (shot: string, i: number) => { const { [shot]: _, ...rest } = mine; setMine(rest); setAt(sceneOf(i)); };
  const speak = (i: number, text: string) => setSay(say.map((x, n) => (n === i ? text : x)));
  /** The voice follows a caption until someone writes the voice line themselves. */
  const follow = (i: number, was: string, now: string) => { if (say[i] === was || say[i] === pick.say?.[i]?.replace('{name}', brand.name)) speak(i, now); };
  const change = (i: number, x: Partial<Line>) => { if (x.text !== undefined) follow(i, lineSaid(lines[i]!), lineSaid({ ...lines[i]!, ...x })); setLines(lines.map((l, n) => (n === i ? { ...l, ...x } : l))); setAt(sceneOf(i)); };
  const make = (then?: 'save' | 'share') => run(then ?? 'make', async () => {
    const have = await call<Saved<Asset>[]>('/assets'), clips: Record<string, string> = {};
    for (const s of ad.shots) {
      if (mine[s.id]) { clips[s.id] = mine[s.id]!.id; continue; }
      const name = `real-${s.file}`, old = have.find((a) => a.name === name); if (old) { clips[s.id] = old.id; continue; }
      const r = await fetch(`/real/${s.file}`); if (!r.ok) throw new Error('One of the clips did not load. Check your connection and try again.');
      clips[s.id] = (await call<Saved<Asset>>(`/assets?name=${name}`, 'POST', await r.blob())).id;
    }
    const { film: { id: made, updatedAt: _u, ...was } } = await call<Reviewed>('/films', 'POST', { structure: pick.tale, formats: ['reel'], ai: false });
    await call(`/films/${made}`, 'PUT', { ...was, ...realAd({ ad: adId, design, script: id, lines, end, style, accent: tint, clips, own: Object.keys(mine), product: product && { asset: product.asset.id, text: product.text }, say, narrator }, brand) });
    // The film's own page makes the video and hands it over.
    if (then) sessionStorage.setItem('take', then);
    go(`films/${made}`);
  });
  return <Page title={ad.name} lead="Tap any ad in the row and it opens below. Then change the words, pictures, videos and voice.">
    <div className="adroom" data-part={part} ref={room}>
    <AdStrip picked={adId} onPick={pickAd} first={DESIGN_FOR[presetFor(brand).id] ?? DESIGN_FOR[presetFor(brand).group]} />
    <div className="editor real">
      <section className="left"><b className="adname">{ad.name}</b><Pictures.Provider value={clipOf}><Player key={adId} run={stage.run} sound={stage.sound} locked={stage.locked} film={stage.scenes ? { ...film, scenes: stage.scenes } : film} brand={styled(brand, film)} format={format('reel')} assets={[...CLIPS, ...Object.values(mine), ...(product ? [product.asset] : [])]} scene={at} onScene={setAt} /></Pictures.Provider>{ready ? <div className="under"><Button kind="main" busy={busy === 'save'} disabled={!!busy} onClick={() => void make('save')}>Download</Button><Button busy={busy === 'share'} disabled={!!busy} onClick={() => void make('share')}>Share</Button></div> : <div className="under"><a className="btn main" href="#brand">Add my business</a></div>}
        <div className="parts" role="group" aria-label="What to change">{PARTS.map(([k, name]) => <button key={k} type="button" aria-pressed={k === part} onClick={() => setPart(k)}>{name}</button>)}</div></section>
      <form className="right" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        <div className="part ads"><Pick label="Script" options={ad.scripts} value={id} onChange={(x) => choose(x)} />
        <p className="dim">{pick.use} {proof}</p></div>
        <div className="part look"><DesignPick value={design} onPick={wear} />
        <Pick label="Lettering" options={niche || worn ? [...LETTERS, { id: worn?.look ?? style, name: worn ? 'From the design' : 'From your look' }].filter((x, i, all) => all.findIndex((y) => y.id === x.id) === i) : LETTERS} value={style} onChange={(x) => { setStyle(x); setNiche(''); setTint(x === worn?.look ? worn.accent : ''); }} />
        <Pictures.Provider value={(x) => stillOf(clipOf(x))}><NicheLooks scene={{ ...(film.scenes.find((s) => s.visual === 'footage' && s.headline.includes('*')) ?? film.scenes[0]!), assets: [ad.shots[Math.max(0, lines.findIndex((l) => l.text.includes('*')))]!.id], seconds: 3 }} brand={brand} format={format('reel')} near={presetFor(brand).id} picked={niche} onPick={(p) => { setNiche(p.id); setStyle(p.look); setTint(p.accent); }} /></Pictures.Provider></div>
        <div className="part voice"><VoicePicker key={adId} film={film} at={at} value={narrator} onChange={(v, mine) => { setNarrator(v); setVoicing(!!v || mine); }} stage={setStage} /></div>
        <div className="part words"><fieldset className="shots"><legend>Your captions</legend><p className="dim">Put *stars* around the words to highlight. Leave a line empty to let the picture speak.{voicing && ' The line with the speaker mark is what the voice says. Write [pause] to keep it quiet.'}</p>
          <div className="shotrow">{ad.shots.map((s, i) => <button key={s.id} type="button" aria-label={`Shot ${i + 1}: ${s.name}`} aria-pressed={shotAt === i} onClick={() => setAt(sceneOf(i))}>{mine[s.id]?.type.startsWith('video/') ? <video src={`${clipOf(mine[s.id]!.id)}#t=0.1`} muted playsInline preload="metadata" /> : <img src={mine[s.id] ? clipOf(mine[s.id]!.id) : stillOf(clipOf(s.id))} alt="" />}<i>{i + 1}</i></button>)}<button type="button" aria-label="Last card" aria-pressed={shotAt === ad.shots.length} onClick={() => setAt(film.scenes.length - 1)} style={{ background: brand.colors.primary }}><i>End</i></button></div>
          <div className="acts many"><label className="btn plain">{busy === 'shot0' ? 'Adding them' : 'Use my own pictures and videos'}<input type="file" multiple className="hide" aria-label="Use my own pictures and videos" accept={MEDIA} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void swapIn(f, 0); }} /></label><span className="dim">Pick up to {ad.shots.length} at once, or change one shot at a time.</span></div>
          <ol>{ad.shots.map((s, i) => <li key={s.id} className={shotAt === i ? 'on' : undefined}><button type="button" className="shotpic" aria-label={`Show shot ${i + 1}: ${s.name}`} aria-pressed={at === sceneOf(i)} onClick={() => setAt(sceneOf(i))}>{mine[s.id] && !mine[s.id]!.type.startsWith('video/') ? <img src={clipOf(mine[s.id]!.id)} alt="" /> : mine[s.id] ? <video src={`${clipOf(mine[s.id]!.id)}#t=0.1`} muted playsInline preload="metadata" /> : <img src={stillOf(clipOf(s.id))} alt="" loading="lazy" />}</button><div><b>{i + 1}. {mine[s.id] ? 'Your own' : s.name}</b>
            <input aria-label={`Caption for shot ${i + 1}`} maxLength={60} value={lines[i]!.text} placeholder="No caption" onFocus={() => setAt(sceneOf(i))} onChange={(e) => change(i, { text: e.target.value })} />
            <input aria-label={`Small text for shot ${i + 1}`} className="small" maxLength={24} value={lines[i]!.small} placeholder="Small text, such as 5:12 PM" onFocus={() => setAt(sceneOf(i))} onChange={(e) => change(i, { small: e.target.value })} />{voicing && <input aria-label={`Voice for shot ${i + 1}`} className="small said" maxLength={120} value={say[i]} onFocus={() => setAt(sceneOf(i))} onChange={(e) => speak(i, e.target.value)} />}
            <GraphicWords shot={`shot ${i + 1}`} value={lines[i]!.card ?? null} onFocus={() => setAt(sceneOf(i))} onChange={(card) => change(i, { card: card ?? undefined, ...(card?.kind === 'photos' && !lines[i]!.pics ? { pics: ad.shots.filter((_, n) => n !== i).slice(0, 3).map((x) => x.id) } : {}) })} />
            <TrickPick label={`Effect on shot ${i + 1}`} value={lines[i]!.trick ?? null} onFocus={() => setAt(sceneOf(i))} onPick={(t) => change(i, { trick: t ?? undefined })} />
            <div className="acts"><label className="btn quiet">{busy === `shot${i}` ? 'Adding it' : mine[s.id] ? 'Change it' : 'Use my own'}<input type="file" className="hide" aria-label={`Your own picture or video for shot ${i + 1}`} accept={MEDIA} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void swapIn([f], i); }} /></label>{mine[s.id] && <Button onClick={() => putBack(s.id, i)}>Put the clip back</Button>}</div></div></li>)}
            <li className={shotAt === ad.shots.length ? 'on' : undefined}><span className="shotpic" style={{ background: brand.colors.primary }} /><div><b>{ad.shots.length + 1}. Last card</b><input aria-label="Last line" maxLength={80} value={end.text} onFocus={() => setAt(film.scenes.length - 1)} onChange={(e) => { const next = { ...end, text: e.target.value }; follow(ad.shots.length, lastSaid(end), lastSaid(next)); setEnd(next); }} /><input aria-label="Name or website" className="small" maxLength={80} value={end.small} placeholder="Your name or website" onFocus={() => setAt(film.scenes.length - 1)} onChange={(e) => setEnd({ ...end, small: e.target.value })} />{voicing && <input aria-label="Voice for the last card" className="small said" maxLength={160} value={say[ad.shots.length]} onChange={(e) => speak(ad.shots.length, e.target.value)} />}</div></li></ol></fieldset></div>
        <div className="part pics"><fieldset className="shots"><legend>Show your product</legend><p className="dim">Optional. Add a screenshot or a screen recording and it plays right after the turn, for four seconds.</p>
          {product && <input aria-label="Caption for your product" maxLength={60} value={product.text} onFocus={() => setAt(turn + 1)} onChange={(e) => { setProduct({ ...product, text: e.target.value }); setAt(turn + 1); }} />}
          <div className="acts"><label className="btn plain">{busy === 'product' ? 'Adding it' : product ? 'Change the picture or video' : 'Add a picture or video'}<input type="file" className="hide" aria-label="Add your product" accept={MEDIA} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void show(f); }} /></label>{product && <Button onClick={() => { setProduct(undefined); setAt(0); }}>Leave it out</Button>}</div></fieldset>
          <fieldset className="shots onlyphone"><legend>Use your own pictures and videos</legend><p className="dim">Pick up to {ad.shots.length} at once and they replace our clips in that order. To change one shot, open Words.</p><div className="acts"><label className="btn plain">{busy === 'shot0' ? 'Adding them' : 'Pick from my phone'}<input type="file" multiple className="hide" aria-label="Pick pictures and videos from my phone" accept={MEDIA} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void swapIn(f, 0); }} /></label></div></fieldset></div>
        <Problem>{error}</Problem>
        {ready ? <Button kind="main" type="submit" busy={!!busy}>{busy === 'make' ? 'Adding the clips' : 'Make this ad'}</Button> : <p className="note">Set up your business first, so the ad carries your name and colors. <a href="#brand">Set it up</a></p>}
        <p className="dim">Next you can change the timing and download it. Only use pictures and videos you have the right to use. The people in our clips are actors. Do not present them as your customers. Clips from <a href="https://coverr.co/license" target="_blank" rel="noreferrer">Coverr</a>, for use inside your ad only.</p>
      </form>
    </div></div>
  </Page>;
}
