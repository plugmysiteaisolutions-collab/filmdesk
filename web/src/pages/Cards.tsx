import { onPhone, PostIt } from '../Share.tsx';
import { memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { access, needAccess } from '../trial.ts';
import { Card, cardNotes, draftCard, FRESH, SIZES, type Template, template, TONES } from '../../../src/core/cards.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { CARD_CSS, cardHtml, fitCard } from '../../../src/render/card.ts';
import { MOVE, MOVES, type Move, moveOf, mover } from '../../../src/render/cardmove.ts';
import { type Asset, type Brand, call, CHANNELS, file, go, iso, type Options, type Post, type Saved, useAction, useData } from '../api.ts';
import { Pictures } from '../Preview.tsx';
import { FillWords } from '../Suggest.tsx';
import { Photo } from '../../../src/core/picture.ts';
import { prepared } from '../picture.ts';
import { PhotoPanel, TextPanel, DragWords } from './CardTools.tsx';
import { Button, copy, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';

export const CardStyles = () => <style>{CARD_CSS}</style>;
/** A card drawn at its real size and scaled down to the space it has. */
export const CardView = memo(function CardView({ card, brand, label }: { card: Card; brand: Brand; label?: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), [w, setW] = useState(0), src = useContext(Pictures), size = SIZES[card.size];
  // Turned, flipped and colored copies are made once and reused while other things change.
  const p = card.photo, ids = [card.asset, card.asset2].filter(Boolean), edited = p.turn || p.flip || p.bright || p.contrast || p.color || p.warmth || p.shadows || p.vignette, key = edited ? JSON.stringify([ids, p]) : '', [ready, setReady] = useState<{ key: string; urls: Record<string, string> }>({ key: '', urls: {} });
  useEffect(() => { if (!key) return; let live = true; const wait = setTimeout(() => void Promise.all(ids.map(async (id) => [id, await prepared(src(id), p, 1200)] as const)).then((all) => { if (live) setReady({ key, urls: Object.fromEntries(all) }); }, () => {}), 90); return () => { live = false; clearTimeout(wait); }; }, [key, src]);
  const html = useMemo(() => cardHtml(card, brand, (id) => (edited && ready.urls[id]) || src(id)), [card, brand, src, ready]);
  useLayoutEffect(() => { const el = box.current!, o = new ResizeObserver(() => setW(el.clientWidth)); o.observe(el); setW(el.clientWidth); return () => o.disconnect(); }, []);
  useLayoutEffect(() => { const el = inner.current!; el.innerHTML = html; fitCard(el); let live = true; void document.fonts.ready.then(() => { if (live) fitCard(el); }); return () => { live = false; }; }, [html]);
  return <div ref={box} className="frame cardview" role="img" aria-label={label ?? `Preview: ${card.lines.filter(Boolean).join('. ').replaceAll('*', '')}`} style={{ aspectRatio: `${size.w} / ${size.h}` }}><div ref={inner} aria-hidden="true" style={{ width: size.w, height: size.h, transform: `scale(${w / size.w})`, transformOrigin: '0 0' }} /></div>;
});
/** The same picture, moving. It plays again and again until it is taken away. */
function MovingCard({ card, brand, how }: { card: Card; brand: Brand; how: Move }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), src = useContext(Pictures), size = SIZES[card.size];
  useEffect(() => { const el = inner.current!; let frame = 0, live = true;
    el.style.transform = `scale(${box.current!.clientWidth / size.w})`; el.innerHTML = cardHtml(card, brand, src);
    void document.fonts.ready.then(() => { if (!live) return; fitCard(el); const move = mover(el, moveOf(card, brand, how)), start = performance.now(), step = (now: number) => { move((Math.max(0, now - start) / 1000) % (MOVE + 0.8)); frame = requestAnimationFrame(step); }; step(start); });
    return () => { live = false; cancelAnimationFrame(frame); }; }, [card, brand, src, how]);
  return <div ref={box} className="frame cardview" role="img" aria-label="Your picture, moving" style={{ aspectRatio: `${size.w} / ${size.h}` }}><div ref={inner} aria-hidden="true" style={{ width: size.w, height: size.h, transformOrigin: '0 0' }} /></div>;
}
const NOBODY = Shape.parse({ name: 'Your business' });
/** The picture as a PNG file, drawn in this browser. */
export async function cardPng(card: Card, brand: Brand, url: (id: string) => string): Promise<Blob> {
  // Someone looking around may take pictures with our mark on them. The front page offers that too.
  if (import.meta.env.MODE === 'live' && !access().again) needAccess();
  const { Painter, toBlob } = await import('../local/raster.ts'), { w, h } = SIZES[card.size], pictures = new Map(await Promise.all([card.asset, card.asset2].filter(Boolean).map(async (id) => [id, await prepared(url(id), card.photo, 2800)] as const))), p = new Painter(w, h), c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  try { await p.show(cardHtml(card, brand, (id) => pictures.get(id) ?? ''), CARD_CSS, fitCard); await p.paint(c.getContext('2d')!); if (import.meta.env.MODE === 'live') { const m = await import('../local/mark.ts'); if (await m.needMark()) (await m.marker(c.width, c.height, 0, template(card.template).kind === 'ad'))(c.getContext('2d')!); } return await toBlob(c, 'image/png'); } finally { p.close(); }
}
export function saveAs(b: Blob, name: string) { const a = document.createElement('a'), url = URL.createObjectURL(b); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30_000); }

