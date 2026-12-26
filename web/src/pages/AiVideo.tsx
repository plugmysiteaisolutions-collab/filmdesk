import { useCallback, useEffect, useState } from 'react';
import { call, type Film, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { proof } from '../trial.ts';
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
  const [wallet, setWallet] = useState<{ ready: boolean; seconds: number; packs: Pack[] }>(), [clips, setClips] = useState(stored), [prompt, setPrompt] = useState(''), [seconds, setSeconds] = useState(8), [image, setImage] = useState('');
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

  return <Page title="AI video" lead="Real moving footage in 4K for your films, from a photo or a description. Paid by the second; there is no free use.">
    {!proof().pass ? <p>Sign in with your email and phone to use AI video. <a href="#account">Your account</a></p> : !wallet ? <Problem>{error}</Problem> : <>
      {!wallet.ready ? <p>AI video is not on sale yet.</p> : <section>
        <h2>{left} seconds left</h2>
        <div className="row">{wallet.packs.map((p) => <Button key={p.id} kind={left ? 'plain' : 'main'} busy={busy === p.id} onClick={() => buy(p.id)}>Buy {p.seconds} seconds for {p.price}</Button>)}</div>
        <p className="dim">A pack also keeps your studio open for 90 days. You are charged when you pay. We do not refund a change of mind; if a clip fails, its seconds come back.</p>
      </section>}
      {wallet.ready && left > 0 && <form className="flow" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        <Field label="What happens in the shot" hint="Say who, where, what moves and how the camera moves. Words and logos are added by your film, not here."><textarea rows={3} maxLength={800} required value={prompt} placeholder="A baker slides a tray of bread from the oven, steam rising, camera moving slowly closer" onChange={(e) => setPrompt(e.target.value)} /></Field>
        <Field label="Start from your photo (optional)" hint="Your photo and description are sent to our video provider to make the clip."><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return setImage(''); void shrink(f).then(setImage, () => setError('That picture could not be read.')); }} /></Field>
        <Field label="Length"><select value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>{[4, 6, 8].map((n) => <option key={n} value={n}>{n} seconds</option>)}</select></Field>
        <Button type="submit" kind="main" busy={busy === 'make'} disabled={left < seconds}>Make the clip, {seconds} seconds</Button>
      </form>}
      <Problem>{error}</Problem>
      {clips.length > 0 && <section><h2>Your clips</h2>
        <Field label="Put a clip at the start of"><select value={into} onChange={(e) => setInto(e.target.value)}><option value="">A new film</option>{films.data?.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}</select></Field>
        <ul className="clips">{clips.map((c) => <li key={c.job}><span>{c.prompt}</span><span className="dim">{c.seconds} s. {c.status === 'working' ? 'Making it. This takes a few minutes.' : c.status === 'failed' ? 'It did not work. Your seconds are back.' : 'Ready'}</span>{c.status === 'done' && <Button kind="plain" busy={busy === c.job} onClick={() => use(c)}>Use in a film</Button>}</li>)}</ul>
      </section>}
    </>}
  </Page>;
}
