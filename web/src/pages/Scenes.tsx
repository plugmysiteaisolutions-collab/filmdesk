import { useState } from 'react';
import { aiPrompt, applyReply, insertPart, missingParts, otherLines, reword, sceneFor, scriptOf } from '../../../src/core/scenes.ts';
import { LOOP_WHY } from '../../../src/core/loop.ts';
import { WHY } from '../../../src/core/shop.ts';
import { whyIn } from '../../../src/core/workflows.ts';
import { shotFor } from '../../../src/core/filming.ts';
import { backend } from '../api.ts';
import { FillAll, type Library, type Patch, picturesOf, SceneMedia } from '../Media.tsx';
import { AiChoice, Suggest } from '../Suggest.tsx';
import { type Brand, type Film, type Options, type Reviewed } from '../api.ts';
import { Frame, Player } from '../Preview.tsx';
import { Button, copy, Field } from '../ui.tsx';

type Scene = Film['scenes'][number];
const newId = () => crypto.randomUUID?.() ?? `s${Date.now()}`;

/** The whole film, one scene under the next: what each is for, what it says and what to change. */
export function SceneByScene({ film, brand, look, format, lib, patch, checks, options, edit, open }: { film: Film; brand: Brand; look: Brand; format: Options['formats'][number]; lib: Library; patch: Patch; checks: Reviewed['checks']; options: Options; edit: (x: Partial<Film>) => void; open: (i: number) => void }) {
  const [now, setNow] = useState(0), at = Math.min(now, film.scenes.length - 1);
  const set = (i: number, x: Partial<Scene>) => patch(film.scenes[i]!.id, () => x), assets = lib.data, pictured = film.scenes.filter((s) => picturesOf(s).length).length;
  const move = (i: number, to: number) => { const list = [...film.scenes]; list.splice(to, 0, ...list.splice(i, 1)); edit({ scenes: list }); };
  // A part is only offered when there is something true to put in it: credibility needs a proven fact.
  const missing = film.workflow ? [] : missingParts(film).filter((p) => sceneFor(p, brand, 'x')), total = film.scenes.reduce((n, s) => n + s.seconds, 0);
  return <section className="bys" aria-label="Scene by scene">
    <div className="order-check"><p><b>{film.scenes.length} scenes, {Math.round(total)} seconds.</b> {missing.length ? 'A film usually also has:' : film.workflow ? 'In the order this workflow builds it.' : 'Every part of the story is here.'}</p>
      {missing.map((p) => <button key={p} type="button" className="btn plain" title={WHY[p]} disabled={film.scenes.length >= 24} onClick={() => { const s = sceneFor(p, brand, newId()); if (s) edit({ scenes: insertPart(film.scenes, s) }); }}>Add {p.toLowerCase()}</button>)}</div>
    <div className="pictures-bar"><p><b>{pictured} of {film.scenes.length}</b> scenes have your picture.{pictured < film.scenes.length && ' Your own photos and clips are what make people stop.'}</p><div className="acts"><FillAll scenes={film.scenes} lib={lib} patch={patch} /><a className="btn plain" href="#make" onClick={(e) => { e.preventDefault(); document.querySelector('.make')?.scrollIntoView({ behavior: 'smooth' }); }}>Make the video</a></div></div>
    {backend.live && <AiChoice />}
    <div className="play-all">
      <Player film={film} brand={look} format={format} assets={assets} scene={at} onScene={setNow} />
      <div className="timeline" role="group" aria-label="Jump to a scene">{film.scenes.map((s, i) => <button key={s.id} type="button" style={{ flex: s.seconds }} aria-current={i === at} title={`${i + 1}. ${s.role}, ${s.seconds} seconds`} onClick={() => setNow(i)}>{i + 1}</button>)}</div>
    </div>
    <AiHelper film={film} brand={brand} edit={edit} />
    <ol>{film.scenes.map((s, i) => { const lines = otherLines(s.role, brand).filter((x) => x !== s.headline); return <li key={s.id}>
      <button type="button" className="shot" aria-label={`Edit pictures for scene ${i + 1}`} onClick={() => open(i)}><Frame scene={s} brand={look} format={format} assets={assets} /></button>
      <div className="flow tight">
        <header><h3>{i + 1}. {s.role}</h3><p className="dim">{whyIn(film.workflow, s.role) ?? WHY[s.role] ?? LOOP_WHY[s.role] ?? options.visuals[s.visual]}</p></header>
        {checks.filter((c) => c.scene === s.id).map((c, n) => <p key={n} className={`note ${c.level}`}><b>{c.level === 'fix' ? 'Fix: ' : 'Better: '}</b>{c.text}</p>)}
        {shotFor(film.workflow, s.role) && <p className="shot-tip"><b>Film this:</b> {shotFor(film.workflow, s.role)}</p>}
        <SceneMedia scene={s} at={i} lib={lib} patch={patch} />
        <Field label="Words on screen"><textarea data-suggest="line" rows={2} maxLength={140} value={s.headline} onChange={(e) => set(i, reword(s, e.target.value))} /></Field>
        {lines.length > 0 && <details><summary>Other lines that work here</summary><div className="lines-pick">{lines.map((x) => <button key={x} type="button" className="btn plain" onClick={() => set(i, reword(s, x))}>{x.replaceAll('*', '')}</button>)}</div></details>}
        {backend.live && <Suggest business={`${brand.name}: ${brand.what}`} part={s.role} line={s.headline} script={scriptOf(film.title, film.scenes, i)} pick={(x) => set(i, reword(s, x.slice(0, 140)))} />}
        <div className="grid"><Field label="Small text"><input data-suggest="text" maxLength={160} value={s.sub} onChange={(e) => set(i, { sub: e.target.value })} /></Field><Field label="Voice line"><input maxLength={400} value={s.voice} onChange={(e) => set(i, { voice: e.target.value })} /></Field></div>
        <div className="grid three"><Field label="Picture"><select value={s.visual} onChange={(e) => set(i, { visual: e.target.value as Scene['visual'] })}>{Object.keys(options.visuals).map((v) => <option key={v} value={v}>{v[0]!.toUpperCase() + v.slice(1)}</option>)}</select></Field><Field label="Seconds"><input type="number" min={1} max={20} step={0.5} value={s.seconds} onChange={(e) => { const n = Number(e.target.value); if (n >= 1 && n <= 20) set(i, { seconds: n }); }} /></Field></div>
        <div className="acts"><Button onClick={() => open(i)}>Lists and layout</Button><Button kind="quiet" disabled={i === 0} onClick={() => move(i, i - 1)}>Move up</Button><Button kind="quiet" disabled={i === film.scenes.length - 1} onClick={() => move(i, i + 1)}>Move down</Button><Button kind="quiet" disabled={film.scenes.length >= 24} onClick={() => edit({ scenes: film.scenes.flatMap((x, n) => (n === i ? [x, { ...x, id: newId() }] : [x])) })}>Copy</Button><Button kind="danger" disabled={film.scenes.length === 1} onClick={() => edit({ scenes: film.scenes.filter((_, n) => n !== i) })}>Remove</Button></div>
      </div></li>; })}</ol>
    <div className="acts"><Button disabled={film.scenes.length >= 24} onClick={() => edit({ scenes: [...film.scenes.slice(0, -1), { id: newId(), role: 'Extra', visual: 'words', headline: 'Say it *here*', sub: '', voice: '', seconds: 3, from: 0, items: [], assets: [], tone: 'dark' }, film.scenes.at(-1)!] })}>Add a scene before the ending</Button></div>
  </section>;
}

function AiHelper({ film, brand, edit }: { film: Film; brand: Brand; edit: (x: Partial<Film>) => void }) {
  const [reply, setReply] = useState(''), [note, setNote] = useState('');
  return <details className="more"><summary>Improve the script with ChatGPT, Claude or your own AI</summary><div className="flow tight">
    <p>Copy the request, paste it into your assistant, then paste its answer here. Nothing is sent from this page.</p>
    <div className="acts"><Button onClick={(e) => void copy(aiPrompt(film, brand), e.currentTarget)}>Copy the request</Button></div>
    <Field label="Paste the answer"><textarea rows={5} value={reply} onChange={(e) => setReply(e.target.value)} /></Field>
    <div className="acts"><Button kind="main" disabled={!reply.trim()} onClick={() => { const r = applyReply(film, reply); if (r.changed) { edit({ scenes: r.scenes }); setReply(''); } setNote(r.changed ? `Updated ${r.changed} ${r.changed === 1 ? 'scene' : 'scenes'}. Read them before you make the video.` : 'No lines matched. Ask it to reply in the same format.'); }}>Use these lines</Button></div>
    {note && <p role="status">{note}</p>}</div></details>;
}
