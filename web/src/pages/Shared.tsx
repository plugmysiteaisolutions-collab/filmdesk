import { useEffect, useState } from 'react';
import { z } from 'zod';
import { pack, unpack } from '../../../src/core/pack.ts';
import { Brand, Film } from '../../../src/core/schema.ts';
import { styled } from '../../../src/core/styles.ts';
import { type Asset, backend, call, type Film as FilmType, go, type Options, type Reviewed, type Saved, secs, useAction, useData } from '../api.ts';
import { CLIPS, clipUrl } from '../Filmed.tsx';
import { Pictures, Player } from '../Preview.tsx';
import { Button, Page, Problem, Waiting } from '../ui.tsx';

const Shared = z.object({ film: Film, brand: Brand });
/** Which of our own clips a stored file is, if it is one. */
const ours = (all: Saved<Asset>[], id: string) => { const file = all.find((a) => a.id === id)?.name.replace(/^real-/, ''); return file && CLIPS.find((c) => clipUrl(c.id).endsWith(`/${file}`))?.id; };
/** A link that carries a whole film in its address. Our own clips come along by name. Someone's photos, videos and logo stay behind, and their scenes show the words alone. */
export async function filmLink(film: FilmType, brand: Brand) {
  const { id: _i, version: _v, updatedAt: _u, ...f } = film as Saved<FilmType>, { id: _j, version: _w, updatedAt: _x, ...b } = brand as Saved<Brand>;
  const all = await call<Saved<Asset>[]>('/assets').catch(() => []), scenes = f.scenes.map((s) => { const kept = s.assets.flatMap((a) => ours(all, a) ?? []); return { ...s, assets: kept, photo: undefined, ...(['footage', 'demo'].includes(s.visual) && !kept.length ? { visual: 'words' as const } : {}) }; });
  return `${location.origin}/watch#shared/${await pack({ film: { ...f, scenes }, brand: { name: b.name, website: b.website, what: b.what, colors: b.colors, font: b.font } })}`;
}
export function ShareLink({ id, before }: { id: string; before: () => Promise<void> }) {
  const [said, setSaid] = useState('Copy share link'); if (!backend.live) return null;
  return <Button onClick={() => void (async () => { try { await before(); const [r, b] = await Promise.all([call<Reviewed>(`/films/${id}`), call<Brand>('/brand')]); await navigator.clipboard.writeText(await filmLink(r.film, b)); setSaid('Link copied'); } catch { setSaid('It could not be copied'); } setTimeout(() => setSaid('Copy share link'), 2500); })()}>{said}</Button>;
}

/** Opens a film that someone sent as a link. It is only kept when the reader asks for it. */
export function SharedPage({ packed, options }: { packed: string; options: Options }) {
  const [got, setGot] = useState<z.infer<typeof Shared>>(), [bad, setBad] = useState(''), [scene, setScene] = useState(0), { data: mine } = useData<Brand | null>('/brand'), { busy, error, run } = useAction();
  useEffect(() => { unpack(packed).then((x) => { const ok = Shared.safeParse(x); if (ok.success) setGot(ok.data); else setBad('This link is not a film.'); }, (e: Error) => setBad(e.message)); }, [packed]);
  if (!got || mine === undefined) return <Page title="Shared film"><Waiting error={bad} /></Page>;
  const { film, brand } = got, format = options.formats.find((f) => f.id === film.brief.formats[0]) ?? options.formats[0]!;
  return <Page title={film.title} lead={`A film for ${brand.name}. ${film.scenes.length} scenes, ${secs(film)} seconds.`} action={<Button kind="main" busy={busy === 'keep'} onClick={() => void run('keep', async () => {
    if (!mine) await call('/brand', 'PUT', brand); const made = await call<Reviewed>('/films', 'POST', { ...film.brief, ai: false }); const have = await call<Saved<Asset>[]>('/assets'), stored: Record<string, string> = {};
    for (const id of new Set(film.scenes.flatMap((s) => s.assets))) { const file = clipUrl(id).split('/').at(-1); if (!file) continue; const name = `real-${file}`, old = have.find((a) => a.name === name); if (old) { stored[id] = old.id; continue; } const r = await fetch(`/real/${file}`); if (!r.ok) throw new Error('One of the clips did not load. Check your connection and try again.'); stored[id] = (await call<Saved<Asset>>(`/assets?name=${name}`, 'POST', await r.blob())).id; }
    await call(`/films/${made.film.id}`, 'PUT', { ...film, scenes: film.scenes.map((s) => ({ ...s, assets: s.assets.flatMap((a) => stored[a] ?? []) })), version: made.film.version }); if (location.pathname === '/watch') location.href = `/studio#films/${made.film.id}`; else go(`films/${made.film.id}`); })}>Copy it into my studio</Button>}>
    <Problem>{error}</Problem><div className="editor"><section className="left"><Pictures.Provider value={clipUrl}><Player film={film} brand={styled(brand, film)} format={format} assets={CLIPS} scene={scene} onScene={setScene} /></Pictures.Provider></section><section><h2>Script</h2><ol className="lines">{film.scenes.map((s) => <li key={s.id}><span className="dim">{s.role}</span><b>{s.headline.replaceAll('*', '')}</b></li>)}</ol></section></div></Page>;
}
