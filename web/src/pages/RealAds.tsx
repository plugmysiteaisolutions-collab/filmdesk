import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import { adOf, endLine, lastSaid, type Line, LETTERING, lineSaid, linesFor, realAd, sayFor, scriptOf } from '../../../src/core/realads.ts';
import { CARD, cutsOf, fitTo, halve, isExtra, LENGTHS, MOST, near, newKey, type Row, stretch, TINY, trim, turnAt } from '../../../src/core/length.ts';
import { CLIP } from '../../../src/core/pace.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { templateOf } from '../../../src/core/talk.ts';
import { structure } from '../../../src/core/structures.ts';
import { styled } from '../../../src/core/styles.ts';
import { presetFor } from '../../../src/core/presets.ts';
import { NicheLooks } from '../Niche.tsx';
import { DesignPick, GraphicWords, NICHE_ADS, TrickPick } from '../Graphic.tsx';
import { AdStrip } from '../Strip.tsx';
import { type Block, Timeline } from '../Timeline.tsx';
import { OWN } from '../../../src/core/voice.ts';
import { type Asset, type Brand, call, type Film, file, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { CLIPS, clipUrl } from '../Filmed.tsx';
import { LETTERS } from '../Look.tsx';
import { openNext } from '../make/draft.ts';
import { MEDIA, readable } from '../photo.ts';
import { Pictures, Player, stillOf } from '../Preview.tsx';
import { type Stage, VoicePicker } from '../Voice.tsx';
import { Button, Page, Pick, Problem, Waiting } from '../ui.tsx';

const clipOf = (id: string) => clipUrl(id) || file(`/assets/${encodeURIComponent(id)}`), STAND_IN = Object.fromEntries(CLIPS.map((s) => [s.id, s.id]));

/** The group of designs to open first, for a kind of business or its group. */
const DESIGN_FOR: Record<string, string> = { 'Startups and tech': 'Tech and SaaS', 'Homes and cars': 'Local business', 'Care and advice': 'Coaches and experts', 'Food, shops and leisure': 'Local business', 'shop-online': 'Online shops', retail: 'Online shops', creator: 'Creators and podcasts', 'real-estate': 'Real estate', fitness: 'Health and fitness' };

/** The film stays in place, and these open one part of the page next to it. */
const PARTS = [['ads', 'Ads'], ['words', 'Words'], ['look', 'Look'], ['voice', 'Voice'], ['pics', 'Pictures']] as const;

/** Finished ads cut from real footage. Pick one, pick a script and a typeface, change the words, and it becomes a film in the studio. */
export function RealAdsPage({ start = '' }: { /** The ad in the address, from a page outside the studio. */ start?: string }) {
  // Kept for this visit, and taken out of the address, so a reload after picking another one does not bring this one back.
  useState(() => { if (start) sessionStorage.setItem('ad', start); }); useEffect(() => { sessionStorage.removeItem('ad-next'); if (start) history.replaceState(null, '', '#films/real'); }, [start]);
  const { data: brand, error: bad } = useData<Brand | null>('/brand');
  if (brand === undefined) return <Page title="Real footage ad"><Waiting error={bad} /></Page>;
  return <Maker key={brand?.name ?? ''} brand={brand ?? Shape.parse({ name: 'Your business' })} ready={!!brand} />;
}

/** Someone's own video keeps its length up to here when it is added. */
const LONG_FILE = 60;

/** The shots of an ad with a script's words on them, as it was made. */
const rowsFor = (ad: ReturnType<typeof adOf>, s: ReturnType<typeof scriptOf>, brand: Brand): Row[] => { const lines = linesFor(s, brand), say = sayFor(s, lines, endLine(s, brand), brand); return cutsOf(ad).map((c, pos) => ({ ...c, line: lines[pos]!, say: say[pos]!, pos })); };
const byeFor = (s: ReturnType<typeof scriptOf>, brand: Brand) => sayFor(s, linesFor(s, brand), endLine(s, brand), brand).at(-1)!;

/** What the timeline can go back to. */
type Step = { of: string; rows: Row[]; spare: Row[]; mine: Record<string, Saved<Asset>>; runs: Record<string, number>; end: Line; bye: string };
/** How long a video is, in seconds. 0 for a picture, or when this browser can't tell. */
const lengthOf = (f: File) => new Promise<number>((done) => { if (!f.type.startsWith('video/')) return done(0); const v = document.createElement('video'), url = URL.createObjectURL(f), end = (n: number) => { URL.revokeObjectURL(url); done(n); }; v.preload = 'metadata'; v.onloadedmetadata = () => end(Number.isFinite(v.duration) ? Math.floor(v.duration * 10) / 10 : 0); v.onerror = () => end(0); setTimeout(() => end(0), 8000); v.src = url; });

/** Changes someone made in this visit, so they are still there after setting up a business or looking at another page. */
let left: (Omit<Step, 'of' | 'end' | 'bye'> & { ad: string; id: string; name: string; design: string; style: Film['style']; niche: string; tint: string; product: { asset: Saved<Asset>; text: string } | undefined; /** The last card, when it is not the one the script brings. */ end?: Line; bye?: string; /** What the film is called, when it is not named after the edit. */ title?: string }) | null = null;
/** Opens the ad page with an edit made somewhere else. */
export function handOver(edit: NonNullable<typeof left>) { left = edit; sessionStorage.setItem('ad', edit.ad); }

function Maker({ brand, ready }: { brand: Brand; ready: boolean }) {
  const [adId, setAd] = useState(() => adOf(sessionStorage.getItem('ad') ?? NICHE_ADS.find((a) => a.look!.niche === presetFor(brand).id)?.id ?? NICHE_ADS[0]!.id).id), ad = adOf(adId), first = ad.scripts[0]!, [id, setId] = useState(first.id), [rows, setRows] = useState<Row[]>(() => rowsFor(ad, first, brand)), [spare, setSpare] = useState<Row[]>([]), [want, setWant] = useState(0), [gap, setGap] = useState<number | null>(null), [runs, setRuns] = useState<Record<string, number>>({}), [end, setEnd] = useState<Line>(() => endLine(first, brand)), [bye, setBye] = useState(() => byeFor(first, brand)), [narrator, setNarrator] = useState(ad.narrator ?? ''), [voicing, setVoicing] = useState(!!ad.narrator), [stage, setStage] = useState<Stage>({ run: 0 }), [design, setDesign] = useState(ad.design ?? ''), worn = templateOf(design), [style, setStyle] = useState((ad.look ?? ad.way)?.style ?? worn?.look ?? ad.wear ?? LETTERING[0]!.id), [niche, setNiche] = useState(ad.look?.niche ?? ''), [tint, setTint] = useState((ad.look ?? ad.way)?.accent ?? worn?.accent ?? ''), [at, setAt] = useState(0), [product, setProduct] = useState<{ asset: Saved<Asset>; text: string }>(), [mine, setMine] = useState<Record<string, Saved<Asset>>>({}), { busy, error, run } = useAction();
  const [title, setTitle] = useState(() => (left?.ad === adId ? left.title : undefined)), [part, setPart] = useState<(typeof PARTS)[number][0]>('ads'), room = useRef<HTMLDivElement>(null);
  const pick = scriptOf(ad, id), lines = useMemo(() => rows.map((r) => r.line), [rows]), say = useMemo(() => [...rows.map((r) => r.say), bye], [rows, bye]), film = useMemo(() => realAd({ ad: adId, design, script: id, lines, end, style, accent: tint, clips: { ...STAND_IN, ...Object.fromEntries(Object.entries(mine).map(([k, a]) => [k, a.id])) }, own: Object.keys(mine), runs, cuts: rows, product: product && { asset: product.asset.id, text: product.text }, say, narrator }, brand), [adId, design, id, rows, lines, end, style, tint, mine, runs, product, say, narrator, brand]), proof = structure(pick.tale).evidence;
  const own = (key: string) => !!mine[key], total = Math.round(film.scenes.reduce((n, x) => n + x.seconds, 0) * 10) / 10, /** The last card, and the product when there is one. */ rest = total - rows.reduce((n, x) => n + x.seconds, 0);
  const lasts = (seconds: number) => { const cut = fitTo(ad, rows, spare, seconds - rest, own); setWant(seconds); setRows(cut.rows); setSpare(cut.spare); setAt(0); };
  const choose = (next: string, from = ad) => { const s = scriptOf(from, next), e = endLine(s, brand), all = rowsFor(from, s, brand), cut = want ? fitTo(from, all, [], want - rest, own) : { rows: all, spare: [] }; setId(s.id); setRows(cut.rows); setSpare(cut.spare); setEnd(e); setBye(byeFor(s, brand)); setAt(0); };
  /** Another edit keeps the kind of script, when it has one like it. */
  const swap = (next: string) => { const to = adOf(next); setTitle(undefined); setAd(next); sessionStorage.setItem('ad', next); choose(id, to); if (to.look || to.design || to.way || ad.look || ad.way || design) { const t = templateOf(to.design ?? ''); setDesign(to.design ?? ''); setStyle((to.look ?? to.way)?.style ?? t?.look ?? to.wear ?? LETTERING[0]!.id); setNiche(to.look?.niche ?? ''); setTint((to.look ?? to.way)?.accent ?? t?.accent ?? ''); } if (!narrator.startsWith(OWN)) { setNarrator(to.narrator ?? ''); setVoicing(!!to.narrator); } };
  /** Another design on the same edit. The words, pictures and voice stay. */
  const wear = (next: string) => { const t = templateOf(next); setDesign(next); setNiche(t ? '' : ad.look?.niche ?? ''); setStyle(t?.look ?? (ad.look ?? ad.way)?.style ?? ad.wear ?? LETTERING[0]!.id); setTint(t?.accent ?? (ad.look ?? ad.way)?.accent ?? ''); };
  const pickAd = swap;
  // What was changed before comes back, with the business's name where the sample name stood.
  useEffect(() => { const was = left; if (!was || was.ad !== adId) return; const named = (x: string) => (was.name ? x.replaceAll(was.name, brand.name) : x), dress = (all: Row[]) => all.map((x) => ({ ...x, line: { ...x.line, text: named(x.line.text), small: named(x.line.small) }, say: named(x.say) })), s = scriptOf(ad, was.id); setId(s.id); setRows(dress(was.rows)); setSpare(dress(was.spare)); setEnd(was.end ? { text: named(was.end.text), small: named(was.end.small) } : endLine(s, brand)); setBye(was.bye ? named(was.bye) : byeFor(s, brand)); setMine(was.mine); setRuns(was.runs); setDesign(was.design); setStyle(was.style); setNiche(was.niche); setTint(was.tint); setProduct(was.product); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Every change to the shots can be taken back. Changes that follow each other quickly, such as typing or dragging, count as one.
  const saved = useRef({ back: [] as Step[], forward: [] as Step[], last: null as Step | null, time: 0, moving: false }), [, renew] = useState(0);
  useEffect(() => { const h = saved.current, step: Step = { of: `${adId} ${id}`, rows, spare, mine, runs, end, bye }; if (h.moving) h.moving = false; else if (h.last && h.last.of !== step.of) { h.back = []; h.forward = []; } else if (h.last) { if (Date.now() - h.time > 700) h.back = [...h.back.slice(-59), h.last]; h.forward = []; h.time = Date.now(); } h.last = step; const ends = endLine(pick, brand), closed = end.text !== ends.text || end.small !== ends.small; if (h.back.length || h.forward.length) left = { ad: adId, id, name: brand.name, rows, spare, mine, runs, design, style, niche, tint, product, ...(closed ? { end, bye } : {}), ...(title ? { title } : {}) }; else if (left?.ad !== adId) left = null; renew((n) => n + 1); }, [adId, id, rows, spare, mine, runs, end, bye]);
  const travel = (from: 'back' | 'forward', to: 'back' | 'forward') => () => { const h = saved.current, step = h[from].at(-1)!; h[from] = h[from].slice(0, -1); h[to] = [...h[to], h.last!]; h.moving = true; h.time = 0; setRows(step.rows); setSpare(step.spare); setMine(step.mine); setRuns(step.runs); setEnd(step.end); setBye(step.bye); setGap(null); setWant(0); setAt((n) => Math.min(n, step.rows.length)); };
  const turn = turnAt(ad, rows), sceneOf = (i: number) => (product && i > turn ? i + 1 : i);
  const shotAt = at >= film.scenes.length - 1 ? rows.length : product && at > turn ? at - 1 : at;
  // A new part starts at its top, with what is picked in it in view.
  useLayoutEffect(() => {
    const el = room.current!, top = el.getBoundingClientRect().top + scrollY - 62; if (scrollY > top) scrollTo(0, top);
    el.querySelectorAll<HTMLElement>('.right .chips, .right .niches ul').forEach((row) => { const on = row.querySelector<HTMLElement>('label:has(:checked), [aria-pressed=true]'); if (on) row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - 40; });
  }, [part]);
  const show = (f: File) => run('product', async () => { const asset = await add(f); setProduct({ asset, text: product?.text ?? `Meet *${brand.name}.*` }); setAt(turn + 1); });
  const add = async (picked: File) => { const f = await readable(picked);  return call<Saved<Asset>>(`/assets?name=${encodeURIComponent(f.name)}`, 'POST', f as Blob); };
  /** One file goes on the shot it was picked for. Several fill the shots from there on, in the order they were picked. */
  const swapIn = (files: File[], from: number) => run(`shot${from}`, async () => { let next = mine; for (const [k, f] of files.slice(0, rows.length - from).entries()) { const key = rows[from + k]!.key, run = await lengthOf(f); next = { ...next, [key]: await add(f) }; setMine(next); setRuns((all) => ({ ...all, [key]: run })); setRows((all) => all.map((r) => (r.key === key ? { ...r, from: 0 } : r))); } setAt(sceneOf(from)); });
  const putBack = (shot: string, i: number) => { const { [shot]: _, ...rest } = mine; setMine(rest); row(i, { from: 0, seconds: Math.min(stretch(0, CLIP), rows[i]!.seconds) }); setAt(sceneOf(i)); };
  const row = (i: number, x: Partial<Row>) => setRows((all) => all.map((r, n) => (n === i ? { ...r, ...x } : r)));
  const speak = (i: number, text: string) => (i === rows.length ? setBye(text) : row(i, { say: text }));
  /** Changes to the shots themselves. The length is then whatever they add up to. */
  const runOf = (r: Row) => (own(r.key) ? runs[r.key] ?? 0 : r.shot.file ? CLIP : 0);
  const pull = (i: number, side: 'start' | 'end', by: number) => { setRows((all) => all.map((r, n) => (n === i ? trim(r, side, by, runOf(r)) : r))); setWant(0); setAt(sceneOf(i)); }, long = (i: number, by: number) => pull(i, 'end', by);
  const place = (list: Row[], i: number) => { setRows(list); setWant(0); const t = turnAt(ad, list); setAt(product && i > t ? i + 1 : i); };
  const move = (i: number, to: number) => { const list = [...rows]; list.splice(to, 0, ...list.splice(i, 1)); place(list, to); };
  const twice = (i: number) => { const was = rows[i]!, key = newKey(was.shot); lend(was.key, key); place([...rows.slice(0, i + 1), { ...was, key }, ...rows.slice(i + 1)], i + 1); };
  /** A second use of someone's own file. */
  const lend = (from: string, to: string) => { if (!mine[from]) return; setMine({ ...mine, [to]: mine[from]! }); setRuns({ ...runs, [to]: runs[from] ?? 0 }); };
  const split = (i: number, sec: number) => { const was = rows[i]!, key = newKey(was.shot), two = halve(was, sec, runOf(was), key) ?? halve(was, was.seconds / 2, runOf(was), key); if (!two) return; lend(was.key, key); place([...rows.slice(0, i), ...two, ...rows.slice(i + 1)], i + 1); };
  const drop = (i: number) => place(rows.filter((_, n) => n !== i), Math.min(i, rows.length - 2));
  /** New shots go where the plus was pressed. */
  const insert = (fresh: { shot: Row['shot']; file?: Saved<Asset>; run?: number; text?: string }[]) => {
    const i = Math.min(gap ?? rows.length, rows.length), room = fresh.slice(0, MOST - rows.length), before = rows[i - 1]?.pos ?? -1, after = rows[i]?.pos ?? before + 1, news = room.map((x, n): Row => { const line = { text: x.text ?? '', small: '' }; return { key: newKey(x.shot), shot: x.shot, seconds: x.run ? Math.min(LONG_FILE, Math.max(TINY, x.run)) : 3, line, say: lineSaid(line), pos: before + ((after - before) * (n + 1)) / (room.length + 1) }; });
    setMine((m) => ({ ...m, ...Object.fromEntries(news.flatMap((r, n) => (room[n]!.file ? [[r.key, room[n]!.file!]] : []))) })); setRuns((m) => ({ ...m, ...Object.fromEntries(news.flatMap((r, n) => (room[n]!.file ? [[r.key, room[n]!.run ?? 0]] : []))) })); place([...rows.slice(0, i), ...news, ...rows.slice(i)], i); setGap(null);
  };
  const insertFiles = (files: File[]) => run('new', async () => { const got: Parameters<typeof insert>[0] = []; for (const f of files) { const long = await lengthOf(f); got.push({ shot: { id: 'own', file: '', name: 'Your own', seconds: 3 }, file: await add(f), run: long }); } insert(got); });
  /** The voice follows a caption until someone writes the voice line themselves. */
  const follow = (i: number, was: string, now: string) => { const first = pick.say?.[i === rows.length ? ad.shots.length : ad.shots.findIndex((x) => x.id === rows[i]!.key)]; return say[i] === was || say[i] === first?.replace('{name}', brand.name) ? now : say[i]!; };
  const change = (i: number, x: Partial<Line>) => { const line = { ...lines[i]!, ...x }; row(i, { line, ...(x.text !== undefined ? { say: follow(i, lineSaid(lines[i]!), lineSaid(line)) } : {}) }); setAt(sceneOf(i)); };
  const make = (then?: 'save' | 'share') => run(then ?? 'make', async () => {
    const have = await call<Saved<Asset>[]>('/assets'), clips: Record<string, string> = {};
    const uses = new Set(rows.flatMap((x) => x.line.card?.kind === 'photos' ? x.line.pics ?? [] : []));
    // Every shot in the film, and the shots a graphic shows pictures of. A clip that is used twice is stored once.
    for (const { key, shot: s } of [...rows, ...cutsOf(ad).filter((c) => uses.has(c.key) && !rows.some((x) => x.key === c.key))]) {
      if (mine[key]) { clips[key] = mine[key]!.id; continue; } if (!s.file) continue;
      const name = `real-${s.file}`, old = have.find((a) => a.name === name); if (old) { clips[key] = old.id; continue; }
      const r = await fetch(`/real/${s.file}`); if (!r.ok) throw new Error('One of the clips did not load. Check your connection and try again.');
      const kept = await call<Saved<Asset>>(`/assets?name=${name}`, 'POST', await r.blob()); have.push(kept); clips[key] = kept.id;
    }
    const { film: { id: made, updatedAt: _u, ...was } } = await call<Reviewed>('/films', 'POST', { structure: pick.tale, formats: ['reel'], ai: false });
    await call(`/films/${made}`, 'PUT', { ...was, ...realAd({ ad: adId, design, script: id, lines, end, style, accent: tint, clips, own: Object.keys(mine), runs, cuts: rows, product: product && { asset: product.asset.id, text: product.text }, say, narrator }, brand), ...(title ? { title } : {}) });
    // The film's own page makes the video and hands it over.
    if (then) sessionStorage.setItem('take', then);
    go(`films/${made}`);
  });
  const blocks: Block[] = film.scenes.map((x, n) => { const last = n === film.scenes.length - 1, i = last || (product && n === turn + 1) ? null : product && n > turn ? n - 1 : n; if (i === null) return { key: x.id, scene: n, row: null, seconds: x.seconds, name: last ? 'Last card' : 'Your product', words: x.headline.replaceAll('*', ''), color: last ? brand.colors.primary : '#3a3f4a' }; const r = rows[i]!, file = mine[r.key], video = file?.type.startsWith('video/'); return { key: r.key, scene: n, row: i, seconds: r.seconds, name: file ? 'Your own' : r.shot.name, words: r.line.text.replaceAll('*', ''), ...(video ? { video: `${clipOf(file!.id)}#t=${(r.from ?? 0) + 0.1}` } : file ? { still: clipOf(file.id) } : r.shot.file ? { still: stillOf(clipOf(r.shot.id)) } : { color: '#3a3f4a' }) }; });
  const seek = useRef<((to: number) => void) | null>(null), clock = useRef<((second: number) => void) | null>(null);
  return <Page title={ad.name} lead="Pick an ad, then change its words, length, look, voice and pictures.">
    <div className="adroom" data-part={part} ref={room}>
    <AdStrip picked={adId} onPick={pickAd} first={DESIGN_FOR[presetFor(brand).id] ?? DESIGN_FOR[presetFor(brand).group]} />
    <div className="editor real">
      <section className="left"><b className="adname">{title ?? ad.name}</b><label className="howlong">Length<select value={total} onChange={(e) => lasts(Number(e.target.value))}>{[...new Set([...LENGTHS, total])].sort((x, y) => x - y).map((n) => <option key={n} value={n}>{n} seconds</option>)}</select></label><Pictures.Provider value={clipOf}><Player key={adId} run={stage.run} sound={stage.sound} locked={stage.locked} film={stage.scenes ? { ...film, scenes: stage.scenes } : film} brand={styled(brand, film)} format={format('reel')} assets={[...CLIPS, ...Object.values(mine), ...(product ? [product.asset] : [])]} scene={at} onScene={setAt} seekTo={seek} clock={clock} /></Pictures.Provider>{ready ? <div className="under"><Button kind="main" busy={busy === 'save'} disabled={!!busy} onClick={() => void make('save')}>Download</Button><Button busy={busy === 'share'} disabled={!!busy} onClick={() => void make('share')}>Share</Button></div> : <div className="under"><a onClick={() => openNext(ad.id)} className="btn main" href="#home">Add my business</a></div>}</section>
      <div className="parts" role="group" aria-label="What to change">{PARTS.map(([k, name]) => <button key={k} type="button" aria-pressed={k === part} onClick={() => setPart(k)}>{name}</button>)}</div>
      <form className="right" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        <div className="part ads"><Pick label="Script" options={ad.scripts} value={id} onChange={(x) => choose(x)} />
        <p className="dim">{pick.use} {proof}</p><p className="dim">Paying to show it? <a href="#ads">Make a set of ads for one offer</a> and see which brings customers.</p></div>
        <div className="part look"><DesignPick value={design} onPick={wear} />
        <Pick label="Lettering" options={niche || worn ? [...LETTERS, { id: worn?.look ?? style, name: worn ? 'From the design' : 'From your look' }].filter((x, i, all) => all.findIndex((y) => y.id === x.id) === i) : LETTERS} value={style} onChange={(x) => { setStyle(x); setNiche(''); setTint(x === worn?.look ? worn.accent : ''); }} />
        <Pictures.Provider value={(x) => stillOf(clipOf(x))}><NicheLooks scene={{ ...(film.scenes.find((s) => s.visual === 'footage' && s.headline.includes('*')) ?? film.scenes[0]!), assets: [(rows.find((r) => r.shot.file && r.line.text.includes('*')) ?? rows.find((r) => r.shot.file))?.shot.id ?? ad.shots[0]!.id], seconds: 3 }} brand={brand} format={format('reel')} near={presetFor(brand).id} picked={niche} onPick={(p) => { setNiche(p.id); setStyle(p.look); setTint(p.accent); }} /></Pictures.Provider></div>
        <div className="part voice"><VoicePicker key={adId} film={film} at={at} value={narrator} onChange={(v, mine) => { setNarrator(v); setVoicing(!!v || mine); }} stage={setStage} /></div>
        <div className="part words"><fieldset className="shots"><legend>Your captions</legend><p className="dim">Put *stars* around the words to highlight. Leave a line empty to let the picture speak.{voicing && ' The line with the speaker mark is what the voice says. Write [pause] to keep it quiet.'}</p>
          <ol>{rows.map(({ key, shot: s, seconds }, i) => shotAt === i && <li key={key}><div><b>{i + 1}. {mine[key] ? 'Your own' : s.name}</b>
            <input aria-label={`Caption for shot ${i + 1}`} maxLength={60} value={lines[i]!.text} placeholder="No caption" onFocus={() => setAt(sceneOf(i))} onChange={(e) => change(i, { text: e.target.value })} />
            <input aria-label={`Small text for shot ${i + 1}`} className="small" maxLength={24} value={lines[i]!.small} placeholder="Small text, such as 5:12 PM" onFocus={() => setAt(sceneOf(i))} onChange={(e) => change(i, { small: e.target.value })} />{voicing && <input aria-label={`Voice for shot ${i + 1}`} className="small said" maxLength={120} value={say[i]} onFocus={() => setAt(sceneOf(i))} onChange={(e) => speak(i, e.target.value)} />}
            <div className="secs" role="group" aria-label={`Shot ${i + 1}, length and place`}><span><button type="button" aria-label="Half a second shorter" disabled={seconds <= TINY} onClick={() => long(i, -0.5)}>−</button><output>{seconds} s</output><button type="button" aria-label="Half a second longer" disabled={seconds >= stretch(rows[i]!.from ?? 0, runOf(rows[i]!))} onClick={() => long(i, 0.5)}>+</button></span><Button disabled={i === 0} onClick={() => move(i, i - 1)}>Earlier</Button><Button disabled={i === rows.length - 1} onClick={() => move(i, i + 1)}>Later</Button><Button disabled={rows.length >= MOST} onClick={() => twice(i)}>Copy</Button><Button disabled={rows.length < 2} onClick={() => drop(i)}>Remove</Button></div>
            {(own(key) || s.file) && <><GraphicWords shot={`shot ${i + 1}`} value={lines[i]!.card ?? null} onFocus={() => setAt(sceneOf(i))} onChange={(card) => change(i, { card: card ?? undefined, ...(card?.kind === 'photos' && !lines[i]!.pics ? { pics: rows.filter((x, n) => n !== i && !isExtra(x.key)).slice(0, 3).map((x) => x.key) } : {}) })} />
            <TrickPick label={`Effect on shot ${i + 1}`} value={lines[i]!.trick ?? null} onFocus={() => setAt(sceneOf(i))} onPick={(t) => change(i, { trick: t ?? undefined })} /></>}
            <div className="acts"><label className="btn quiet">{busy === `shot${i}` ? 'Adding it' : mine[key] ? 'Change it' : 'Use my own'}<input type="file" className="hide" aria-label={`Your own picture or video for shot ${i + 1}`} accept={MEDIA} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void swapIn([f], i); }} /></label>{mine[key] && s.file && <Button onClick={() => putBack(key, i)}>Put the clip back</Button>}</div></div></li>)}
            {shotAt === rows.length && <li><div><b>{rows.length + 1}. Last card</b><input aria-label="Last line" maxLength={80} value={end.text} onFocus={() => setAt(film.scenes.length - 1)} onChange={(e) => { const next = { ...end, text: e.target.value }; setBye(follow(rows.length, lastSaid(end), lastSaid(next))); setEnd(next); }} /><input aria-label="Name or website" className="small" maxLength={80} value={end.small} placeholder="Your name or website" onFocus={() => setAt(film.scenes.length - 1)} onChange={(e) => setEnd({ ...end, small: e.target.value })} />{voicing && <input aria-label="Voice for the last card" className="small said" maxLength={160} value={say[rows.length]} onChange={(e) => speak(rows.length, e.target.value)} />}</div></li>}</ol></fieldset></div>
        <div className="part pics"><fieldset className="shots"><legend>Show your product</legend><p className="dim">Optional. Add a screenshot or a screen recording and it plays right after the turn, for four seconds.</p>
          {product && <input aria-label="Caption for your product" maxLength={60} value={product.text} onFocus={() => setAt(turn + 1)} onChange={(e) => { setProduct({ ...product, text: e.target.value }); setAt(turn + 1); }} />}
          <div className="acts"><label className="btn plain">{busy === 'product' ? 'Adding it' : product ? 'Change the picture or video' : 'Add a picture or video'}<input type="file" className="hide" aria-label="Add your product" accept={MEDIA} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void show(f); }} /></label>{product && <Button onClick={() => { setProduct(undefined); setAt(0); }}>Leave it out</Button>}</div></fieldset>
          <fieldset className="shots"><legend>Use your own pictures and videos</legend><p className="dim">Pick up to {rows.length} at once and they replace our clips in that order. To change one shot, open Words.</p><div className="acts"><label className="btn plain">{busy === 'shot0' ? 'Adding them' : 'Pick files'}<input type="file" multiple className="hide" aria-label="Pick your own pictures and videos" accept={MEDIA} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void swapIn(f, 0); }} /></label></div></fieldset></div>
        {busy !== 'new' && <Problem>{error}</Problem>}
        {ready ? <Button kind="main" type="submit" busy={!!busy}>{busy === 'make' ? 'Adding the clips' : 'Make this ad'}</Button> : <p className="note">Set up your business first, so the ad carries your name and colors. <a href="#brand">Set it up</a></p>}
        <p className="dim">Next you can change the timing and download it. Only use pictures and videos you have the right to use. The people in our clips are actors. Do not present them as your customers. Clips from <a href="https://coverr.co/license" target="_blank" rel="noreferrer">Coverr</a>, for use inside your ad only.</p>
      </form>
    </div>
      <Timeline blocks={blocks} scene={Math.min(at, blocks.length - 1)} onPick={setAt} seek={seek} clock={clock} onTrim={pull} onMove={move} onSplit={split} onCopy={twice} onRemove={drop} undo={saved.current.back.length ? travel('back', 'forward') : undefined} redo={saved.current.forward.length ? travel('forward', 'back') : undefined} full={rows.length >= MOST} gap={gap} onGap={setGap} adding={<div className="put">
        <div className="acts"><label className="btn main">{busy === 'new' ? 'Adding them' : 'My videos or photos'}<input type="file" multiple className="hide" aria-label="Add your own videos or photos here" accept={MEDIA} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void insertFiles(f); }} /></label><Button onClick={() => insert([{ shot: CARD, text: 'Your words *here*' }])}>Text card</Button><span className="dim">Or tap a clip. It goes {!gap ? 'before shot 1' : gap >= rows.length ? 'before the last card' : `between shot ${gap} and ${gap + 1}`}.</span></div>
        <ul>{near(rows).map((s) => <li key={s.file}><button type="button" onClick={() => insert([{ shot: s }])}><img src={stillOf(clipOf(s.id))} alt="" loading="lazy" /><b>{s.name}</b></button></li>)}</ul></div>} />
    </div>
  </Page>;
}
