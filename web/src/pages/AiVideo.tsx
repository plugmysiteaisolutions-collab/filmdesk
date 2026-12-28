import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Beat, draftIdea, type Idea, rowsOfIdea, slotsOf, type Tell, TELLS } from '../../../src/core/idea.ts';
import { format } from '../../../src/core/formats.ts';
import { costOf, INCLUDED, lengthFor, type Model, MODELS } from '../../../src/core/models.ts';
import { baseFor } from '../../../src/core/pitch.ts';
import { lastSaid, realAd } from '../../../src/core/realads.ts';
import { Brand as Business } from '../../../src/core/schema.ts';
import { type StyleId, styled } from '../../../src/core/styles.ts';
import { type Asset, type Brand, call, file, go, type Saved, useAction, useData } from '../api.ts';
import { CLIPS, clipUrl } from '../Filmed.tsx';
import { Pictures, Player, stillOf } from '../Preview.tsx';
import { apart } from '../local/whose.ts';
import { SignUpForm } from '../SignUpForm.tsx';
import { AiChoice, useAi } from '../Suggest.tsx';
import { offer, proof } from '../trial.ts';
import { Button, Dialog, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';
import { handOver } from './RealAds.tsx';

type Pack = { id: string; name: string; seconds: number; price: string };
/** `models` comes once the server sells credits. Before that it counts plain seconds of its one model. */
type Wallet = { ready: boolean; seconds: number; packs: Pack[]; credits?: number; models?: Model[] };
type Clip = { job: string; prompt: string; seconds: number; status: 'working' | 'done' | 'failed'; asset?: string; /** The shot it was made for. */ beat?: string };
const KEY = apart('filmdesk.clips'), DRAFT = 'filmdesk.idea', REEL = format('reel'), SAME = Object.fromEntries(CLIPS.map((s) => [s.id, s.id]));
const stored = (): Clip[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Clip[]; } catch { return []; } };
type Draft = { prompt: string; tell: Tell; idea: Idea };
const saved = (): Draft | null => { try { return JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as Draft | null; } catch { return null; } };
const TRY = ['Sourdough baked fresh every morning', 'Same-day plumbing repairs', 'A booking app for small clinics', 'Dinner for two on a Friday night', 'Garden design for new homes'];
const LOOKS: { id: StyleId; name: string; accent: string }[] = [{ id: 'captions-serif', name: 'Quiet', accent: '#ffd98a' }, { id: 'captions-bold', name: 'Loud', accent: '#ffe14d' }, { id: 'captions-glow', name: 'Glow', accent: '#c4a5ff' }, { id: 'cinema', name: 'Film', accent: '#ffffff' }];

async function ask<T>(body: object): Promise<T> {
  const r = await fetch('/api/video', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pass: proof().pass, ...body }) }).catch(() => { throw new Error('We could not reach the site. Check your connection and try again.'); });
  const d = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new Error(d.error ?? 'Something went wrong.');
  return d as T;
}
/** A photo sharp enough for 4K and still small enough to send. */
async function shrink(file: File) {
  const picture = await createImageBitmap(file), k = Math.min(1, 2160 / Math.max(picture.width, picture.height)), c = document.createElement('canvas');
  c.width = Math.round(picture.width * k); c.height = Math.round(picture.height * k); c.getContext('2d')!.drawImage(picture, 0, 0, c.width, c.height);
  let out = c.toDataURL('image/jpeg', 0.92);
  for (const q of [0.82, 0.7, 0.55, 0.4]) if (out.length > 900_000) out = c.toDataURL('image/jpeg', q);
  return out;
}

