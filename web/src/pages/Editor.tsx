import { CARD, readCard, withCard } from '../../../src/core/graphics.ts';
import { isTrick, trickOf, withTrick } from '../../../src/core/tricks.ts';
import { GraphicWords, TrickPick } from '../Graphic.tsx';
import { fileOf, keep, onPhone, Send, TakeIt, useMark } from '../Share.tsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { STYLES, style as styleOf, styled, tighten } from '../../../src/core/styles.ts';
import { type ApiError, backend, type Asset, type Brand, call, type Film, go, type Home, type Options, type RenderRow, type Reviewed, type Saved, secs, file, useAction, useData } from '../api.ts';
import { Frame, Player } from '../Preview.tsx';
import { type Stage, VoicePicker } from '../Voice.tsx';
import { ShareLink } from './Shared.tsx';
import { SceneByScene } from './Scenes.tsx';
import { captionFor } from '../../../src/core/voice.ts';
import { type Patch, SceneMedia } from '../Media.tsx';
import { copy } from '../ui.tsx';
import { everySize, sizeOf, SIZES } from '../../../src/core/formats.ts';
import { reword } from '../../../src/core/scenes.ts';
import { Button, Dialog, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';

type Scene = Film['scenes'][number];
const bare = ({ id: _i, version: _v, updatedAt: _u, ...film }: Saved<Film>) => film;
const ITEMS: Record<string, string> = { dashboard: 'One floating card per line, as Title | detail', hub: 'What it connects to, one per line', growth: 'Stages, one per line', network: 'Locations or teams, one per line', tiles: 'One tile per line', cards: 'One card per line, as Title | detail', chat: 'One message per line, in order', payment: 'Amount', offer: 'Big text, then the small print on line two', review: 'The exact review, then the customer name on line two', booking: 'Time slot', stat: 'The number', phones: 'Words for each phone, one per line', search: 'What they type', desk: 'Phone alerts, one per line', clutter: 'Notes on the pad, one per line' };

type View = 'one' | 'all' | 'style' | 'post' | 'get';
const VIEWS: [View, string][] = [['one', 'Edit'], ['all', 'Script'], ['style', 'Style'], ['post', 'Post text'], ['get', 'Download']];

export function EditorPage({ id, options }: { id: string; options: Options }) {
  const { data: brand } = useData<Brand>('/brand'), { data: home } = useData<Home>('/home'), assets = useData<Saved<Asset>[]>('/assets'), first = useData<Reviewed>(`/films/${id}`);
  const [r, setR] = useState<Reviewed>(), [at, setAt] = useState(0), [fmt, setFmt] = useState(''), [saved, setSaved] = useState<'saved' | 'saving' | 'error'>('saved'), [ask, setAsk] = useState(''), { busy, error, run } = useAction(), [saveError, setSaveError] = useState(''), [view, setView] = useState<View>(() => (sessionStorage.getItem('take') ? 'get' : 'one')), [stage, setStage] = useState<Stage>({ run: 0 });
  useEffect(() => { if (first.data) setR(first.data); }, [first.data]);
  // Saves half a second after the last change, one request at a time, always with the newest version number.
  const version = useRef(0), pending = useRef<Film | null>(null), timer = useRef(0), sending = useRef<Promise<void> | null>(null);
  useEffect(() => { if (first.data) version.current = first.data.film.version; }, [first.data]);
  const flush = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current); if (sending.current) await sending.current; const film = pending.current; if (!film) return; pending.current = null;
    sending.current = call<Reviewed>(`/films/${id}`, 'PUT', { ...film, version: version.current }).then((x) => { version.current = x.film.version; setR((old) => (pending.current && old ? { ...x, film: { ...old.film, version: x.film.version } } : x)); setSaved(pending.current ? 'saving' : 'saved'); setSaveError(''); }, (e: ApiError) => { pending.current ??= film; setSaved('error'); setSaveError(e.message); throw e; }).finally(() => { sending.current = null; });
    return sending.current;
  }, [id]);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (pending.current) e.preventDefault(); }; addEventListener('beforeunload', warn); return () => { removeEventListener('beforeunload', warn); if (pending.current) void flush().catch(() => {}); }; }, [flush]);
  useEffect(() => { const on = () => setView('get'); addEventListener('take', on); addEventListener('to-download', on); return () => { removeEventListener('take', on); removeEventListener('to-download', on); }; }, []);
  const show = useCallback((n: number) => setAt(n), []);
  // The newest version of the film, so a picture that finishes uploading late does not undo what was typed meanwhile.
  const latest = useRef<Saved<Film> | null>(null); latest.current = r?.film ?? null;
  if (!r || !brand || !assets.data) return <Page title="Film"><Waiting error={first.error || assets.error} /></Page>;

  const { film } = r, i = Math.min(at, film.scenes.length - 1), s = film.scenes[i]!, format = options.formats.find((f) => f.id === (fmt || film.brief.formats[0]))!, look = styled(brand, film), chosen = styleOf(film.style);
  const edit = (x: Partial<Film>) => { const next = { ...(latest.current ?? film), ...x }; latest.current = next; setR((old) => ({ ...(old ?? r), film: next })); pending.current = bare(next); setSaved('saving'); clearTimeout(timer.current); timer.current = window.setTimeout(() => void flush().catch(() => {}), 500); };
  const patch: Patch = (sceneId, change) => edit({ scenes: (latest.current ?? film).scenes.map((y) => { if (y.id !== sceneId) return y; const c = change(y); return { ...y, ...(c.assets && y.visual === 'footage' ? { items: y.items.filter((x) => x.startsWith(CARD) || isTrick(x)) } : {}), ...c }; }) });
  const scene = (x: Partial<Scene>) => patch(s.id, () => x);
  const lib = { data: assets.data, set: assets.set };
  const move = (to: number) => { const list = [...film.scenes]; list.splice(to, 0, ...list.splice(i, 1)); edit({ scenes: list }); setAt(to); };
  const notes = r.checks.filter((c) => !c.scene || film.scenes.some((x) => x.id === c.scene));
  return <Page title={film.title} lead={<span role="status">{saved === 'saving' ? 'Saving' : saved === 'saved' ? `Saved. ${film.scenes.length} scenes, ${secs(film)} seconds.` : ''}</span>} action={<><ShareLink id={id} before={flush} /><a className="btn plain" href={file(`/films/${id}/script.md`)} download="script.md">Script and shot list</a><a className="btn plain" href={file(`/films/${id}/subtitles.srt`)} download="subtitles.srt">Subtitles</a>{film.caption && <Button onClick={(e) => void copy(film.caption, e.currentTarget)}>Copy caption</Button>}<Button busy={busy === 'copy'} onClick={() => void run('copy', async () => { await flush(); const made = await call<Reviewed>('/films', 'POST', { structure: 'problem-solution', formats: film.brief.formats, ai: false }); await call(`/films/${made.film.id}`, 'PUT', { ...latest.current!, title: `Copy of ${film.title}`.slice(0, 120), status: 'draft', version: made.film.version }); go(`films/${made.film.id}`); })}>Make a copy</Button><Button kind="danger" onClick={() => { if (confirm(`Delete "${film.title}"? This cannot be undone.`)) void run('delete', async () => { clearTimeout(timer.current); pending.current = null; await call(`/films/${id}`, 'DELETE'); go('films'); }); }}>Delete</Button></>}>
    {saveError && <Problem>{saveError} <button type="button" className="link" onClick={() => location.reload()}>Reload the film</button></Problem>}
    <div className="adroom filmroom" data-part={view}>
    <div className="parts" role="group" aria-label="What to work on">{VIEWS.map(([k, name]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => { setView(k); scrollTo({ top: Math.min(scrollY, document.querySelector('.filmroom')!.getBoundingClientRect().top + scrollY - 62) }); }}>{name}</button>)}</div>
    {view === 'all' && <SceneByScene film={film} brand={brand} look={look} format={format} lib={lib} patch={patch} checks={r.checks} options={options} edit={edit} open={(n) => { setAt(n); setView('one'); }} />}
    {view !== 'all' && view !== 'post' && <section className="left">{film.brief.formats.length > 1 && <label className="howlong">Shape<select value={format.id} onChange={(e) => setFmt(e.target.value)}>{options.formats.filter((f) => film.brief.formats.includes(f.id)).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>}<Player run={stage.run} sound={stage.sound} locked={stage.locked} film={stage.scenes ? { ...film, scenes: stage.scenes } : film} brand={look} format={format} assets={assets.data} scene={i} onScene={show} /><Get /></section>}
    {view === 'one' && <section className="right"><ol className="strip" aria-label="Scenes">{film.scenes.map((x, n) => { const bad = r.checks.some((c) => c.scene === x.id && c.level === 'fix'); return <li key={x.id}><button type="button" aria-current={n === i || undefined} aria-label={`Scene ${n + 1}: ${x.role}${bad ? ', needs a fix' : ''}`} onClick={() => setAt(n)}><Frame scene={x} brand={look} format={format} assets={assets.data} /><span>{n + 1}. {x.role}{bad && <i className="dot" />}</span></button></li>; })}</ol>
        {r.checks.filter((c) => c.scene === s.id).map((c, n) => <p key={n} className={`note ${c.level}`}><b>{c.level === 'fix' ? 'Fix: ' : 'Better: '}</b>{c.text}</p>)}
        <div className="grid"><Field label="Words on screen" hint="Put *stars* around the words to highlight."><textarea data-suggest="line" rows={2} maxLength={140} value={s.headline} onChange={(e) => scene(reword(s, e.target.value))} /></Field><Field label="Small text"><textarea rows={2} maxLength={160} value={s.sub} onChange={(e) => scene({ sub: e.target.value })} /></Field></div>
        <Field label="Voice line" hint="Used for the script and subtitles. Record it yourself or with a voice tool."><textarea rows={2} maxLength={400} value={s.voice} onChange={(e) => scene({ voice: e.target.value })} /></Field>
        <div className="grid three"><Field label="Picture" hint={options.visuals[s.visual]}><select value={s.visual} onChange={(e) => scene({ visual: e.target.value as Scene['visual'] })}>{Object.keys(options.visuals).map((v) => <option key={v} value={v}>{v[0]!.toUpperCase() + v.slice(1)}</option>)}</select></Field><Field label="Background"><select value={s.tone} onChange={(e) => scene({ tone: e.target.value as Scene['tone'] })}><option value="dark">Dark</option><option value="light">Light</option><option value="bold">Bold color</option></select></Field><Field label="Seconds"><input type="number" min={1} max={20} step={0.5} value={s.seconds} onChange={(e) => { const n = Number(e.target.value); if (n >= 1 && n <= 20) scene({ seconds: n }); }} /></Field></div>
        {(s.visual === 'footage' || s.visual === 'demo') && <Field label="Start the clip at (seconds)"><input type="number" min={0} max={3600} step={0.5} value={s.from ?? 0} onChange={(e) => { const n = Number(e.target.value); if (n >= 0 && n <= 3600) scene({ from: n }); }} /></Field>}
        {s.visual === 'footage' && <div className="field"><span className="lab">Graphic on the picture</span><GraphicWords shot="this scene" value={readCard(s.items)} onChange={(g) => scene({ items: withCard(s.items, g) })} /></div>}
        {s.visual === 'footage' && <div className="field"><span className="lab">Effect on the picture</span><TrickPick hint label="Effect on this scene" value={trickOf(s.items)} onPick={(t) => scene({ items: withTrick(s.items, t) })} /></div>}
        {s.visual === 'demo' && assets.data.find((a) => a.id === s.assets[0]) && <Steps key={s.id} asset={assets.data.find((a) => a.id === s.assets[0])!} from={s.from ?? 0} value={s.items} onChange={(items) => scene({ items })} />}
        {ITEMS[s.visual] && <Lines key={`${s.id}${s.visual}`} label={ITEMS[s.visual]!} value={s.items} onChange={(items) => scene({ items })} />}
        <div className="field"><span className="lab">Your photos and videos</span><SceneMedia key={s.id} scene={s} at={i} lib={lib} patch={patch} /></div>
        {home?.ai.ready && <form className="inline" onSubmit={(e) => { e.preventDefault(); void run('ai', async () => { await flush(); const x = await call<Reviewed>(`/films/${id}/scenes/${s.id}`, 'POST', { request: ask }); version.current = x.film.version; setR(x); setAsk(''); }); }}><Field label="Ask AI to change this scene"><input value={ask} required maxLength={600} placeholder="Make it shorter and warmer" onChange={(e) => setAsk(e.target.value)} /></Field><Button type="submit" busy={busy === 'ai'}>Rewrite</Button></form>}
        <div className="acts"><Button disabled={i === 0} onClick={() => move(i - 1)}>Move earlier</Button><Button disabled={i === film.scenes.length - 1} onClick={() => move(i + 1)}>Move later</Button><Button disabled={film.scenes.length >= 24} onClick={() => { const list = [...film.scenes]; list.splice(i + 1, 0, { ...s, id: crypto.randomUUID?.() ?? `s${Date.now()}` }); edit({ scenes: list }); setAt(i + 1); }}>Copy scene</Button><Button kind="quiet" disabled={film.scenes.length === 1} onClick={() => { edit({ scenes: film.scenes.filter((_, n) => n !== i) }); setAt(Math.max(0, i - 1)); }}>Remove scene</Button></div><Problem>{error}</Problem>
      </section>}
    {view === 'style' && <section className="right">
      <ul className="films">{STYLES.map((x) => <li key={x.id}><button type="button" className="styletile" aria-pressed={film.style === x.id} onClick={() => edit({ style: x.id, ...(['bigtype', 'typed', 'assemble'].includes(x.id) ? { scenes: tighten(film.scenes) } : {}) })}><div className="thumb"><Frame scene={film.scenes[0]!} brand={styled(brand, { style: x.id, ownColors: film.ownColors })} format={format} assets={assets.data} label={`${x.name} style`} /></div><b>{x.name}</b><span className="dim">{x.about}</span></button></li>)}</ul>
      <div className="acts"><Button disabled={tighten(film.scenes).every((x, n) => x.seconds === film.scenes[n]!.seconds)} onClick={() => edit({ scenes: tighten(film.scenes) })}>Tighten timing</Button><span className="dim">Cuts each scene to the time it takes to read. Big type, Typed line and Assemble do this when you pick them.</span></div>
      {chosen.id !== 'studio' && <label className="check"><input type="checkbox" checked={film.ownColors} onChange={(e) => edit({ ownColors: e.target.checked })} />Use my brand colors in this style</label>}
      <p className="note"><b>Blueprint for {chosen.name}:</b> {chosen.blueprint.use} Story: {options.structures.find((x) => x.id === chosen.blueprint.structure)?.name}, {chosen.blueprint.length}. Opening: {chosen.blueprint.hook}</p></section>}
    <div className="right" hidden={view !== 'get'} {...(view === 'get' ? {} : { style: { display: 'none' } })}>
    <Make id={id} film={film} brand={look} assets={assets.data} formats={options.formats} format={format.id} has3d={!!home?.has3d} before={flush} at={i} pickVoice={(narrator) => edit({ narrator })} stage={setStage} blocked={notes.filter((c) => c.level === 'fix').length} /></div>
    {view === 'post' && <div className="two right">{film.hooks.length > 0 && <section><h2>Test another opening</h2><p className="dim">The first line decides who keeps watching. Make a second version, post both, and compare them in Results.</p><ul className="rows hooks">{film.hooks.map((h, n) => <li key={n}><span>{h.replaceAll('*', '')}</span><Button onClick={() => void run('test', async () => { await flush(); const f = await call<Saved<Film>>(`/films/${id}/test`, 'POST', { hook: h }); go(`films/${f.id}`); })}>Make version</Button></li>)}</ul></section>}
      <section><h2>Post text</h2><Field label="Caption"><textarea rows={6} maxLength={2200} value={film.caption} onChange={(e) => edit({ caption: e.target.value })} /></Field><Field label="Film title"><input value={film.title} maxLength={120} onChange={(e) => { if (e.target.value.trim()) edit({ title: e.target.value }); }} /></Field>{notes.filter((c) => !c.scene).map((c, n) => <p key={n} className={`note ${c.level}`}>{c.text}</p>)}</section></div>}
    </div>
  </Page>;
}

