import { useCallback, useEffect, useState } from 'react';
import { type Brand, call, file, type Film, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { proof } from '../trial.ts';
import { CAMERAS, LIGHTS, type Shot, shotPrompt, SHOTS } from '../../../src/core/shots.ts';
import { SignUpForm } from '../SignUpForm.tsx';
import { Button, Field, Page, Problem } from '../ui.tsx';

type Pack = { id: string; name: string; seconds: number; price: string };
type Clip = { job: string; prompt: string; seconds: number; status: 'working' | 'done' | 'failed'; asset?: string };
const KEY = 'filmdesk.clips';
const stored = (): Clip[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Clip[]; } catch { return []; } };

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

/** Real moving footage, bought by the second. Nothing is made without paid seconds. */
export function AiVideoPage({ bought }: { bought: boolean }) {
  const [wallet, setWallet] = useState<{ ready: boolean; seconds: number; packs: Pack[] }>(), [clips, setClips] = useState(stored), [choice, setChoice] = useState<Shot>({ shot: 'work', subject: '', place: '', camera: 'push', light: 'day' }), [prompt, setPrompt] = useState(''), [seconds, setSeconds] = useState(8), [image, setImage] = useState('');
  const { busy, error, run, setError } = useAction(), films = useData<Saved<Film>[]>('/films'), [into, setInto] = useState('');
  const keep = (next: Clip[]) => { try { localStorage.setItem(KEY, JSON.stringify(next.slice(0, 30))); } catch { /* Kept for this visit only. */ } return next; };
  const change = useCallback((job: string, x: Partial<Clip>) => setClips((list) => keep(list.map((c) => (c.job === job ? { ...c, ...x } : c)))), []);
  const load = useCallback(() => ask<{ ready: boolean; seconds: number; packs: Pack[] }>({ do: 'balance' }).then(setWallet, (e: Error) => setError(e.message)), [setError]);
  useEffect(() => { void load(); if (!bought) return; const t = setTimeout(() => void load(), 5000); return () => clearTimeout(t); }, [load, bought]);

  const waiting = clips.filter((c) => c.status === 'working').map((c) => c.job).join();
  useEffect(() => {
    if (!waiting) return;
    let stop = false, t = 0;
    const look = async () => {
      for (const job of waiting.split(',')) {
        try {
          const s = await ask<{ status: Clip['status']; seconds: number }>({ do: 'status', job });
          if (s.status === 'working') continue;
          if (s.status === 'done') {
            const r = await fetch('/api/video', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'file', pass: proof().pass, job }) });
            if (!r.ok) continue;
            const asset = await call<{ id: string }>(`/assets?name=${encodeURIComponent(`ai-clip-${job.slice(0, 8)}.mp4`)}`, 'POST', new Blob([await r.blob()], { type: 'video/mp4' }));
            change(job, { status: 'done', asset: asset.id });
          } else change(job, { status: 'failed' });
          void load();
        } catch { /* Look again shortly. */ }
      }
      if (!stop) t = window.setTimeout(() => void look(), 6000);
    };
    t = window.setTimeout(() => void look(), 4000);
    return () => { stop = true; clearTimeout(t); };
  }, [waiting, change, load]);

  const brand = useData<Brand | null>('/brand').data;
  const pick = (x: Partial<Shot>) => { const next = { ...choice, ...x }; setChoice(next); setPrompt(shotPrompt(next)); };
  // Start from what their business already says it sells and where it is.
  useEffect(() => { if (brand) setChoice((c) => (c.subject || c.place ? c : { ...c, subject: brand.what.split(/[,.]/)[0]!.trim(), place: brand.location ? `in ${brand.location}` : '' })); }, [brand]);
  useEffect(() => { setPrompt((p) => p || shotPrompt(choice)); }, [choice]);
  const chips = <K extends 'shot' | 'camera' | 'light'>(label: string, key: K, list: ReadonlyArray<readonly [string, string]>) => <div className="field"><span className="lab">{label}</span><div className="chips" role="group" aria-label={label}>{list.map(([id, name]) => <button key={id} type="button" className={`btn ${choice[key] === id ? 'main' : 'plain'}`} aria-pressed={choice[key] === id} onClick={() => pick({ [key]: id })}>{name}</button>)}</div></div>;
  const make = () => run('make', async () => {
    const d = await ask<{ job: string; seconds: number }>({ do: 'make', prompt, seconds, image });
    setClips((list) => keep([{ job: d.job, prompt, seconds, status: 'working' }, ...list])); setWallet((w) => w && { ...w, seconds: d.seconds });
  });
  const buy = (pack: string) => run(pack, async () => { location.href = (await ask<{ url: string }>({ do: 'checkout', pack })).url; });
  const use = (clip: Clip) => run(clip.job, async () => {
    const id = into || (await call<Reviewed>('/films', 'POST', { structure: 'problem-solution', formats: ['reel'], ai: false })).film.id;
    const { id: _i, updatedAt: _u, version, ...film } = (await call<Reviewed>(`/films/${id}`)).film as Saved<Film> & { version?: number };
    const scene = { id: `ai-${clip.job.slice(0, 8)}-${Date.now()}`, role: 'AI video', headline: '', visual: 'footage', assets: [clip.asset], from: 0, seconds: clip.seconds, tone: 'dark' };
    await call(`/films/${id}`, 'PUT', { ...film, version, scenes: [scene, ...(into ? film.scenes : film.scenes.slice(1))] });
    go(`films/${id}`);
  });
  const left = wallet?.seconds ?? 0;

  return <Page title="AI *video*" lead="Real moving footage in 4K for your films, from a photo or a description. Paid by the second; there is no free use.">
    {!proof().pass || (!wallet && error.startsWith('Sign in')) ? <section className="flow"><h2>Sign in to use AI video</h2><SignUpForm /></section> : !wallet ? <Problem>{error}</Problem> : <>
      {!wallet.ready ? <p>AI video is not on sale yet. You can still set up your shot.</p> : <section>
        <h2>{left} seconds left</h2>
        <div className="row">{wallet.packs.map((p) => <Button key={p.id} kind={left ? 'plain' : 'main'} busy={busy === p.id} onClick={() => buy(p.id)}>Buy {p.seconds} seconds for {p.price}</Button>)}</div>
        <p className="dim">A pack also keeps your studio open for 90 days. You are charged when you pay. We do not refund a change of mind; if a clip fails, its seconds come back.</p>
      </section>}
      <form className="flow" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        <h2>1. Choose the shot</h2>
        {chips('Kind of shot', 'shot', SHOTS.map((s) => [s.id, s.name] as const))}
        <div className="grid">
          <Field label={`Show ${SHOTS.find((s) => s.id === choice.shot)!.what}`}><input data-suggest="service" maxLength={120} value={choice.subject} placeholder="sourdough bread" onChange={(e) => pick({ subject: e.target.value })} /></Field>
          <Field label="Where"><input data-suggest="text" maxLength={120} value={choice.place} placeholder="in a small bakery at dawn" onChange={(e) => pick({ place: e.target.value })} /></Field>
        </div>
        {chips('Camera', 'camera', CAMERAS.map((c) => [c[0], c[1]] as const))}
        {chips('Light', 'light', LIGHTS.map((c) => [c[0], c[1]] as const))}
        <h2>2. Check the description</h2>
        <Field label="What the video maker is told" hint="Change anything you like. Words and logos are added by your film, not here."><textarea rows={4} maxLength={800} required value={prompt} placeholder="Say what you are showing above and this fills in." onChange={(e) => setPrompt(e.target.value)} /></Field>
        <Field label="Start from your photo (optional)" hint="The clip begins with your real photo. Your photo and description are sent to our video provider."><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return setImage(''); void shrink(f).then(setImage, () => setError('That picture could not be read.')); }} /></Field>
        {image && <img className="shotphoto" src={image} alt="Your starting photo" />}
        <h2>3. Make it</h2>
        <Field label="Length"><select value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>{[4, 6, 8].map((n) => <option key={n} value={n}>{n} seconds</option>)}</select></Field>
        <Button type="submit" kind="main" busy={busy === 'make'} disabled={!wallet.ready || left < seconds}>Make the clip, {seconds} seconds</Button>
        {wallet.ready && left < seconds && <p className="dim">You need {seconds - left} more seconds. Buy a pack above.</p>}
      </form>
      <Problem>{error}</Problem>
      {clips.length > 0 && <section><h2>Your clips</h2>
        <Field label="Put a clip at the start of"><select value={into} onChange={(e) => setInto(e.target.value)}><option value="">A new film</option>{films.data?.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}</select></Field>
        <ul className="clips">{clips.map((c) => <li key={c.job}>{c.asset && <video controls playsInline preload="metadata" src={file(`/assets/${c.asset}`)} />}<span>{c.prompt}</span><span className="dim">{c.seconds} s. {c.status === 'working' ? 'Making it. This takes a few minutes.' : c.status === 'failed' ? 'It did not work. Your seconds are back.' : 'Ready'}</span><span className="row">{c.status === 'done' && <><Button kind="main" busy={busy === c.job} onClick={() => use(c)}>Use in a film</Button><a className="btn plain" href={file(`/assets/${c.asset}`)} download={`clip-${c.job.slice(0, 8)}.mp4`}>Download</a></>}<Button kind="plain" onClick={() => { setPrompt(c.prompt); setSeconds(c.seconds); }}>Make it again</Button></span></li>)}</ul>
      </section>}
    </>}
  </Page>;
}
