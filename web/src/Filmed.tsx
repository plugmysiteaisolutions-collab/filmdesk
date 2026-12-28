import { useEffect, useMemo, useRef, useState } from 'react';
import { cutFilm } from '../../src/core/cuts.ts';
import { format } from '../../src/core/formats.ts';
import { ADS, adOf, endLine, linesFor, realAd, scriptOf } from '../../src/core/realads.ts';
import type { Brand } from '../../src/core/schema.ts';
import { styled, type StyleId } from '../../src/core/styles.ts';
import type { Asset } from './api.ts';
import { fromStill } from './moments.ts';
import { behindClip, Pictures, Player, stillOf } from './Preview.tsx';

/** The filmed clips every visitor can look at, before anything is saved. Pages play the light copies, and a finished video uses the full ones. */
const SHOTS = ADS.flatMap((a) => a.shots), SAME = Object.fromEntries(SHOTS.map((s) => [s.id, s.id]));
export const clipUrl = (id: string) => { const s = SHOTS.find((x) => x.id === id); return s ? `/real/light/${s.file}` : ''; };
export const CLIPS = SHOTS.map((s) => ({ id: s.id, name: s.name, type: 'video/mp4', ext: 'mp4', size: 0 })) as (Asset & { id: string })[];
/** The first picture on the front page: the opening shot of the ad that plays there. */
export const OPENING = stillOf(clipUrl(adOf('medicine').shots[0]!.id));
export const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A real footage ad with this business in it, playing by itself. */
export function RealAd({ brand, ad = 'medicine', script = 'told', style = 'cinema' }: { brand: Brand; ad?: string; script?: string; style?: StyleId }) {
  const film = useMemo(() => { const a = adOf(ad), s = scriptOf(a, script); return realAd({ ad, script, lines: linesFor(s, brand), end: endLine(s, brand), style, clips: SAME }, brand); }, [ad, script, style, brand]);
  // Someone typing their name wants to see it, so the film jumps to the shot that says it.
  const says = film.scenes.findIndex((s) => `${s.headline} ${s.sub}`.includes(brand.name)), named = says < 0 ? film.scenes.length - 1 : says, [at, setAt] = useState(() => (still() ? Math.max(0, named) : 0)), first = useRef(brand.name);
  useEffect(() => { if (first.current !== brand.name) { first.current = brand.name; setAt(Math.max(0, named)); } }, [brand.name, named]);
  const next = film.scenes[(at + 1) % film.scenes.length]!.assets[0], src = next && clipUrl(next);
  return <Pictures.Provider value={clipUrl}><Player film={film} brand={styled(brand, film)} format={format('reel')} assets={CLIPS} scene={at} onScene={setAt} auto={!still()} />{src && <video className="hide" key={src} src={src} preload="auto" muted aria-hidden="true" tabIndex={-1} />}</Pictures.Provider>;
}

/** One person talking, cut into pieces with a caption on each. */
export function CutDemo({ brand, clip = 'solo' }: { brand: Brand; clip?: string }) {
  const film = useMemo(() => cutFilm({ clip, pieces: [{ from: 0, to: 1.9, text: 'We were *tired of this*' }, { from: 2, to: 3.9, text: 'So we *built our own*' }], style: 'captions', title: brand.name, voice: '', end: null }, brand), [brand, clip]), [at, setAt] = useState(0);
  return <Pictures.Provider value={clipUrl}><Player film={film} brand={styled(brand, film)} format={format('reel')} assets={CLIPS} scene={at} onScene={setAt} auto={!still()} /></Pictures.Provider>;
}

/** True once something is close to the screen, so nothing far down the page is downloaded when it opens. */
function useNear(ref: { current: HTMLElement | null }) {
  const [near, setNear] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { setNear(true); o.disconnect(); } }, { rootMargin: '700px' }); o.observe(ref.current!); return () => o.disconnect(); }, [ref]);
  return near;
}
/** A silent clip that plays only while someone can see it, and is not downloaded before that. */
export function Quiet({ src, poster, label, now }: { src: string; poster: string; label?: string; /** On screen from the start, so its picture is not waited with. */ now?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null), close = useNear(ref), near = now || close;
  useEffect(() => { const v = ref.current; if (!v || still()) return; const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { if (v.dataset.on !== src) { v.dataset.on = src; v.src = fromStill(src); } void v.play().catch(() => undefined); } else v.pause(); }, { threshold: 0.4 }); o.observe(v); return () => o.disconnect(); }, [src]);
  return <video ref={ref} poster={near ? poster : undefined} style={near ? behindClip(poster) : undefined} muted loop playsInline preload="none" aria-label={label} aria-hidden={label ? undefined : true} />;
}
export const Loop = ({ id, label }: { id: string; label?: string }) => <Quiet src={clipUrl(id)} poster={stillOf(clipUrl(id))} label={label} />;

