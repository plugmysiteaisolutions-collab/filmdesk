import { useMemo, useState } from 'react';
import { partKeys, scriptOf } from '../../../src/core/scenes.ts';
import { styled, tighten } from '../../../src/core/styles.ts';
import { DEMOS, JOBS, Make, makeBrand, makeFilm, SECTORS, type Sector, services, story, THEMES } from '../../../src/core/shop.ts';
import { type Asset, call, type Film, go, type Options, type Saved, useAction, useData } from '../api.ts';
import { Frame, Player } from '../Preview.tsx';
import { FillAll, type Patch, picturesOf, SceneMedia } from '../Media.tsx';
import { AiChoice, Suggest } from '../Suggest.tsx';
import { Button, Page, Problem } from '../ui.tsx';
import { Evidence, Market } from './Evidence.tsx';

/** What a sector's example film is made from: its hand-made example if it has one, or its own story. */
function example(s: Sector, n: number): Make {
  const shown = DEMOS.find((d) => d.make.story === s.id); if (shown) return shown.make;
  return Make.parse({ story: s.id, name: s.business ?? 'Your business', colors: THEMES[n % THEMES.length]!.colors, font: (['montserrat', 'outfit', 'sora', 'inter'] as const)[n % 4] });
}
const groups = [...new Set(SECTORS.map((s) => s.group))];
const title = (s: Sector) => story(s.id).name;

/** A hundred sectors, each with a playing film, its whole script and a marketing plan. */
export function StoriesPage() {
  const [group, setGroup] = useState('Food and drink'), [find, setFind] = useState(''), [show, setShow] = useState('food'), { data: options } = useData<Options>('/options');
  const words = find.trim().toLowerCase(), reel = options?.formats.find((f) => f.id === 'reel');
  const list = useMemo(() => SECTORS.filter((s) => (words ? `${title(s)} ${story(s.id).for} ${s.job} ${s.group}`.toLowerCase().includes(words) : s.group === (group || groups[0]))).sort((a, b) => Number(!title(a).toLowerCase().includes(words)) - Number(!title(b).toLowerCase().includes(words))), [group, words]);
  const picked = list.find((s) => s.id === show) ?? list[0];
  return <Page title="Scene by scene" lead="Pick your line of work, put your own pictures on its scenes and change the words.">
    <div className="picker">
      <div className="pickbar">
        <input data-suggest="sector" type="search" className="find" aria-label={`Search ${SECTORS.length} sectors`} placeholder={`Search ${SECTORS.length} sectors: roofing, florist…`} value={find} onChange={(e) => setFind(e.target.value)} />
        <div className="groups" role="group" aria-label="Groups">{groups.map((g) => <button key={g} type="button" className={`btn ${!words && g === (group || groups[0]) ? 'main' : 'plain'}`} onClick={() => { setGroup(g); setFind(''); setShow(''); }}>{g}</button>)}</div>
      </div>
      {!list.length ? <p>Nothing matches that. Try a shorter word.</p> : <ul className="picks">{list.map((s) => <li key={s.id}><button type="button" aria-pressed={s.id === picked?.id} onClick={() => setShow(s.id)}>{reel && <Tile sector={s} format={reel} />}<b>{title(s)}</b></button></li>)}</ul>}
    </div>
    {picked && <Shown key={picked.id} sector={picked} />}
    <Evidence />
    <p className="hint">Example businesses are fictional. Marketing plans are our suggestions, not measured results.</p>
  </Page>;
}

function Tile({ sector, format }: { sector: Sector; format: Options['formats'][number] }) {
  const make = useMemo(() => example(sector, SECTORS.indexOf(sector)), [sector]), brand = useMemo(() => makeBrand(make), [make]), film = useMemo(() => makeFilm(make), [make]);
  return <Frame scene={film.scenes[0]!} brand={brand} format={format} label="" />;
}