const KIND: Record<Template['kind'], string> = { ad: 'Ads people stop for', meme: 'Memes', post: 'Posts that get saved and shared' }, LATER = 'Your changes from before are here. Save to keep them.';
const Shelf = ({ list, brand }: { list: Template[]; brand: Brand }) => <ul className="shelf">{list.map((t) => <li key={t.id}><a href={`#cards/new-${t.id}`}><CardView card={draftCard(t.id, brand)} brand={brand} label={`Example of ${t.name}`} /><b>{t.name}</b><span className="dim">{t.use}</span></a></li>)}</ul>;
export function CardsPage({ options }: { options: Options }) {
  const { data, error } = useData<Saved<Card>[]>('/cards'), { data: own } = useData<Brand | null>('/brand'), brand = own ?? NOBODY, [picked, setKind] = useState(() => sessionStorage.getItem('cards.kind') ?? 'all'), kind = picked === 'mine' && !data?.length ? 'all' : picked;
  if (!data || own === undefined) return <Page title="Posts and *memes*"><Waiting error={error} /></Page>;
  const list = options.templates.filter((t) => kind === 'all' || t.kind === kind), kinds = ['ad', 'meme', 'post'] as const;
  return <Page title="Posts and *memes*" lead="Pick a layout and change the words. Download it as a picture or a short video. Everything is drawn here, so there is no film still or celebrity photo to license."><CardStyles />
    <div className="ntabs tabs" role="group" aria-label="Kind of post">{([['all', 'Everything'], ...kinds.map((k) => [k, KIND[k]] as const), ...(data.length ? [['mine', 'Yours'] as const] : [])] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); sessionStorage.setItem('cards.kind', k); }}>{n} <small>{k === 'mine' ? data.length : k === 'all' ? options.templates.length : options.templates.filter((t) => t.kind === k).length}</small></button>)}</div>
    {(kind === 'mine' || (kind === 'all' && data.length > 0)) && <section><h2>Yours</h2><ul className="shelf">{(kind === 'all' ? data.slice(0, 5) : data).map((c) => <li key={c.id}><a href={`#cards/${c.id}`}><CardView card={c} brand={brand} /><b>{c.lines[0]?.replaceAll('*', '') || template(c.template).name}</b><span className="dim">{template(c.template).name}</span></a></li>)}</ul></section>}
    {kind === 'all' && <section className="newnow"><header><div><h2 className="big">New <em>this week</em></h2><p>The pictures people are sharing right now.</p></div></header><Shelf list={FRESH.flatMap((id) => options.templates.filter((t) => t.id === id))} brand={brand} /></section>}
    {kinds.map((k) => { const some = list.filter((t) => t.kind === k && !(kind === 'all' && FRESH.includes(t.id))); return some.length > 0 && <section key={k}><h2>{KIND[k]}</h2><Shelf list={some} brand={brand} /></section>; })}</Page>;
}

/** Changes that are not saved yet, kept for this visit so that going back or trying another layout loses nothing. */
const rough = { get: (id: string) => { try { const x = sessionStorage.getItem(`card.${id}`); return x ? Card.parse(JSON.parse(x)) : undefined; } catch { return undefined; } }, set: (id: string, c: Card) => { try { sessionStorage.setItem(`card.${id}`, JSON.stringify(c)); } catch { /* Kept on this page only. */ } }, drop: (id: string) => { try { sessionStorage.removeItem(`card.${id}`); } catch { /* Nothing was kept. */ } } };