/** The finished film for an example, with its sound. The light copy next to it is silent. */
const whole = (ad: string) => `/films/${ad.startsWith('design-') ? 'design' : ad.startsWith('way-') ? 'way' : 'niche'}/${ad.slice(ad.indexOf('-') + 1)}`;
/** Only one film is heard at a time, wherever on the page the others are. */
const hush = (me: HTMLVideoElement) => document.querySelectorAll('video').forEach((v) => { if (v !== me && !v.muted) v.pause(); });
/** Plays an example from the start, with sound and controls. It is only shown after a press, so the browser lets it play. */
export function Watch({ ad, name }: { ad: string; name: string }) {
  const ref = useRef<HTMLVideoElement>(null), poster = `${whole(ad).replace('/films/', '/films/light/')}.webp`;
  useEffect(() => { const v = ref.current!; v.focus({ preventScroll: true }); void v.play().catch(() => undefined); }, [ad]);
  return <video key={ad} ref={ref} className="watching" controls playsInline preload="auto" src={`${whole(ad)}.mp4?v=3`} poster={poster} style={behindClip(poster)} aria-label={`${name}, example ad`} onPlay={(e) => hush(e.currentTarget)} />;
}
/** An example in a list. A press plays it where it is, and a link under it opens it in the studio. */
export function PlayHere({ ad, name, note, href, onMake }: { ad: string; name: string; note: string; href: string; onMake: () => void }) {
  const [on, setOn] = useState(false), light = whole(ad).replace('/films/', '/films/light/');
  return <div className="playhere">{on ? <Watch ad={ad} name={name} /> : <button type="button" className="press" aria-label={`Play ${name}`} onClick={() => setOn(true)}><Quiet src={`${light}.mp4`} poster={`${light}.webp`} /><i aria-hidden="true" /></button>}
    <b>{name}</b><span>{note}</span><a href={href} aria-label={`Make ${name} yours`} onClick={onMake}>Make it yours</a></div>;
}

/** Films we finished for PlugMySite. A new `v` replaces a film that browsers have kept. `ad` is the template each one can be made from. */
export const FILMS: { file: string; name: string; use: string; ad?: string; v?: number }[] = [
  { file: 'life-of-an-idea', name: 'The life of an idea', use: 'From dinner to the first customer, told like a small film.', ad: 'idea' },
  { file: 'museum-tour', name: 'The museum tour', use: 'An audio guide through a museum of doing it all by hand.', ad: 'museum' },
  { file: 'video-about-a-video', name: 'A video about a video', use: 'What happens between needing a video and having one.', ad: 'meeting' },
  { file: 'natural-habitat', name: 'Natural habitat', use: 'A nature documentary about one small business owner.', ad: 'nature' },
  { file: 'side-effects', name: 'Side effects', use: 'A medicine ad for doing everything yourself.', ad: 'medicine' },
  { file: 'breaking-up', name: 'Breaking up with my website', use: 'A breakup, by text message.' },
  { file: 'stock-footage', name: 'This is stock footage', use: 'An ad that admits what it is.', ad: 'stock' },
  { file: 'tuesday-job', name: 'Who killed the Tuesday job?', use: 'True crime about a missed call.', ad: 'crime', v: 2 },
  { file: 'breathe', name: 'Breathe', use: 'A meditation that work keeps interrupting.', ad: 'breathe', v: 2 },
  { file: 'net-thirty', name: 'Net Thirty', use: 'A movie trailer about an unpaid invoice.', ad: 'trailer', v: 2 },
  { file: 'guests-at-six', name: 'Guests at six', use: 'A sink breaks right before dinner.', ad: 'home' },
  { file: 'the-light-still-on', name: 'The light still on', use: 'A team that finally gets out by six.', ad: 'office' },
  { file: 'three-in-the-morning', name: 'Three in the morning', use: 'Something is down, and someone has it covered.', ad: 'outage' },
];
/** One of those films. Its picture stays behind it until the film itself has arrived. */
function Film({ f, only }: { f: (typeof FILMS)[number]; only: (v: HTMLVideoElement) => void }) {
  const ref = useRef<HTMLVideoElement>(null), near = useNear(ref), poster = `/films/light/${f.file}.webp`;
  return <video ref={ref} controls playsInline preload="none" src={`/films/${f.file}.mp4${f.v ? `?v=${f.v}` : ''}`} poster={near ? poster : undefined} style={near ? behindClip(poster) : undefined} aria-label={`${f.name}. ${f.use}`} onPlay={(e) => only(e.currentTarget)} />;
}
/** Nothing downloads until someone presses play, and only one film is heard at a time. */
export function Films({ onMake }: { onMake: (ad: string) => void }) {
  const list = useRef<HTMLUListElement>(null), only = (v: HTMLVideoElement) => list.current?.querySelectorAll('video').forEach((x) => { if (x !== v) x.pause(); });
  return <ul ref={list}>{FILMS.map((f) => <li key={f.file}><Film f={f} only={only} />
    <b>{f.name}</b><span>{f.use}</span>{f.ad && <a href={`/studio#films/real/${f.ad}`} onClick={() => onMake(f.ad!)}>Make yours from this one</a>}</li>)}</ul>;
}
