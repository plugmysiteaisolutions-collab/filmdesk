import '@fontsource-variable/archivo';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { proof } from './trial.ts';
import './desk.css';

type Item = { title: string; url: string; author: string; views: number | null; likes: number | null; comments: number | null };
type Me = { paid: boolean; admin: boolean; switched?: Record<string, boolean> };
async function ask<T>(body: object): Promise<T> {
  const r = await fetch('/api/research', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), ...body }) }).catch(() => null);
  const d = (await r?.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!r?.ok || !d) throw new Error(d?.error ?? 'We could not reach the site. Try again.');
  return d;
}
const NAMES = { tiktok: 'TikTok', youtube: 'YouTube', reddit: 'Reddit' } as const;
const REPOS = [['pbakaus/impeccable', 'Self review'], ['Leonxlnx/taste-skill', 'Landing pages'], ['Nutlope/hallmark', 'Brand pages'], ['emilkowalski/skills', 'Motion polish'], ['anthropics/skills', 'Official skills'],
  ['flohoeller/affectui', 'Components'], ['LeoStehlik/no-slop-ui', 'Dashboards'], ['agshinrajabov/no-slop-design', 'Moodboard first'], ['nextlevelbuilder/ui-ux-pro-max-skill', 'UX rules'],
  ['prathameshagrawal/design-anti-slop', 'Layout structure']] as const;

function Desk() {
  const [me, setMe] = useState<Me | null>(null), [platform, setPlatform] = useState<keyof typeof NAMES>('tiktok'), [query, setQuery] = useState(''), [prompt, setPrompt] = useState('');
  const [found, setFound] = useState<{ items: Item[]; ideas: string } | null>(null), [answer, setAnswer] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { ask<Me>({ action: 'status' }).then(setMe, (e: Error) => setError(e.message)); }, []);
  const run = async (work: () => Promise<void>) => { setBusy(true); setError(''); try { await work(); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const n = (v: number | null, what: string) => (v === null ? '' : `${v.toLocaleString()} ${what}`);
  return (
    <main>
      <header><a href="/">Filmdesk</a><a href="/studio">Studio</a></header>
      <h1>Research</h1>
      <p>See what people are watching and saying about your topic, then get opening lines written from it.</p>
      {me && !me.paid && <section><h2>Part of the paid plan</h2><p>Already paid? Open the studio and sign in or enter your code, then come back.</p><a className="go" href="/studio">Open the studio</a></section>}
      {me?.paid && (
        <form onSubmit={(e) => { e.preventDefault(); void run(async () => setFound(await ask({ action: 'search', platform, query }))); }}>
          <div className="row" role="group" aria-label="Where to look">{Object.entries(NAMES).map(([id, name]) => <button type="button" key={id} aria-pressed={platform === id} onClick={() => setPlatform(id as keyof typeof NAMES)}>{name}</button>)}</div>
          <div className="row"><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="coffee shop opening" aria-label="Topic" maxLength={100} required minLength={2} /><button className="go" disabled={busy}>{busy ? 'Looking…' : 'Research now'}</button></div>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {found && (
        <section>
          <h2>Popular now</h2>
          {!found.items.length && <p>Nothing came back for that topic.</p>}
          <ol>{found.items.map((x, i) => <li key={i}>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer nofollow">{x.title || x.url}</a> : x.title}<small>{[x.author, n(x.views, 'views'), n(x.likes, 'likes'), n(x.comments, 'comments')].filter(Boolean).join(' · ')}</small></li>)}</ol>
          {found.ideas && <><h2>Ideas for you</h2><p className="dim">Written by AI. Check before you publish.</p><pre>{found.ideas}</pre></>}
        </section>
      )}
      {me?.admin && (
        <section>
          <h2>Team lab</h2>
          <p className="row">{Object.entries(me.switched ?? {}).map(([k, on]) => <span key={k} className={on ? 'tag on' : 'tag'}>{k}: {on ? 'on' : 'off'}</span>)}</p>
          <form onSubmit={(e) => { e.preventDefault(); void run(async () => setAnswer((await ask<{ text: string }>({ action: 'lab', prompt })).text)); }}>
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Try an idea" placeholder="Try an idea: a 15 second story for a barber shop, scene by scene" maxLength={1500} required />
            <div className="row"><button className="go" disabled={busy}>Try it</button></div>
          </form>
          {answer && <pre>{answer}</pre>}
          <h3>Design references</h3>
          <ul>{REPOS.map(([repo, use]) => <li key={repo}><a href={`https://github.com/${repo}`} target="_blank" rel="noopener noreferrer">{repo}</a><small>{use}</small></li>)}</ul>
        </section>
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><Desk /></StrictMode>);
