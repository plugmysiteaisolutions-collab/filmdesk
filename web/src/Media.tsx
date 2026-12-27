import { useState } from 'react';
import { type Asset, call, type Film, file, type Saved, useAction } from './api.ts';
import { Button, Dialog, Problem } from './ui.tsx';

type Scene = Film['scenes'][number];
export type Library = { data: Saved<Asset>[]; set: (v: Saved<Asset>[]) => void };
export type Patch = (sceneId: string, change: (s: Scene) => Partial<Scene>) => void;

/** Scenes whose picture is part of what they draw, and how many each takes. Every other kind shows a picture behind its words. */
const TAKES: Partial<Record<Scene['visual'], number>> = { footage: 1, demo: 1, website: 1, dashboard: 1, phones: 3 };
export const picturesOf = (s: Scene) => (TAKES[s.visual] ? s.assets : s.photo ? [s.photo] : []);
const ACCEPT = 'image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm';

/** The scene with this file in it. A clip on a scene of words turns it into a full-screen clip with the words on top. */
export function withMedia(s: Scene, a: Saved<Asset>, replace?: string): Partial<Scene> {
  const max = TAKES[s.visual];
  if (max) return { assets: replace ? s.assets.map((x) => (x === replace ? a.id : x)) : max === 1 ? [a.id] : [...s.assets, a.id].slice(-max) };
  return a.type.startsWith('video/') ? { visual: 'footage', assets: [a.id], photo: undefined, from: 0 } : { photo: a.id };
}
export function withoutMedia(s: Scene, id: string): Partial<Scene> {
  if (!TAKES[s.visual]) return { photo: undefined };
  const assets = s.assets.filter((x) => x !== id);
  // A full-screen scene with nothing to show goes back to words, so the film can still be made.
  return s.visual === 'footage' && !assets.length ? { visual: 'words', assets } : { assets };
}
export async function addFile(f: File, lib: Library) {
  const a = await call<Saved<Asset>>(`/assets?name=${encodeURIComponent(f.name)}`, 'POST', f as Blob);
  lib.data = [a, ...lib.data]; lib.set(lib.data); return a;
}

const Thumb = ({ a }: { a: Saved<Asset> }) => (a.type.startsWith('video/') ? <video src={file(`/assets/${a.id}`)} muted preload="metadata" /> : <img src={file(`/assets/${a.id}`)} alt={a.name} loading="lazy" />);

/** One scene's pictures: add, swap, choose what stays in view, remove. */
export function SceneMedia({ scene, at, lib, patch }: { scene: Scene; at: number; lib: Library; patch: Patch }) {
  const seen = lib.data.filter((a) => !a.type.startsWith('audio/'));
  const [pick, setPick] = useState<{ replace?: string }>(), { busy, error, run } = useAction();
  const used = picturesOf(scene), max = TAKES[scene.visual] ?? 1;
  const use = (a: Saved<Asset>, replace?: string) => { patch(scene.id, (s) => withMedia(s, a, replace)); setPick(undefined); };
  const upload = (f: File, replace?: string) => run('up', async () => use(await addFile(f, lib), replace));
  const input = (label: string, replace?: string, kind = 'plain') => <label className={`btn ${kind}`}>{busy ? 'Adding' : label}<input type="file" className="hide" accept={ACCEPT} aria-label={`${label} for scene ${at + 1}`} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f, replace); }} /></label>;
  return <div className="slot">
    {used.map((id) => { const a = lib.data.find((x) => x.id === id); return <figure key={id}>{a ? <Thumb a={a} /> : <span className="gone">File missing</span>}<figcaption>{input('Swap', id)}<Button kind="quiet" onClick={() => setPick({ replace: id })}>Library</Button><Button kind="quiet" onClick={() => patch(scene.id, (s) => withoutMedia(s, id))}>Remove</Button></figcaption></figure>; })}
    {used.length < max && <div className="acts">{input(used.length ? 'Add another' : 'Add a picture or clip', undefined, used.length ? 'plain' : 'main')}{seen.some((a) => !used.includes(a.id)) && <Button onClick={() => setPick({})}>From your library</Button>}</div>}
    {scene.photo && !TAKES[scene.visual] && <label className="keep">Keep in view <select value={scene.focus ?? 'center'} onChange={(e) => patch(scene.id, () => ({ focus: e.target.value as Scene['focus'] }))}>{['center', 'top', 'bottom', 'left', 'right'].map((x) => <option key={x} value={x}>{x[0]!.toUpperCase() + x.slice(1)}</option>)}</select></label>}
    <Problem>{error}</Problem>
    {pick && <Dialog title={`Pictures for scene ${at + 1}`} onClose={() => setPick(undefined)}>{seen.length ? <div className="libgrid">{seen.map((a) => <button key={a.id} type="button" aria-label={`Use ${a.name}`} onClick={() => use(a, pick.replace)}><Thumb a={a} /></button>)}</div> : <p>Nothing here yet.</p>}<div className="acts">{input('Upload new', pick.replace, 'main')}</div></Dialog>}
  </div>;
}

/** Pick several photos at once; they go to the scenes that have none, in order. */
export function FillAll({ scenes, lib, patch }: { scenes: Scene[]; lib: Library; patch: Patch }) {
  const { busy, error, run } = useAction(), [note, setNote] = useState(''), empty = scenes.filter((s) => !picturesOf(s).length);
  if (!empty.length) return note ? <p role="status" className="dim">{note}</p> : null;
  return <><label className="btn main">{busy ? 'Adding your pictures' : 'Add pictures to empty scenes'}<input type="file" className="hide" multiple accept={ACCEPT} onChange={(e) => { const files = [...(e.target.files ?? [])].slice(0, empty.length); e.target.value = ''; if (files.length) void run('all', async () => { for (const [i, f] of files.entries()) { const a = await addFile(f, lib); patch(empty[i]!.id, (s) => withMedia(s, a)); } setNote(`Added ${files.length}. Swap any of them on its scene.`); }); }} /></label>{note && <span role="status" className="dim">{note}</span>}<Problem>{error}</Problem></>;
}
