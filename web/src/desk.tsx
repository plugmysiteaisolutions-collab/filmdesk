import '@fontsource-variable/archivo';
import '@fontsource/anton';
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
const GOALS = ['More people through the door', 'Launch something new', 'Sell a slow item', 'Get bookings', 'Hire staff'];
type Found = { searches: { platform: keyof typeof NAMES; query: string; why: string; items: Item[] }[]; ideas: { cares: string; lines: { line: string; why: string }[] } };
const REPOS = [['pbakaus/impeccable', 'Self review'], ['Leonxlnx/taste-skill', 'Landing pages'], ['Nutlope/hallmark', 'Brand pages'], ['emilkowalski/skills', 'Motion polish'], ['anthropics/skills', 'Official skills'],
  ['flohoeller/affectui', 'Components'], ['LeoStehlik/no-slop-ui', 'Dashboards'], ['agshinrajabov/no-slop-design', 'Moodboard first'], ['nextlevelbuilder/ui-ux-pro-max-skill', 'UX rules'],
  ['prathameshagrawal/design-anti-slop', 'Layout structure']] as const;

function Desk() {
  const [me, setMe] = useState<Me | null>(null), [business, setBusiness] = useState(() => localStorage.getItem('filmdesk.business') ?? ''), [want, setWant] = useState(''), [audience, setAudience] = useState(''), [copied, setCopied] = useState(''), [prompt, setPrompt] = useState('');
  const [found, setFound] = useState<Found | null>(null), [answer, setAnswer] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { ask<Me>({ action: 'status' }).then(setMe, (e: Error) => setError(e.message)); }, []);
  const run = async (work: () => Promise<void>) => { setBusy(true); setError(''); try { await work(); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const n = (v: number | null, what: string) => (v === null ? '' : `${v.toLocaleString()} ${what}`);
  return (
    <main>
      <div className="stage">
        <header><a href="/">Filmdesk</a><a href="/studio">Studio</a></header>
        <h1>Find your <em>first three seconds</em></h1>
        <p>Say who you are and what you want. We work out what your customers are watching, then write openings for you.</p>
      </div>
      {me && !me.paid && <section><h2>Part of the paid plan</h2><p>Already paid? Open the studio and sign in or enter your code, then come back.</p><a className="go" href="/studio">Open the studio</a></section>}
      {me?.paid && (
        <form onSubmit={(e) => { e.preventDefault(); localStorage.setItem('filmdesk.business', business); void run(async () => setFound(await ask({ action: 'search', business, audience, want }))); }}>
          <label><b>1</b>Your business<input value={business} onChange={(e) => setBusiness(e.target.value)} placeholder="coffee shop in Daly City" maxLength={200} required minLength={2} /></label>
          <label><b>2</b>Who is it for?<input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="commuters and students nearby" maxLength={160} /></label>
          <label><b>3</b>What do you want?<input value={want} onChange={(e) => setWant(e.target.value)} placeholder="fill the slow afternoons" maxLength={300} /></label>
          <div className="row" role="group" aria-label="Common goals">{GOALS.map((g) => <button type="button" key={g} aria-pressed={want === g} onClick={() => setWant(g)}>{g}</button>)}</div>
          <button className="go big" disabled={busy}>{busy ? 'Researching…' : 'Research now'}</button>
          {busy && <p className="working" role="status">Planning searches, reading what is popular, writing your openings</p>}
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {found && (
        <>
          {!!found.ideas.lines.length && (
            <div className="frames">{found.ideas.lines.map((x, i) => (
              <figure key={i}>
                <div className="frame"><span>{i + 1}</span><strong>{x.line}</strong><button type="button" onClick={() => { void navigator.clipboard.writeText(x.line); setCopied(x.line); }}>{copied === x.line ? 'Copied' : 'Copy'}</button></div>
                <figcaption>{x.why}</figcaption>
              </figure>
            ))}</div>
          )}
          {found.ideas.cares && <section><h2>What they care about</h2><p>{found.ideas.cares}</p><p className="dim">Written by AI. Check before you publish.</p></section>}
          <section>
            <h2>What we looked up</h2>
            {found.searches.map((s) => (
              <details key={`${s.platform} ${s.query}`}>
                <summary><span className="tag on">{NAMES[s.platform]}</span> {s.query} <small>{s.why}</small></summary>
                {!s.items.length && <p>Nothing came back for this one.</p>}
                <ol>{s.items.map((x, i) => <li key={i}>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer nofollow">{x.title || x.url}</a> : x.title}<small>{[x.author, n(x.views, 'views'), n(x.likes, 'likes'), n(x.comments, 'comments')].filter(Boolean).join(' · ')}</small></li>)}</ol>
              </details>
            ))}
          </section>
        </>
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
