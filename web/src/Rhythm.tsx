import { useEffect, useRef, useState } from 'react';
import { described, type Kept, type NoteId, NOTES, type Rhythm, STARTS } from '../../src/core/rhythm.ts';
import { call, type Saved, useAction, useData } from './api.ts';
import { Button, Field, Problem } from './ui.tsx';

/** The rhythm someone works towards. `id` is empty for one of our own starting points, until they first say something about a clip. */
export type Chosen = { id: string; start: string; name: string; rhythm: Rhythm; designs: Record<string, number> };
const chosen = (k: Saved<Kept>): Chosen => ({ id: k.id, start: '', name: k.name, rhythm: k.rhythm, designs: k.designs });

/** Pick a rhythm, or learn one from a video. The video is only measured. */
export function Rhythms({ on, set, free, setFree }: { on: Chosen | undefined; set: (c: Chosen | undefined) => void; free: boolean; setFree: (b: boolean) => void }) {
  const { data, load } = useData<Saved<Kept>[]>('/formats'), [got, setGot] = useState<{ rhythm: Rhythm; name: string }>(), [note, setNote] = useState(''), { busy, error, run } = useAction(), quit = useRef<AbortController>(null);
  useEffect(() => () => quit.current?.abort(), []);
  const learn = (f: File) => run('watch', async () => {
    const stop = (quit.current = new AbortController()); setGot(undefined);
    try { const { watch } = await import('./local/watch.ts'); setGot({ rhythm: await watch(f, setNote, stop.signal), name: f.name.replace(/\.[^.]+$/, '').slice(0, 60) }); } catch (e) { if (!stop.signal.aborted) throw e; } finally { setNote(''); }
  });
  const keep = () => run('keep', async () => { const k = await call<Saved<Kept>>('/formats', 'POST', { name: got!.name, from: 'video', rhythm: got!.rhythm }); setGot(undefined); await load(); set(chosen(k)); });
  return <div className="rhythms fits"><b>Rhythm</b><p className="dim">Choose how fast your clips move. An agent cuts your video, checks it against this rhythm and keeps fixing it until it cannot get closer.</p>
    <div className="acts"><button type="button" aria-pressed={!on} onClick={() => set(undefined)}><b>No agent</b><span>The design decides the pace.</span></button>
      {STARTS.map((s) => <button type="button" key={s.id} aria-pressed={on?.start === s.id} onClick={() => set({ id: '', start: s.id, name: s.name, rhythm: s.rhythm, designs: {} })}><b>{s.name}</b><span>{s.about}</span></button>)}
      {data?.map((k) => <button type="button" key={k.id} aria-pressed={on?.id === k.id} onClick={() => set(chosen(k))}><b>{k.name}</b><span>{described(k.rhythm)[0]}{k.notes.length ? `. Learned from ${k.notes.length} ${k.notes.length === 1 ? 'note' : 'notes'} of yours` : ''}.</span></button>)}</div>
    {busy === 'watch' ? <div className="acts"><p className="note" role="status">{note || 'Opening it'}</p><Button onClick={() => quit.current?.abort()}>Cancel</Button></div>
      : <div className="acts"><label className="btn plain">Learn from a video you like<input type="file" className="hide" aria-label="Learn from a video you like" accept="video/mp4,video/quicktime,video/webm" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void learn(f); }} /></label>{on?.id && <Button kind="quiet" onClick={() => { if (confirm(`Remove "${on.name}"? What it learned is lost.`)) void run('del', async () => { await call(`/formats/${on.id}`, 'DELETE'); set(undefined); await load(); }); }}>Remove this one</Button>}</div>}
    <p className="dim">We measure its cuts, captions and zooms on your computer, and keep only those numbers. Its pictures, words and sound are never copied.</p>
    {got && <section className="learned"><h3>What we measured</h3><Lines r={got.rhythm} /><div className="inline"><Field label="Name this rhythm"><input maxLength={60} value={got.name} onChange={(e) => setGot({ ...got, name: e.target.value })} /></Field></div><div className="acts"><Button kind="main" busy={busy === 'keep'} disabled={!got.name.trim()} onClick={() => void keep()}>Save and use it</Button><Button kind="quiet" onClick={() => setGot(undefined)}>Forget it</Button></div></section>}
    {on && !got && <><Lines r={on.rhythm} /><label className="check"><input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} />Let the agent pick the design too</label></>}<Problem>{error}</Problem></div>;
}
const Lines = ({ r }: { r: Rhythm }) => <ul className="measured">{described(r).map((l) => <li key={l}>{l}</li>)}</ul>;

export type Changed = { design: string; designName: string; like: number; start: number; steps: string[]; rounds: number; short: string[]; rhythm: Rhythm };
const pc = (n: number) => `${Math.round(n * 100)}%`;
/** What the agent did to one clip, and what the person thinks of it. */
export function Said({ on, best, set }: { on: Chosen; best: Changed; set: (c: Chosen) => void }) {
  const { busy, error, run } = useAction(), [told, setTold] = useState<NoteId[]>([]);
  const say = (note: NoteId) => run(note, async () => {
    const id = on.id || (await call<Saved<Kept>>('/formats', 'POST', { name: on.name, from: 'start', rhythm: on.rhythm })).id;
    set(chosen(await call<Saved<Kept>>(`/formats/${id}/notes`, 'POST', { note, design: best.design, made: best.rhythm }))); setTold([...told, note]);
  });
  return <div className="agentsaid"><details><summary>What the agent did: {pc(best.like)} like “{on.name}”</summary><p>Design: {best.designName}. {best.rounds ? `The first cut was ${pc(best.start)} like it. It went again ${best.rounds} ${best.rounds === 1 ? 'time' : 'times'}.` : 'The first cut was already the closest it could get.'}</p>{best.steps.length > 0 && <ul>{best.steps.map((x) => <li key={x}>{x}</li>)}</ul>}{best.short.map((s) => <p key={s} className="dim">{s}</p>)}</details>
    <div className="acts" role="group" aria-label="What do you think of this clip?">{NOTES.map((n) => <button type="button" key={n.id} aria-pressed={told.includes(n.id)} disabled={!!busy || told.includes(n.id)} onClick={() => void say(n.id)}>{n.name}</button>)}</div>
    {told.length > 0 && <p role="status" className="dim">Noted. Your next clips with “{on.name}” start from this.</p>}<Problem>{error}</Problem></div>;
}