/** The other layouts of the same kind, one press away. */
function Others({ now, options, brand }: { now: Template; options: Options; brand: Brand }) {
  const row = useRef<HTMLUListElement>(null), list = options.templates.filter((t) => t.kind === now.kind), i = list.findIndex((t) => t.id === now.id), go2 = (n: number) => `#cards/new-${list[(i + n + list.length) % list.length]!.id}`;
  useLayoutEffect(() => { const r = row.current!, on = r.children[i] as HTMLElement | undefined; if (on) r.scrollLeft = on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2; }, [i]);
  return <section className="others"><header><h2>{KIND[now.kind]} <small>{i + 1} of {list.length}</small></h2><nav aria-label="Other layouts"><a href={go2(-1)} aria-label="Previous layout">←</a><a href={go2(1)} aria-label="Next layout">→</a></nav></header>
    <ul ref={row}>{list.map((t) => <li key={t.id}><a href={`#cards/new-${t.id}`} aria-current={t.id === now.id ? 'true' : undefined}><CardView card={draftCard(t.id, brand)} brand={brand} label={t.name} /><b>{t.name}</b></a></li>)}</ul></section>;
}

export function CardPage({ id, options }: { id: string; options: Options }) {
  const fresh = id.startsWith('new-') ? id.slice(4) : '', [kept, setKept] = useState(fresh ? '' : id), { data: own, error: bad } = useData<Brand | null>('/brand'), list = useData<Saved<Card>[]>('/cards'), assets = useData<Saved<Asset>[]>('/assets'), brand = own ?? NOBODY;
  const [c, set] = useState<Card>(), [saved, setSaved] = useState(''), [plan, setPlan] = useState<{ channel: Post['channel']; date: string }>({ channel: 'x', date: iso() }), { busy, error, run } = useAction(), [moving, setMoving] = useState(false), [how, setHow] = useState<Move>('camera'), [made, setMade] = useState(0), leaving = useRef(new AbortController());
  useEffect(() => { const a = (leaving.current = new AbortController()); return () => a.abort(); }, []);
  useEffect(() => { if (c || own === undefined || !list.data) return; const mine = rough.get(id); if (mine) setSaved(LATER); if (fresh) set(mine ?? draftCard(template(fresh).id, brand)); else { const x = list.data.find((y) => y.id === id); if (x) set(mine ?? Card.parse(x)); } }, [own, list.data]);
  if (!c) return <Page title="Post"><Waiting error={bad || list.error || (list.data && own !== undefined && !fresh && !list.data.some((x) => x.id === id) ? 'We could not find that post.' : '')} /></Page>;
  const t = template(c.template), up = (x: Partial<Card>) => { set((now) => { const next = { ...(now ?? c), ...x }; rough.set(kept || id, next); return next; }); setSaved(''); }, notes = cardNotes(c), name = `${(c.lines[0] || t.name).replace(/[^\w]+/g, '-').toLowerCase().replace(/^-|-$/g, '').slice(0, 40) || 'post'}.png`;
  const keep = async () => { const x = await call<Saved<Card>>(kept ? `/cards/${kept}` : '/cards', kept ? 'PUT' : 'POST', c); rough.drop(id); rough.drop(kept); setSaved('Saved.'); if (!kept) { setKept(x.id); history.replaceState(null, '', `#cards/${x.id}`); } };
  const pictures = assets.data?.filter((a) => a.type.startsWith('image/')) ?? [];
  return <Page title={t.name} lead={t.use} action={<><Button busy={busy === 'save'} onClick={() => void run('save', keep)}>Save</Button><Button kind="main" busy={busy === 'png'} onClick={() => void run('png', async () => { saveAs(await cardPng(c, brand, (a) => file(`/assets/${a}`)), name); })}>Download picture</Button><PostIt name={name} caption={c.caption} get={() => cardPng(c, brand, (a) => file(`/assets/${a}`))} />{kept && <Button kind="danger" onClick={() => { if (confirm('Delete this post? This cannot be undone.')) void run('del', async () => { await call(`/cards/${kept}`, 'DELETE'); rough.drop(kept); go('cards'); }); }}>Delete</Button>}</>}><CardStyles />
    <Problem>{error}</Problem><div className="cardedit"><div className="left">{moving ? <MovingCard card={c} brand={brand} how={how} /> : <DragWords card={c} up={up}><CardView card={c} brand={brand} /></DragWords>}<div className="acts"><Button onClick={() => setMoving(!moving)}>{moving ? 'Back to the picture' : 'Watch it move'}</Button><Button busy={busy === 'mp4'} onClick={() => void run('mp4', async () => { if (import.meta.env.MODE === 'live') needAccess(); setMade(0); const { cardFilm } = await import('../local/cardfilm.ts'); saveAs(await cardFilm(c, brand, how, (a) => file(`/assets/${a}`), setMade, leaving.current.signal, !onPhone()), name.replace(/png$/, 'mp4')); })}>Download video</Button></div><Pick label="How it moves" options={(Object.keys(MOVES) as Move[]).map((id) => ({ id, name: MOVES[id] }))} value={how} onChange={(x) => { setHow(x); setMoving(true); }} />{busy === 'mp4' && <progress value={made} max={1} aria-label="Making your video" />}{saved && <p className="note" role="status">{saved}</p>}{t.evidence && <p className="note">{t.evidence}</p>}{notes.map((n) => <p key={n} className="note improve">{n}</p>)}</div>
      <div className="flow">{import.meta.env.MODE === 'live' && <FillWords business={brand.name} format={t.name} slots={t.slots.map((s, i) => ({ label: s.label, max: s.max, sample: draftCard(t.id, brand).lines[i] ?? '' }))} fill={(lines) => up({ lines })} />}<div className="flow tight">{t.slots.map((s, i) => <Field key={i} label={s.label}><textarea data-suggest="line" rows={s.max > 44 ? 2 : 1} maxLength={s.max} value={c.lines[i] ?? ''} onChange={(e) => up({ lines: t.slots.map((_, n) => (n === i ? e.target.value.replace(/\n/g, ' ') : c.lines[n] ?? '')) })} /></Field>)}<small>Put *stars* around words to highlight them.</small></div>
        <PhotoPanel card={c} template={t} pictures={pictures} busy={busy === 'upload'} up={up} upload={(f, slot) => void run('upload', async () => { const a = await call<Saved<Asset>>(`/assets?name=${encodeURIComponent(f.name)}`, 'POST', f as Blob); assets.set([a, ...(assets.data ?? [])]); up({ [slot]: a.id }); })} />
        <TextPanel card={c} brand={brand} up={up} />
        <div className="opts"><Pick label="Shape" options={(Object.keys(SIZES) as Card['size'][]).map((k) => ({ id: k, name: SIZES[k].name }))} value={c.size} onChange={(size) => up({ size })} /><Pick label="Background" options={(Object.keys(TONES) as Card['tone'][]).map((k) => ({ id: k, name: TONES[k] }))} value={c.tone} onChange={(tone) => up({ tone })} /><label className="check"><input type="checkbox" checked={c.signed} onChange={(e) => up({ signed: e.target.checked })} />Add your name</label></div>
        <Field label="Text above the picture" hint={`${c.caption.length} characters. A free X account stops at 280.`}><textarea rows={4} maxLength={2200} value={c.caption} onChange={(e) => up({ caption: e.target.value })} /></Field>
        <div className="acts"><Button onClick={(e) => void copy(c.caption, e.currentTarget)}>Copy text</Button><a className="btn plain" href={`https://x.com/intent/post?text=${encodeURIComponent(c.caption)}`} target="_blank" rel="noreferrer">Open X with this text</a></div>
        <form className="inline" onSubmit={(e) => { e.preventDefault(); void run('plan', async () => { await keep(); await call('/posts', 'POST', { title: (c.lines[0] || t.name).replaceAll('*', '').slice(0, 120), channel: plan.channel, date: plan.date, caption: c.caption, destination: '', status: 'planned', filmId: '' }); setSaved('Saved, and on your calendar.'); }); }}><Field label="Put it on the calendar for"><select value={plan.channel} onChange={(e) => setPlan({ ...plan, channel: e.target.value as Post['channel'] })}>{Object.entries(CHANNELS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field><Field label="Day"><input type="date" required value={plan.date} onChange={(e) => setPlan({ ...plan, date: e.target.value })} /></Field><Button type="submit" busy={busy === 'plan'}>Add</Button></form></div></div><Others now={t} options={options} brand={brand} /></Page>;
}
