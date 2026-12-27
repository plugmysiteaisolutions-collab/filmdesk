import { useEffect, useMemo, useRef, useState } from 'react';
import { cutFilm } from '../../src/core/cuts.ts';
import { format } from '../../src/core/formats.ts';
import { ADS, adOf, endLine, linesFor, realAd, scriptOf } from '../../src/core/realads.ts';
import type { Brand } from '../../src/core/schema.ts';
import { styled, type StyleId } from '../../src/core/styles.ts';
import type { Asset } from './api.ts';
import { Pictures, Player } from './Preview.tsx';

/** The filmed clips every visitor can look at, before anything is saved. */
const SHOTS = ADS.flatMap((a) => a.shots), SAME = Object.fromEntries(SHOTS.map((s) => [s.id, s.id]));
export const clipUrl = (id: string) => { const s = SHOTS.find((x) => x.id === id); return s ? `/real/${s.file}` : ''; };
export const CLIPS = SHOTS.map((s) => ({ id: s.id, name: s.name, type: 'video/mp4', ext: 'mp4', size: 0 })) as (Asset & { id: string })[];
export const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A real footage ad with this business in it, playing by itself. */
export function RealAd({ brand, ad = 'medicine', script = 'told', style = 'cinema' }: { brand: Brand; ad?: string; script?: string; style?: StyleId }) {
  const film = useMemo(() => { const a = adOf(ad), s = scriptOf(a, script); return realAd({ ad, script, lines: linesFor(s, brand), end: endLine(s, brand), style, clips: SAME }, brand); }, [ad, script, style, brand]);
  // Someone typing their name wants to see it, so the film jumps to the shot that says it.
  const named = film.scenes.findIndex((s) => s.headline.includes(brand.name)), [at, setAt] = useState(() => (still() ? Math.max(0, named) : 0)), first = useRef(brand.name);
  useEffect(() => { if (first.current !== brand.name) { first.current = brand.name; setAt(Math.max(0, named)); } }, [brand.name, named]);
  const next = film.scenes[(at + 1) % film.scenes.length]!.assets[0], src = next && clipUrl(next);
  return <Pictures.Provider value={clipUrl}><Player film={film} brand={styled(brand, film)} format={format('reel')} assets={CLIPS} scene={at} onScene={setAt} auto={!still()} />{src && <video className="hide" key={src} src={src} preload="auto" muted aria-hidden="true" tabIndex={-1} />}</Pictures.Provider>;
}

/** One person talking, cut into pieces with a caption on each. */
export function CutDemo({ brand, clip = 'solo' }: { brand: Brand; clip?: string }) {
  const film = useMemo(() => cutFilm({ clip, pieces: [{ from: 0, to: 1.9, text: 'We were *tired of this*' }, { from: 2, to: 3.9, text: 'So we *built our own*' }], style: 'captions', title: brand.name, voice: '', end: null }, brand), [brand, clip]), [at, setAt] = useState(0);
  return <Pictures.Provider value={clipUrl}><Player film={film} brand={styled(brand, film)} format={format('reel')} assets={CLIPS} scene={at} onScene={setAt} auto={!still()} /></Pictures.Provider>;
}

/** A silent clip that plays only while someone can see it. */
export function Loop({ id, label }: { id: string; label?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const v = ref.current; if (!v || still()) return; const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting) void v.play().catch(() => undefined); else v.pause(); }, { threshold: 0.4 }); o.observe(v); return () => o.disconnect(); }, [id]);
  return <video ref={ref} src={`${clipUrl(id)}#t=0.5`} poster={clipUrl(id).replace(/mp4$/, 'jpg')} muted loop playsInline preload="metadata" aria-label={label} aria-hidden={label ? undefined : true} />;
}
