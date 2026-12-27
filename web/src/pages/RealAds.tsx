import { useMemo, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import { ADS, adOf, endLine, type Line, LETTERING, realAd, scriptOf } from '../../../src/core/realads.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { structure } from '../../../src/core/structures.ts';
import { styled } from '../../../src/core/styles.ts';
import { type Asset, type Brand, call, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { Pictures, Player } from '../Preview.tsx';
import { Button, Page, Pick, Problem, Waiting } from '../ui.tsx';

const SHOTS = ADS.flatMap((a) => a.shots), clipOf = (id: string) => `/real/${SHOTS.find((s) => s.id === id)!.file}`, STAND_IN = Object.fromEntries(SHOTS.map((s) => [s.id, s.id]));
/** The clips as the preview knows them, before anything is saved. */
const SHOWN = SHOTS.map((s) => ({ id: s.id, name: s.name, type: 'video/mp4', ext: 'mp4', size: 0 })) as (Asset & { id: string })[];

/** Finished ads cut from real footage. Pick one, pick a script and a typeface, change the words, and it becomes a film in the studio. */
export function RealAdsPage() {
  const { data: brand, error: bad } = useData<Brand | null>('/brand');
  if (brand === undefined) return <Page title="Real footage ad"><Waiting error={bad} /></Page>;
  return <Maker key={brand?.name ?? ''} brand={brand ?? Shape.parse({ name: 'Your business' })} ready={!!brand} />;
}

function Maker({ brand, ready }: { brand: Brand; ready: boolean }) {
  const [adId, setAd] = useState(ADS[0]!.id), ad = adOf(adId), first = ad.scripts[0]!, [id, setId] = useState(first.id), [lines, setLines] = useState<Line[]>(first.lines), [end, setEnd] = useState<Line>(() => endLine(first, brand)), [style, setStyle] = useState(LETTERING[0]!.id), [at, setAt] = useState(0), { busy, error, run } = useAction();
  const pick = scriptOf(ad, id), film = useMemo(() => realAd({ ad: adId, script: id, lines, end, style, clips: STAND_IN }, brand), [adId, id, lines, end, style, brand]), proof = structure(pick.tale).evidence;
  const choose = (next: string, from = ad) => { const s = scriptOf(from, next); setId(s.id); setLines(s.lines); setEnd(endLine(s, brand)); setAt(0); };
  /** Another edit keeps the kind of script, when it has one like it. */
  const swap = (next: string) => { setAd(next); choose(id, adOf(next)); };
  const change = (i: number, x: Partial<Line>) => { setLines(lines.map((l, n) => (n === i ? { ...l, ...x } : l))); setAt(i); };
  const make = () => run('make', async () => {
    const have = await call<Saved<Asset>[]>('/assets'), clips: Record<string, string> = {};
    for (const s of ad.shots) {
      const name = `real-${s.file}`, old = have.find((a) => a.name === name); if (old) { clips[s.id] = old.id; continue; }
      const r = await fetch(`/real/${s.file}`); if (!r.ok) throw new Error('One of the clips did not load. Check your connection and try again.');
      clips[s.id] = (await call<Saved<Asset>>(`/assets?name=${name}`, 'POST', await r.blob())).id;
    }
    const { film: { id: made, updatedAt: _u, ...was } } = await call<Reviewed>('/films', 'POST', { structure: pick.tale, formats: ['reel'], ai: false });
    await call(`/films/${made}`, 'PUT', { ...was, ...realAd({ ad: adId, script: id, lines, end, style, clips }, brand) });
    go(`films/${made}`);
  });
  return <Page title="Real footage ad" lead="Finished ads, cut from real filmed clips. Pick one, put your own words on it, then download the video.">
    <ul className="ads" aria-label="Pick an ad">{ADS.map((a) => <li key={a.id}><button type="button" aria-pressed={a.id === adId} onClick={() => swap(a.id)}><video src={`${clipOf(a.shots.at(-1)!.id)}#t=1`} muted playsInline preload="metadata" /><span><b>{a.name}</b><small>{a.use}</small></span></button></li>)}</ul>
    <div className="editor real">
      <section className="left"><Pictures.Provider value={clipOf}><Player key={adId} film={film} brand={styled(brand, film)} format={format('reel')} assets={SHOWN} scene={at} onScene={setAt} /></Pictures.Provider></section>
      <form className="right" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        <Pick label="Script" options={ad.scripts} value={id} onChange={(x) => choose(x)} />
        <p className="dim">{pick.use} {proof}</p>
        <Pick label="Lettering" options={LETTERING} value={style} onChange={setStyle} />
        <fieldset className="shots"><legend>Your captions</legend><p className="dim">Put *stars* around the words to highlight. Leave a line empty to let the picture speak.</p>
          <ol>{ad.shots.map((s, i) => <li key={s.id}><button type="button" className="shotpic" aria-label={`Show shot ${i + 1}: ${s.name}`} aria-pressed={at === i} onClick={() => setAt(i)}><video src={`${clipOf(s.id)}#t=1`} muted playsInline preload="metadata" /></button><div><b>{i + 1}. {s.name}</b>
            <input aria-label={`Caption for shot ${i + 1}`} maxLength={60} value={lines[i]!.text} placeholder="No caption" onFocus={() => setAt(i)} onChange={(e) => change(i, { text: e.target.value })} />
            <input aria-label={`Small text for shot ${i + 1}`} className="small" maxLength={24} value={lines[i]!.small} placeholder="Small text, such as 5:12 PM" onFocus={() => setAt(i)} onChange={(e) => change(i, { small: e.target.value })} /></div></li>)}
            <li><span className="shotpic" style={{ background: brand.colors.primary }} /><div><b>{ad.shots.length + 1}. Last card</b><input aria-label="Last line" maxLength={80} value={end.text} onFocus={() => setAt(ad.shots.length)} onChange={(e) => setEnd({ ...end, text: e.target.value })} /><input aria-label="Name or website" className="small" maxLength={80} value={end.small} placeholder="Your name or website" onFocus={() => setAt(ad.shots.length)} onChange={(e) => setEnd({ ...end, small: e.target.value })} /></div></li></ol></fieldset>
        <Problem>{error}</Problem>
        {ready ? <Button kind="main" type="submit" busy={!!busy}>{busy ? 'Adding the clips' : 'Make this ad'}</Button> : <p className="note">Set up your business first, so the ad carries your name and colors. <a href="#brand">Set it up</a></p>}
        <p className="dim">Next you can swap any shot for your own video, change the timing and download it. The people in these clips are actors, so the last card says “Dramatization”. Do not present them as your customers. Clips from <a href="https://coverr.co/license" target="_blank" rel="noreferrer">Coverr</a>, for use inside your ad only.</p>
      </form>
    </div>
  </Page>;
}