/** Click the picture to say where the cursor goes. Each spot is saved as "x y | label" in percent. */
function Steps({ asset, from, value, onChange }: { asset: Asset & { id: string }; from: number; value: string[]; onChange: (v: string[]) => void }) {
  const steps = value.map((v) => { const [at = '', ...label] = v.split('|'), [x = 50, y = 50] = at.trim().split(/\s+/).map(Number); return { x, y, label: label.join('|').trimStart() }; });
  const save = (list: typeof steps) => onChange(list.map((p) => `${p.x} ${p.y} | ${p.label}`));
  const add = (e: React.MouseEvent<HTMLElement>) => { if (steps.length >= 8) return; const r = e.currentTarget.getBoundingClientRect(); save([...steps, { x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100), label: '' }]); };
  return <div className="field"><span className="lab">Where the cursor clicks</span><small>Click the picture to add a spot, in order. Up to 8. Give the scene about 2 seconds for each.</small>
    <div className="spots" onClick={add}>{asset.type.startsWith('video/') ? <video src={`${file(`/assets/${asset.id}`)}#t=${from}`} muted preload="metadata" /> : <img src={file(`/assets/${asset.id}`)} alt={asset.name} />}{steps.map((p, i) => <i key={i} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{i + 1}</i>)}</div>
    {steps.map((p, i) => <div key={i} className="spot"><b>{i + 1}</b><input aria-label={`Label for spot ${i + 1}`} value={p.label} maxLength={60} placeholder="Short label, optional" onChange={(e) => save(steps.map((q, n) => (n === i ? { ...q, label: e.target.value } : q)))} /><button type="button" className="link" onClick={() => save(steps.filter((_, n) => n !== i))}>Remove</button></div>)}</div>;
}

