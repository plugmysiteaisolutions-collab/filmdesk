import { useMemo, useState } from 'react';
import { DEMOS, JOBS, makeBrand, makeFilm, services, story } from '../../../src/core/shop.ts';
import { call, type Film, go, type Options, type Saved, useAction, useData } from '../api.ts';
import { Player } from '../Preview.tsx';
import { access, proof } from '../trial.ts';
import { Button, Page, Problem } from '../ui.tsx';
import { Evidence } from './Evidence.tsx';

const picture = (id: string) => `${import.meta.env.BASE_URL}demo/${id}/1.jpg`;

/** Each story as a playing film beside its whole script. */
export function StoriesPage() {
  const [show, setShow] = useState('marrowlane'), picked = DEMOS.find((d) => d.id === show) ?? DEMOS[0]!;
  return <Page title="Stories" lead="A finished film for your line of work. Choose your sector, read the script, then make it yours.">
    <div><p className="hint">{DEMOS.length} sectors. Scroll sideways →</p>
      <ul className="stories storyrow">{DEMOS.map((d) => <li key={d.id}><button type="button" className="styletile" aria-pressed={d.id === picked.id} onClick={() => setShow(d.id)}><img src={picture(d.id)} alt="" loading="lazy" /><b>{story(d.make.story).name}</b></button></li>)}</ul></div>
    <Shown key={picked.id} id={picked.id} />
    <Evidence />
    <p className="hint">Example businesses are fictional.</p>
  </Page>;
}

function Shown({ id }: { id: string }) {
  const d = DEMOS.find((x) => x.id === id)!, brand = useMemo(() => makeBrand(d.make), [d]), first = useMemo(() => makeFilm(d.make), [d]);
  const [film, setFilm] = useState(first), [at, setAt] = useState(0), [ai, setAi] = useState<{ at: number; lines: string[] }>(), { data: options } = useData<Options>('/options'), { busy, error, run } = useAction();
  const reel = options?.formats.find((f) => f.id === 'reel'), now = film.scenes[at] ?? film.scenes[0]!, paid = access().paid;
  const set = (i: number, x: Partial<Film['scenes'][number]>) => setFilm((f) => ({ ...f, scenes: f.scenes.map((s, n) => (n === i ? { ...s, ...x } : s)) }));
  const make = () => run('go', async () => {
    const { film: made } = await call<{ film: Saved<Film> }>('/films/from-story', 'POST', { story: d.make.story }), { id: to, updatedAt: _u, ...was } = made;
    // Only the lines they changed here replace the ones written for their own company.
    await call(`/films/${to}`, 'PUT', { ...was, scenes: was.scenes.map((s, i) => { const a = first.scenes[i], b = film.scenes[i]; return a && b && b.role === s.role ? { ...s, ...(a.headline !== b.headline ? { headline: b.headline } : {}), ...(a.sub !== b.sub ? { sub: b.sub } : {}) } : s; }) });
    go(`films/${to}`);
  });
  const suggest = () => run('ai', async () => {
    const r = await fetch('/api/suggest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), business: `${brand.name}: ${services(d.make).join(', ')}`, part: now.role, line: now.headline }) });
    const got = (await r.json().catch(() => ({}))) as { lines?: string[]; error?: string };
    if (!got.lines) throw new Error(got.error ?? 'Suggestions did not work just now. Try again.');
    setAi({ at, lines: got.lines });
  });
  // Only this sector's own lines, so a hiring film is never offered a plumber's opening.
  const own = story(d.make.story), first1 = services(d.make)[0] ?? own.name;
  const ready = (now.role === 'Hype' ? own.openings.map((o) => o[1]) : now.role === 'Demo' ? own.demos.map((x) => x[1]) : []).map((x) => x.replace('{first}', first1)).filter((x) => x !== now.headline);
  const pick = (x: string) => <button key={x} type="button" className="btn plain" onClick={() => set(at, { headline: x })}>{x.replaceAll('*', '')}</button>;
  return <section className="shown"><div className="sechead"><div><h2>{JOBS[d.make.story]}</h2><p className="hint">{story(d.make.story).for}. Example: {d.make.name}</p></div><Button kind="main" busy={busy === 'go'} onClick={() => void make()}>Make mine like this</Button></div>
    <div className="built">
      <div>{reel && <Player film={film} brand={brand} format={reel} assets={[]} scene={at} onScene={setAt} auto />}</div>
      <div><p className="hint">The whole script. Tap a line to jump there. Change the words and the film changes.</p>
        <ol className="script1">{film.scenes.map((s, i) => <li key={s.id} className={i === at ? 'on' : undefined} aria-current={i === at ? 'true' : undefined}>
          <button type="button" onClick={() => setAt(i)} aria-label={`Show scene ${i + 1}, ${s.role}`}><i>{i + 1}</i><span>{s.role}</span></button>
          <div><input aria-label={`Scene ${i + 1} words`} maxLength={140} value={s.headline.replaceAll('*', '')} onFocus={() => setAt(i)} onChange={(e) => set(i, { headline: e.target.value })} />
            {(s.sub || s.items.length > 0) && <small>{[s.sub, ...s.items.map((x) => x.replaceAll('|', ':'))].filter(Boolean).join(' · ')}</small>}
            {i === at && <div className="ideas">{ready.length > 0 && <div className="lines-pick">{ready.map(pick)}</div>}
              {paid ? <Button kind="quiet" busy={busy === 'ai'} onClick={() => void suggest()}>Suggest with AI</Button> : <a href="#plan">AI suggestions come with the paid plan</a>}
              {ai?.at === i && <div className="lines-pick" aria-label="Suggested by AI">{ai.lines.map(pick)}</div>}</div>}</div></li>)}</ol>
        <Problem>{error}</Problem></div>
    </div></section>;
}