/** One sentence in, a whole ad out. It plays at once with our own filmed clips, and any shot can be swapped for an AI clip. */
export function AiVideoPage({ bought }: { bought: boolean }) {
  const { data: own, error: bad } = useData<Brand | null>('/brand');
  return own === undefined ? <Page title="Say it, *see it*"><Waiting error={bad} /></Page> : <Studio own={own} bought={bought} />;
}
function Studio({ own, bought }: { own: Brand | null; bought: boolean }) {
  const [first] = useState(saved), brand = useMemo(() => own ?? Business.parse({ name: 'Your business' }), [own]), sample = own?.what.split(/[,.]/)[0]!.trim() || TRY[0]!;
  const [typed, setTyped] = useState(first?.prompt ?? ''), [prompt, setPrompt] = useState(first?.prompt ?? sample), [tell, setTell] = useState<Tell>(first?.tell ?? 'ask'), [idea, setIdea] = useState<Idea>(() => first?.idea ?? draftIdea(sample, brand)), [look, setLook] = useState(LOOKS[0]!), [at, setAt] = useState(0), [name, setName] = useState('');
  const [wallet, setWallet] = useState<Wallet>(), [clips, setClips] = useState(stored), [chosen, setModel] = useState('veo-fast'), [photos, setPhotos] = useState<Record<string, string>>({}), [door, setDoor] = useState(false), [sold, setSold] = useState(false), act = useAction(), { on } = useAi(), assets = useData<Saved<Asset>[]>('/assets');
  const models = wallet?.models?.length ? wallet.models : wallet && !wallet.models ? [{ ...MODELS[1]!, name: 'AI clip', use: 'Paid by the second.', credits: 1 }] : MODELS, model = models.find((m) => m.id === chosen) ?? models[0]!, unit = wallet && !wallet.models ? 'seconds' : 'credits', left = wallet?.credits ?? wallet?.seconds ?? 0;
  useEffect(() => { try { sessionStorage.setItem(DRAFT, JSON.stringify({ prompt, tell, idea })); } catch { /* It lasts until the page closes. */ } }, [prompt, tell, idea]);

  // Credits and clips
  const load = useCallback(() => (proof().pass ? ask<Wallet>({ do: 'balance' }).then(setWallet, () => undefined) : Promise.resolve()), []);
  useEffect(() => { void offer().then((o) => setSold(!!o.clips)); }, []);
  useEffect(() => { void load(); const h = () => { setDoor(false); void load(); }; addEventListener('access', h); const t = bought ? setTimeout(() => void load(), 5000) : 0; return () => { removeEventListener('access', h); clearTimeout(t); }; }, [load, bought]);
  const keep = (next: Clip[]) => { try { localStorage.setItem(KEY, JSON.stringify(next.slice(0, 30))); } catch { /* Kept for this visit only. */ } return next; };
  const change = useCallback((job: string, x: Partial<Clip>) => setClips((list) => keep(list.map((c) => (c.job === job ? { ...c, ...x } : c)))), []);
  const waiting = clips.filter((c) => c.status === 'working').map((c) => c.job).join(), reload = useRef(assets.load); reload.current = assets.load;
  useEffect(() => {
    if (!waiting) return; let stop = false, t = 0;
    const see = async () => {
      for (const job of waiting.split(',')) try {
        const s = await ask<{ status: Clip['status'] }>({ do: 'status', job }); if (s.status === 'working') continue;
        if (s.status === 'done') {
          const r = await fetch('/api/video', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'file', pass: proof().pass, job }) }); if (!r.ok) continue;
          const made = await call<{ id: string }>(`/assets?name=${encodeURIComponent(`ai-clip-${job.slice(0, 8)}.mp4`)}`, 'POST', new Blob([await r.blob()], { type: 'video/mp4' })); await reload.current(); change(job, { status: 'done', asset: made.id });
        } else change(job, { status: 'failed' });
        void load();
      } catch { /* Look again shortly. */ }
      if (!stop) t = window.setTimeout(() => void see(), 6000);
    };
    t = window.setTimeout(() => void see(), 4000); return () => { stop = true; clearTimeout(t); };
  }, [waiting, change, load]);

  /** The clip each shot shows now: the newest finished one made for it. */
  const mine = useMemo(() => Object.fromEntries(rowsOfIdea(idea).flatMap((r, i) => { const c = clips.find((x) => x.beat === idea.beats[i]!.see && x.asset && assets.data?.some((a) => a.id === x.asset)); return c ? [[r.key, { asset: assets.data!.find((a) => a.id === c.asset)!, run: c.seconds }]] : []; })), [clips, idea, assets.data]);
  const rows = useMemo(() => rowsOfIdea(idea), [idea]), base = baseFor(brand), film = useMemo(() => realAd({ ad: base, script: 'ready', lines: rows.map((r) => r.line), end: idea.end, style: look.id, accent: look.accent, clips: { ...SAME, ...Object.fromEntries(Object.entries(mine).map(([k, m]) => [k, m.asset.id])) }, own: Object.keys(mine), runs: Object.fromEntries(Object.entries(mine).map(([k, m]) => [k, m.run])), cuts: rows, say: [...rows.map((r) => r.say), lastSaid(idea.end)] }, brand), [rows, idea, look, mine, brand, base]);
  const src = useCallback((id: string) => clipUrl(id) || file(`/assets/${encodeURIComponent(id)}`), []), beatAt = Math.max(0, film.scenes[at] ? rows.findIndex((r) => film.scenes[at]!.id === `real-${r.key}`) : 0);
  const write = (text: string, how = tell) => act.run('write', async () => {
    const plan = draftIdea(text, brand, how); setPrompt(text); setTell(how); setIdea(plan); setAt(0); if (!on) return;
    const r = await fetch('/api/suggest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), task: 'fill', business: `${brand.name}. ${brand.what}`.slice(0, 200), about: text.padEnd(8).slice(0, 800), format: `A short vertical video ad. ${TELLS.find(([k]) => k === how)![1]}`, slots: slotsOf(plan) }) }).catch(() => null), d = (await r?.json().catch(() => null)) as { lines?: string[]; error?: string } | null;
    if (!d?.lines) throw new Error(`${d?.error ?? 'The AI writer did not answer.'} This is our own first version.`); setIdea({ ...plan, beats: plan.beats.map((b, i) => ({ ...b, text: d.lines![i] ?? b.text })) });
  });
  const put = (i: number, x: Partial<Beat>) => setIdea({ ...idea, beats: idea.beats.map((b, n) => (n === i ? { ...b, ...x } : b)) });
  const make = (list: Beat[]) => { if (!proof().pass) return setDoor(true); void act.run(list.length > 1 ? 'all' : `ai-${list[0]!.key}`, async () => { for (const b of list) { const seconds = lengthFor(model, b.seconds), d = await ask<{ job: string; seconds: number; credits?: number }>({ do: 'make', prompt: b.see, seconds, ...(wallet?.models ? { model: model.id } : {}), image: photos[b.key] ?? '' }); setClips((all) => keep([{ job: d.job, prompt: b.see, beat: b.see, seconds, status: 'working' }, ...all])); setWallet((w) => w && { ...w, seconds: d.seconds, ...(d.credits === undefined ? {} : { credits: d.credits }) }); } }); };
  const buy = (pack: string) => act.run(pack, async () => { location.href = (await ask<{ url: string }>({ do: 'checkout', pack })).url; });
  const finish = () => act.run('finish', async () => { if (!own) await call('/brand', 'PUT', Business.parse({ name: name.trim(), what: idea.subject })); const n = own?.name ?? name.trim(), named = (t: string) => (own ? t : t.replaceAll('Your business', n)); handOver({ ad: base, id: 'ready', name: n, rows: rows.map((r) => ({ ...r, line: { ...r.line, text: named(r.line.text) }, say: named(r.say) })), spare: [], mine: Object.fromEntries(Object.entries(mine).map(([k, m]) => [k, m.asset])), runs: Object.fromEntries(Object.entries(mine).map(([k, m]) => [k, m.run])), design: '', style: look.id, niche: '', tint: look.accent, product: undefined, end: { ...idea.end, small: named(idea.end.small) }, bye: named(lastSaid(idea.end)), title: idea.title }); go('films/real'); });
  const open = idea.beats.filter((_, i) => !mine[rows[i]!.key]), whole = costOf(model, open.map((b) => b.seconds)), ready = wallet ? wallet.ready : sold;

  return <Page title="Say it, *see it*" lead="Describe the ad you want. It is written around your business, cut and captioned, and plays right here.">
    <form className="prompt" onSubmit={(e) => { e.preventDefault(); void write(typed.trim() || sample); }}><textarea rows={3} maxLength={800} aria-label="Describe the ad you want" value={typed} placeholder={`An ad about ${sample.charAt(0).toLowerCase()}${sample.slice(1)}. Then add anything else people should know.`} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form!.requestSubmit(); }} />
      <div><Pick label="How to tell it" options={TELLS.map(([id, n]) => ({ id, name: n }))} value={tell} onChange={(t) => void write(typed.trim() || prompt, t)} /><Button type="submit" kind="main" busy={act.busy === 'write'}>Make the ad</Button></div></form>
    <div className="tries"><div className="chips" role="group" aria-label="Try one of these">{TRY.map((t) => <button key={t} type="button" className="btn plain" onClick={() => { setTyped(t); void write(t); }}>{t}</button>)}</div><AiChoice /></div>
    <Problem>{act.error}</Problem>
    <section className="aimake"><div className="stagecol"><Pictures.Provider value={src}><Player film={film} brand={styled(brand, film)} format={REEL} assets={[...CLIPS, ...Object.values(mine).map((m) => m.asset)]} scene={Math.min(at, film.scenes.length - 1)} onScene={setAt} /></Pictures.Provider>
        <Pick label="Captions" options={LOOKS} value={look.id} onChange={(id) => setLook(LOOKS.find((l) => l.id === id)!)} />
        {!own && <Field label="Your business name"><input maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field>}
        <Button kind="main" busy={act.busy === 'finish'} disabled={!own && !name.trim()} onClick={() => void finish()}>Finish this ad</Button><p className="dim">Next: length, sound, your voice, and the download.</p></div>
      <ol className="beats">{idea.beats.map((b, i) => { const key = rows[i]!.key, has = mine[key], job = clips.find((c) => c.beat === b.see && c.status !== 'done'), cost = lengthFor(model, b.seconds) * model.credits; return <li key={b.key} className={i === beatAt ? 'on' : undefined}>
        <button type="button" className="still" aria-label={`Show shot ${i + 1}`} onClick={() => setAt(film.scenes.findIndex((s) => s.id === `real-${key}`))}>{has ? <video src={`${file(`/assets/${has.asset.id}`)}#t=0.3`} muted playsInline preload="metadata" /> : <img src={stillOf(`/real/light/${b.file}`)} alt="" />}<span>{has ? 'AI clip' : 'Our clip'}</span></button>
        <div><Field label={`${i + 1}. ${b.part}`}><input maxLength={90} value={b.text} onFocus={() => setAt(film.scenes.findIndex((s) => s.id === `real-${key}`))} onChange={(e) => put(i, { text: e.target.value })} /></Field>
          <details><summary>What the camera sees</summary><Field label="Told to the AI model"><textarea rows={4} maxLength={800} value={b.see} onChange={(e) => put(i, { see: e.target.value })} /></Field><label className="btn quiet">{photos[b.key] ? 'Your photo is the first frame. Change it' : 'Start from my photo'}<input type="file" className="hide" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void act.run('photo', async () => { const p = await shrink(f).catch(() => { throw new Error('That picture could not be read.'); }); setPhotos((all) => ({ ...all, [b.key]: p })); }); }} /></label><p className="dim">Your photo and this text go to our video provider when you make the clip.</p></details>
          {job?.status === 'working' ? <p role="status" className="dim">Making the clip. This takes a few minutes, and you can leave this page.</p> : <Button kind="quiet" busy={act.busy === `ai-${b.key}`} disabled={!ready || (!!wallet && left < cost)} onClick={() => make([b])}>{has ? 'Make it again' : 'Make this shot with AI'}{ready ? `, ${cost} ${unit}` : ''}</Button>}{job?.status === 'failed' && <p className="late">It did not work. Your {unit} are back.</p>}</div></li>; })}</ol></section>
    <section className="aimodels"><div className="sechead"><div><h2>Which AI model makes the clips</h2><p className="dim">{!ready ? 'AI clips are not switched on yet. The ad above is ready to finish with our filmed clips.' : !wallet ? 'The ad above is free to finish with our filmed clips. AI clips need an account and credits.' : `You have ${left} ${unit}.${wallet.models ? ` The $149 Business pack comes with ${INCLUDED}.` : ''}`}</p></div>{open.length > 0 && <Button kind="main" busy={act.busy === 'all'} disabled={!ready || (!!wallet && left < whole)} onClick={() => make(open)}>{ready ? `Make every shot with AI, ${whole} ${unit}` : 'Make every shot with AI'}</Button>}</div>
      <ul className="models" role="group" aria-label="AI model">{models.map((m) => <li key={m.id}><button type="button" aria-pressed={m.id === model.id} onClick={() => setModel(m.id)}><b>{m.name}</b><span>{m.use}</span><small>{m.credits} {m.credits === 1 ? unit.slice(0, -1) : unit} for each second</small></button></li>)}</ul>
      {ready && wallet && wallet.packs.length > 0 && <div className="acts">{wallet.packs.map((p) => <Button key={p.id} busy={act.busy === p.id} onClick={() => void buy(p.id)}>Add {p.seconds} {unit} for {p.price}</Button>)}</div>}<p className="dim">A clip that fails gives its {unit} back. Everything on this page that is not an AI clip is unlimited.</p></section>
    {clips.some((c) => c.asset) && <section><h2>Your AI clips</h2><ul className="clips">{clips.filter((c) => c.asset).map((c) => <li key={c.job}><video controls playsInline preload="metadata" src={file(`/assets/${c.asset}`)} /><span>{c.prompt}</span><a className="btn plain" href={file(`/assets/${c.asset}`)} download={`clip-${c.job.slice(0, 8)}.mp4`}>Download</a></li>)}</ul></section>}
    {door && <Dialog title="Sign in to make AI clips" onClose={() => setDoor(false)}><SignUpForm /></Dialog>}
  </Page>;
}