function Shown({ sector }: { sector: Sector }) {
  const make_ = useMemo(() => example(sector, SECTORS.indexOf(sector)), [sector]), brand = useMemo(() => makeBrand(make_), [make_]);
  // Three openings, two lengths and two paces make twelve cuts of the same story.
  const build = (v: { opening: number; length: 'full' | 'short' | 'loop'; quick: boolean }) => { const f = makeFilm({ ...make_, opening: v.opening, length: v.length }); return v.quick ? { ...f, scenes: tighten(f.scenes) } : f; };
  const [version, setVersion] = useState({ opening: 0, length: 'full' as 'full' | 'short' | 'loop', quick: true }), first = useMemo(() => build(version), [make_, version]);
  const [film, setFilm] = useState(() => build(version)), [at, setAt] = useState(0), { data: options } = useData<Options>('/options'), { busy, error, run } = useAction();
  const reel = options?.formats.find((f) => f.id === 'reel'), now = film.scenes[at] ?? film.scenes[0]!, own = story(sector.id), plan = sector.plan;
  // Their pictures sit on top of the example script and stay when they try another opening, length or pace.
  const [mine, setMine] = useState<Record<string, Partial<Film['scenes'][number]>>>({}), assets = useData<Saved<Asset>[]>('/assets'), lib = { data: assets.data ?? [], set: assets.set };
  const keys = partKeys(film.scenes), shown = { ...film, scenes: film.scenes.map((s, i) => ({ ...s, ...mine[keys[i]!] })) }, pictured = shown.scenes.filter((s) => picturesOf(s).length).length;
  const patch: Patch = (sceneId, change) => setMine((m) => {
    const i = film.scenes.findIndex((s) => s.id === sceneId), was = { ...film.scenes[i]!, ...m[keys[i]!] }, { visual, assets: files, photo, focus, from } = { ...was, ...change(was) };
    return { ...m, [keys[i]!]: { visual, assets: files, photo, focus, from } };
  });
  const set = (i: number, x: Partial<Film['scenes'][number]>) => setFilm((f) => ({ ...f, scenes: f.scenes.map((s, n) => (n === i ? { ...s, ...x } : s)) }));
  const cut = (v: Partial<typeof version>) => { const next = { ...version, ...v }; setVersion(next); setFilm(build(next)); setAt(0); };
  const choice = (label: string, on: boolean, v: Partial<typeof version>) => <button type="button" className={`btn ${on ? 'main' : 'plain'}`} aria-pressed={on} onClick={() => cut(v)}>{label}</button>;
  const make = () => run('go', async () => {
    const { film: made } = await call<{ film: Saved<Film> }>('/films/from-story', 'POST', { story: sector.id, ...version }), { id: to, updatedAt: _u, ...was } = made;
    // Only the lines they changed here replace the ones written for their own company.
    await call(`/films/${to}`, 'PUT', { ...was, scenes: was.scenes.map((s, i) => { const a = first.scenes[i], b = film.scenes[i], pictures = mine[partKeys(was.scenes)[i]!]; return { ...s, ...(a && b && b.role === s.role ? { ...(a.headline !== b.headline ? { headline: b.headline } : {}), ...(a.sub !== b.sub ? { sub: b.sub } : {}) } : {}), ...pictures }; }) });
    go(`films/${to}`);
  });
  // Only this sector's own lines, so a hiring film is never offered a plumber's opening.
  const ready = (now.role === 'Hype' ? own.openings.map((o) => o[1]) : now.role === 'Demo' ? own.demos.map((x) => x[1]) : []).map((x) => x.replace('{first}', services(make_)[0] ?? own.name)).filter((x) => x !== now.headline);
  const pick = (x: string) => <button key={x} type="button" className="btn plain" onClick={() => set(at, { headline: x })}>{x.replaceAll('*', '')}</button>;
  return <section className="shown"><div className="sechead"><div><h2>{title(sector)}</h2><p className="hint">Example: {brand.name}</p></div><Button kind="main" busy={busy === 'go'} onClick={() => void make()}>Make mine like this</Button></div>
    <div className="built">
      <div>{reel && <Player film={shown} brand={styled(brand, film)} format={reel} assets={lib.data} scene={at} onScene={setAt} auto />}</div>
      <div><p className="hint">The script. Tap a line to change it, and add your own picture or clip to any scene.</p>
        <div className="pictures-bar"><p><b>{pictured} of {shown.scenes.length}</b> scenes have your picture.</p><div className="acts"><FillAll scenes={shown.scenes} lib={lib} patch={patch} /></div></div>
        <AiChoice />
        <ol className="script1">{shown.scenes.map((s, i) => <li key={s.id} className={i === at ? 'on' : undefined} aria-current={i === at ? 'true' : undefined}>
          <button type="button" onClick={() => setAt(i)} aria-label={`Show scene ${i + 1}, ${s.role}`}><i>{i + 1}</i><span>{s.role}</span></button>
          <div><input data-suggest="line" aria-label={`Scene ${i + 1} words`} maxLength={140} value={s.headline.replaceAll('*', '')} onFocus={() => setAt(i)} onChange={(e) => set(i, { headline: e.target.value })} />
            {i === at && (s.sub || s.items.length > 0) && <small>{[s.sub, ...s.items.map((x) => x.replaceAll('|', ':'))].filter(Boolean).join(' · ')}</small>}
            {i === at && <div className="ideas">{ready.length > 0 && <div className="lines-pick">{ready.map(pick)}</div>}
              <Suggest business={`${brand.name}: ${services(make_).join(', ')}`} part={now.role} line={now.headline} script={scriptOf(title(sector), shown.scenes, at)} pick={(x) => set(at, { headline: x })} /></div>}
            <div onClickCapture={() => setAt(i)}><SceneMedia scene={s} at={i} lib={lib} patch={patch} /></div></div></li>)}</ol>
        <Problem>{error}</Problem></div>
    </div>
    <div className="versions">
      {version.length !== 'loop' && <div role="group" aria-label="Script">{[0, 1, 2].map((n) => <span key={n}>{choice(`Script ${n + 1}`, version.opening === n, { opening: n })}</span>)}</div>}
      <div role="group" aria-label="Length">{choice('Full', version.length === 'full', { length: 'full' })}{choice('Short', version.length === 'short', { length: 'short' })}{choice('Story loop', version.length === 'loop', { length: 'loop' })}</div>
      <div role="group" aria-label="Pace">{choice('Quick', version.quick, { quick: true })}{choice('Calm', !version.quick, { quick: false })}</div>
    </div>
    <details className="more"><summary>Marketing plan: {sector.job || JOBS[sector.id]}</summary>
    <dl className="plan">
      <div><dt>Who buys</dt><dd>{plan.buyer}</dd></div><div><dt>What makes them look</dt><dd>{plan.trigger}</dd></div>
      <div><dt>Where they look</dt><dd className="chosen">{plan.where.map((x) => <span key={x}>{x}</span>)}</dd></div><div><dt>When it is busy</dt><dd>{plan.season}</dd></div>
      <div className="wide"><dt>Film these this week</dt><dd><ol>{plan.post.map((x) => <li key={x}>{x}</li>)}</ol></dd></div>
      <div><dt>Offer to try</dt><dd>{plan.offer}</dd></div><div><dt>Watch this number</dt><dd>{plan.measure}</dd></div>
      {plan.care && <div className="wide care"><dt>Before you post</dt><dd>{plan.care}</dd></div>}
    </dl>
    <Market group={sector.group} />
    </details>
  </section>;
}