/** Keeps the raw text while typing, so an empty last line is not swallowed. */
function Lines({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  const [text, set] = useState(value.join('\n'));
  useEffect(() => { set((t) => (t.split('\n').map((x) => x.trim()).filter(Boolean).join('\n') === value.join('\n') ? t : value.join('\n'))); }, [value]);
  return <Field label={label}><textarea rows={Math.min(8, Math.max(2, value.length + 1))} value={text} onChange={(e) => { set(e.target.value); onChange(e.target.value.split('\n').map((x) => x.trim().slice(0, 160)).filter(Boolean).slice(0, 18)); }} /></Field>;
}

type Want = 'save' | 'share';
/** Download and Share, always next to the film. */
function Get() {
  const take = (what: Want) => { dispatchEvent(new CustomEvent<Want>('take', { detail: what })); requestAnimationFrame(() => document.getElementById('make-video')?.focus({ preventScroll: true })); };
  return <div className="under"><Button kind="main" onClick={() => take('save')}>Download</Button><Button onClick={() => take('share')}>Share</Button></div>;
}

const QUALITY = [{ id: 'storyboard' as const, name: 'Storyboard pictures' }, { id: 'draft' as const, name: 'Draft video, 720p' }, { id: 'final' as const, name: 'Final video, 1080p' }, { id: '4k' as const, name: 'Final video, 4K' }];
const PACE = [{ id: '24' as const, name: '24 frames a second, like a film' }, { id: '30' as const, name: '30 frames a second' }, { id: '60' as const, name: '60 frames a second' }], fpsOf = (p: string) => (p === '60' ? 60 as const : p === '30' ? 30 as const : 24 as const);
const fileName = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'film';
function Make({ id, film, brand, assets, formats, format, has3d, before, blocked, at, pickVoice, stage }: { brand: Brand; assets: (Asset & { id: string })[]; formats: Options['formats']; at: number; pickVoice: (v: string) => void; stage: (s: Stage) => void; id: string; film: Film; format: string; has3d: boolean; before: () => Promise<void>; blocked: number }) {
  const { data, load } = useData<RenderRow[]>(`/renders?film=${id}`), [look, setLook] = useState<RenderRow['look']>('motion'), [quality, setQ] = useState<(typeof QUALITY)[number]['id']>(() => (backend.live && onPhone() ? 'final' : '4k')), [pace, setPace] = useState<'24' | '30' | '60'>('24'), [music, setMusic] = useState(true), [size, setSize] = useState<'one' | 'every'>('one'), every = size === 'every' && quality !== 'storyboard', voice = film.narrator, clips = film.scenes.some((s) => s.visual === 'footage' && s.assets.length), [sound, setSound] = useState(!film.narrator && film.scenes.every((s) => s.visual === 'footage')), { busy, error, run } = useAction(), live = data?.some((r) => r.status === 'running' || r.status === 'waiting');
  useEffect(() => { if (has3d) setLook('3d'); }, [has3d]);
  useEffect(() => { if (!live) return; const t = setInterval(() => void load(), 2000); return () => clearInterval(t); }, [live, load]);
  const marked = useMark(film), hand = useAction(), [want, setWant] = useState<{ ids: string[]; what: Want }>(), [send, setSend] = useState<File>();
  const ready = (r: RenderRow) => ({ name: `${fileName(film.title)}-${sizeOf(r.format).file}.mp4`, caption: captionFor(film.caption, r.voice, film), get: () => fetch(file(`/renders/${r.id}/film.mp4`)).then((x) => x.blob()) });
  /** One press: hands over the finished video when nothing changed since, and otherwise makes it first. */
  const take = (what: Want) => void run(what, async () => {
    await before(); const ask = { filmId: id, format, look, quality: quality === 'storyboard' ? 'final' as const : quality, ...(backend.live ? { fps: fpsOf(pace) } : {}), music, sound: clips && sound, voice: voice ?? '' }, all = every && what === 'save';
    const [rows, now, own] = await Promise.all([call<RenderRow[]>(`/renders?film=${id}`), call<{ film: Saved<Film> }>(`/films/${id}`), call<Saved<Brand> | null>('/brand')]);
    const good = (r: RenderRow, f: string) => r.format === f && r.look === look && r.quality === ask.quality && (!backend.live || (r.fps ?? 24) === fpsOf(pace)) && r.music === music && r.sound === ask.sound && r.voice === ask.voice && r.created >= now.film.updatedAt && r.created >= (own?.updatedAt ?? '') && ['done', 'running', 'waiting'].includes(r.status) && !(r.marked && marked === false);
    const ids: string[] = []; try { for (const f of all ? everySize(format) : [format]) ids.push((rows.find((r) => good(r, f)) ?? (await call<RenderRow>('/renders', 'POST', { ...ask, format: f }))).id); } finally { if (ids.length) setWant({ ids, what }); await load(); }
  });
  const latest = useRef(take); latest.current = take;
  // Download or Share was pressed in the list of films.
  useEffect(() => { const w = sessionStorage.getItem('take'); if (w !== 'save' && w !== 'share') return; sessionStorage.removeItem('take'); latest.current(w); }, []);
  useEffect(() => { const on = (e: Event) => latest.current((e as CustomEvent<Want>).detail); addEventListener('take', on); return () => removeEventListener('take', on); }, []);
  useEffect(() => {
    if (!want || !data) return; const mine = data.filter((r) => want.ids.includes(r.id)), over = mine.filter((r) => r.status !== 'running' && r.status !== 'waiting'); if (!over.length) return;
    const left = want.ids.filter((x) => !over.some((r) => r.id === x)); setWant(left.length ? { ...want, ids: left } : undefined);
    void hand.run('hand', async () => { for (const r of over) if (r.files.includes('film.mp4')) { const f = await fileOf(ready(r)); if (want.what === 'save') keep(f); else setSend(f); } });
  }, [want, data]);
  const slow = look === '3d' && (quality === 'final' || quality === '4k');
  return <section className="make" id="make-video" tabIndex={-1}><h2>Download or post your video</h2><p>Press Download or Share. The finished video is made first, then it is yours to save, or to post on Instagram, TikTok, YouTube, Facebook, X, LinkedIn or Threads.</p>{marked && <p className="note">On the free trial, your video says “Made with GetFilmdesk” in small letters. <a href="#account">Get it without the mark</a></p>}<div className="opts"><Pick label="Look" options={[...(has3d ? [{ id: 'immersive' as const, name: 'Immersive 3D' }, { id: '3d' as const, name: '3D scenes' }] : []), { id: 'motion' as const, name: 'Motion design' }]} value={look} onChange={setLook} /><Pick label="Quality" options={QUALITY} value={quality} onChange={setQ} />{backend.live && quality !== 'storyboard' && <Pick label="Smoothness" options={PACE} value={pace} onChange={setPace} />}{quality !== 'storyboard' && <Pick label="Sizes" options={[{ id: 'one' as const, name: `This one, ${sizeOf(format).name.toLowerCase()}` }, { id: 'every' as const, name: 'Every size' }]} value={size} onChange={setSize} />}<label className="check"><input type="checkbox" checked={music} onChange={(e) => setMusic(e.target.checked)} />Add music and sound effects</label>{clips && <label className="check"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />Keep the sound from my clips</label>}</div>
    {clips && sound && <p className="note">{music ? 'The music drops low while a clip with sound plays. ' : ''}{voice && !voice.startsWith('own:') ? 'Over your clips, the voice says only the voice lines you wrote, so it does not talk over them. ' : ''}Listen for songs playing in the background: a business needs a license for those.</p>}
    {every && <div className="sizes">{everySize(format).map((f, n) => <figure key={f}><Frame scene={film.scenes[Math.min(at, film.scenes.length - 1)]!} brand={brand} format={formats.find((x) => x.id === f)!} assets={assets} label={`This scene, ${SIZES[n]!.name}`} /><figcaption><b>{SIZES[n]!.name}</b>{SIZES[n]!.where}</figcaption></figure>)}</div>}
    <VoicePicker film={film} at={at} value={voice} onChange={pickVoice} stage={stage} ownSound={clips && sound} />
    {slow && <p className="note">3D finals take a while, from several minutes to over an hour on a computer without a graphics card. Check a storyboard or draft first.</p>}{blocked > 0 && <p className="note fix">{blocked} {blocked === 1 ? 'thing needs' : 'things need'} fixing before you publish this film.</p>}
    {voice && !voice.startsWith('own:') && <p className="note">The voice reads each scene's voice line, or the words on screen when there is none. A scene gets longer if its line needs it. The file says the voice is AI, and posting from here adds that to your caption. Keep it there, and switch on the AI label where the app has one: California requires a clear notice in ads from January 1, 2027.</p>}
    {backend.live && <p className="note">This is made on your own {onPhone() ? 'phone' : 'computer'}, so nothing is uploaded. Keep this page open until it is ready.</p>}<Problem>{error || hand.error}</Problem><div className="acts">{quality !== 'storyboard' ? <><Button kind="main" busy={busy === 'save'} disabled={!!busy || !!want} onClick={() => take('save')}>{every ? `Download ${SIZES.length} videos` : 'Download'}</Button><Button busy={busy === 'share'} disabled={!!busy || !!want} onClick={() => take('share')}>Share</Button></> : <Button kind="main" busy={!!busy} onClick={() => void run('go', async () => { await before(); try { await call('/renders', 'POST', { filmId: id, format, look, quality, music, sound: clips && sound, voice }); } finally { await load(); } })}>Make storyboard</Button>}{backend.live && <a className="btn plain" href={`#help/film-${id}`}>Have us make it in 3D</a>}</div>
    {want && <p className="note" role="status">{want.what === 'save' ? 'Making your video. It downloads by itself when it is ready.' : 'Making your video. Then you pick where to share it.'}</p>}
    {send && <Dialog title="Share" onClose={() => setSend(undefined)}><Send file={send} first={captionFor(film.caption, voice, film)} /></Dialog>}
    <ul className="renders">{data?.map((r) => <li key={r.id}><div className="rhead"><b>{QUALITY.find((q) => q.id === r.quality)!.name}{r.fps && r.fps > 24 ? `, ${r.fps} frames a second` : ''}, {{ immersive: 'immersive', '3d': '3D', motion: 'motion' }[r.look]}, {sizeOf(r.format).name.toLowerCase()}</b><span className="dim">{r.status === 'done' ? new Date(r.created).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : r.note}</span>{(r.status === 'running' || r.status === 'waiting') && <Button onClick={() => void run('stop', async () => { await call(`/renders/${r.id}/stop`, 'POST', {}); await load(); })}>Stop</Button>}</div>
      {r.status === 'running' && <progress max={r.total} value={r.done} aria-label={`Making ${film.title}`} />}
      {r.files.includes('film.mp4') ? <video controls preload="metadata" poster={file(`/renders/${r.id}/cover.jpg`)} src={file(`/renders/${r.id}/film.mp4`)} playsInline /> : r.files.length > 0 && <div className="board">{r.files.map((f, n) => <a key={f} href={file(`/renders/${r.id}/${f}`)} target="_blank" rel="noreferrer"><img src={file(`/renders/${r.id}/${f}`)} alt={`Scene ${n + 1}`} loading="lazy" /></a>)}</div>}
      {r.files.includes('film.mp4') && <TakeIt {...ready(r)} made={r} onAgain={() => void load()} />}</li>)}</ul></section>;
}
