import { APP, SITE } from '../where.ts';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { pack, unpack } from '../../../src/core/pack.ts';
import { Brand, Film } from '../../../src/core/schema.ts';
import { backend, call, type Film as FilmType, go, type Options, type Reviewed, type Saved, secs, useAction, useData } from '../api.ts';
import { Player } from '../Preview.tsx';
import { Button, Page, Problem, Waiting } from '../ui.tsx';

const Shared = z.object({ film: Film, brand: Brand });
/** A link that carries a whole film in its address. Photos and logos stay behind. */
export async function filmLink(film: FilmType, brand: Brand) {
  const { id: _i, version: _v, updatedAt: _u, ...f } = film as Saved<FilmType>, { id: _j, version: _w, updatedAt: _x, ...b } = brand as Saved<Brand>;
  return `${APP ? `${SITE}/studio` : `${location.origin}${location.pathname}`}#shared/${await pack({ film: { ...f, scenes: f.scenes.map((s) => ({ ...s, assets: [], photo: undefined })) }, brand: { name: b.name, website: b.website, what: b.what, colors: b.colors, font: b.font } })}`;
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
    if (!mine) await call('/brand', 'PUT', brand); const made = await call<Reviewed>('/films', 'POST', { ...film.brief, ai: false }); await call(`/films/${made.film.id}`, 'PUT', { ...film, version: made.film.version }); go(`films/${made.film.id}`); })}>Copy it into my studio</Button>}>
    <Problem>{error}</Problem><div className="editor"><section className="left"><Player film={film} brand={brand} format={format} assets={[]} scene={scene} onScene={setScene} /></section><section><h2>Script</h2><ol className="lines">{film.scenes.map((s) => <li key={s.id}><span className="dim">{s.role}</span><b>{s.headline.replaceAll('*', '')}</b>{s.voice && <p>{s.voice}</p>}</li>)}</ol></section></div></Page>;
}
