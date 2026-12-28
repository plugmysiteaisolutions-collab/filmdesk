import { createContext, type CSSProperties, memo, type MutableRefObject, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { fitText, pose, sceneHtml, STAGE_CSS } from '../../src/render/stage.ts';
import { relist } from '../../src/core/tricks.ts';
import { type Asset, type Brand, type Film, file, type Format } from './api.ts';
import { Button } from './ui.tsx';
import './player.css';

type Stand = Awaited<ReturnType<typeof import('./local/behind.ts')['behind']>>;
let cutter: Promise<Stand | null> | undefined; const spots = new WeakMap<Element, { spot: ReturnType<Stand['spot']>; drawn: number }>();
/** Words behind the person, in the preview. The canvas shows the same picture as the clip under it, with the words in between. */
async function standBehind(el: HTMLElement, t: number, safe: Format['safe']) {
  const at = el.querySelector<HTMLCanvasElement>('canvas.bh'), v = el.querySelector<HTMLVideoElement>('.bg video'); if (!at || !v) return; const since = t - Number(at.dataset.at); at.style.visibility = since < 0 ? 'hidden' : 'visible'; if (since < 0) return;
  const cut = await (cutter ??= import('./local/behind.ts').then((m) => m.behind()).catch(() => null)); if (!cut || !at.isConnected || v.readyState < 2 || el.querySelector('[data-soft]')) return;
  const was = spots.get(at), now = performance.now(); if (was && (!was.spot || now - was.drawn < 60)) return; const c = at.getContext('2d')!; if (!was) { at.width = el.offsetWidth / 2; at.height = el.offsetHeight / 2; cut.cut(); }
  const k = Math.max(at.width / v.videoWidth, at.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; c.drawImage(v, (at.width - w) / 2, (at.height - h) / 2, w, h);
  const spot = was ? was.spot : cut.spot(c, at.dataset.words!, safe); spots.set(at, { spot, drawn: now }); if (spot) cut.draw(c, spot, since); else c.clearRect(0, 0, at.width, at.height);
}

export const StageStyles = () => <style>{STAGE_CSS}</style>;
/** Where pictures come from. The customer site swaps this for files that have not been sent yet. */
export const Pictures = createContext((id: string) => file(`/assets/${encodeURIComponent(id)}`));

/** The still that belongs to one of our own clips. Both are light copies made by scripts/light.ts. */
export const stillOf = (url: string) => url.replace(/mp4(?:\?.*)?$/, 'webp');
/** Safari drops a video's poster the moment it starts, and shows an empty box until enough has arrived. The same still behind the video covers that. */
export const behindClip = (url: string) => ({ backgroundImage: `url("${url}")`, backgroundSize: 'cover', backgroundPosition: 'center' });
// The same for every other video on the page that has a poster, such as a finished film.
if (typeof document !== 'undefined') document.addEventListener('play', (e) => { const v = e.target; if (v instanceof HTMLVideoElement && v.poster && !v.style.backgroundImage) Object.assign(v.style, behindClip(v.poster), getComputedStyle(v).objectFit === 'cover' ? {} : { backgroundSize: 'contain', backgroundRepeat: 'no-repeat' }); }, true);
/** Our own clips come with a still, so a slow connection shows a picture and not an empty box. */
const posterOf = (url: string) => (url.startsWith('/real/') ? ` poster="${stillOf(url)}" style="background:url(${stillOf(url)}) center/cover"` : '');
/** One scene, drawn by the same code that renders the video. `at` is the time shown, in seconds. */
export const Frame = memo(function Frame({ scene, brand, format, at, assets, label, playing, jump = 0 }: { /** False holds a clip still. Left out, a clip simply loops. */ playing?: boolean; /** A new number moves the clip to `at`. */ jump?: number; scene: Film['scenes'][number]; brand: Brand; format: Format; at?: number; assets?: Asset[] | (Asset & { id: string })[]; label?: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), [w, setW] = useState(0), src = useContext(Pictures);
  const clip = (scene.visual === 'footage' || scene.visual === 'demo') && (assets as (Asset & { id: string })[] | undefined)?.find((a) => a.id === scene.assets[0] && a.type.startsWith('video/'));
  const html = useMemo(() => sceneHtml(scene, brand, format, src, clip ? { html: `<video src="${src(clip.id)}#t=${scene.from ?? 0}"${posterOf(src(clip.id))} muted playsinline autoplay loop></video>`, shade: true } : undefined), [scene, brand, format, clip, src]);
  useLayoutEffect(() => { const el = box.current!; const o = new ResizeObserver(() => setW(el.clientWidth)); o.observe(el); setW(el.clientWidth); return () => o.disconnect(); }, []);
  useLayoutEffect(() => { const el = inner.current!; el.innerHTML = html;
    // A print on the picture shows a still. Our own clips have one, and someone's own video shows its first frame.
    el.querySelectorAll<HTMLImageElement>('img[data-pic]').forEach((m) => { const id = m.dataset.pic!, url = src(id); if (url.startsWith('/real/')) m.src = stillOf(url); else if ((assets as (Asset & { id: string })[] | undefined)?.find((a) => a.id === id)?.type.startsWith('video/')) { const v = document.createElement('video'); v.src = `${url}#t=0.5`; v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.style.cssText = m.style.cssText; m.replaceWith(v); } });
    fitText(el); let live = true; void document.fonts.ready.then(() => { if (live) fitText(el); }); return () => { live = false; }; }, [html]);
  useLayoutEffect(() => {
    const el = inner.current!, draw = () => { pose(el, at ?? scene.seconds, scene.seconds); void standBehind(el, at ?? scene.seconds, format.safe); }, arrived = () => { fitText(el); draw(); }; draw();
    // A demo is measured from its picture, and a tall clip moves the words, so draw again once it has arrived.
    const media = [...el.querySelectorAll('.shot img, .shot video, .bg img, .bg video, .dp img')]; media.forEach((m) => { m.addEventListener('load', arrived); m.addEventListener('loadedmetadata', arrived); m.addEventListener('loadeddata', draw); m.addEventListener('seeked', draw); });
    return () => media.forEach((m) => { m.removeEventListener('load', arrived); m.removeEventListener('loadedmetadata', arrived); m.removeEventListener('loadeddata', draw); m.removeEventListener('seeked', draw); });
  }, [html, at, scene.seconds]);
  useEffect(() => {
    if (playing === undefined) return; const from = scene.from ?? 0, off: (() => void)[] = [];
    for (const v of inner.current!.querySelectorAll('video')) {
      const place = () => { const to = (from + (at ?? 0) * (scene.speed ?? 1)) % (v.duration || Infinity); v.playbackRate = scene.speed ?? 1; if (Math.abs(v.currentTime - to) > 0.3 || !playing) v.currentTime = to; };
      if (v.readyState) place(); else { v.addEventListener('loadedmetadata', place, { once: true }); off.push(() => v.removeEventListener('loadedmetadata', place)); }
      if (playing) void v.play().catch(() => undefined); else v.pause();
    }
    return () => off.forEach((f) => f());
  }, [html, playing, jump]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} className="frame" role="img" aria-label={label ?? `Preview: ${scene.headline.replaceAll('*', '')}`} style={{ aspectRatio: `${format.w} / ${format.h}` }}><div ref={inner} aria-hidden="true" style={{ width: format.w, height: format.h, transform: `scale(${w / format.w})`, transformOrigin: '0 0' }} /></div>;
});

/** Sound that plays along with the preview, so both can be paused and moved together. */
export type Sound = { from: (second: number) => void; hold: () => void };
type PlayerProps = {
  film: Film; brand: Brand; format: Format; assets: (Asset & { id: string })[]; scene: number; onScene: (n: number) => void;
  /** A new number plays it from the start, and 0 stops it. */ run?: number; sound?: Sound;
  /** Someone is being recorded while it plays, so it can't be paused or moved. */ locked?: boolean;
  /** Starts by itself and keeps looping. */ auto?: boolean;
  /** Lets a timeline move the film, and hear which second is shown. */ seekTo?: MutableRefObject<((to: number) => void) | null>; clock?: MutableRefObject<((second: number) => void) | null>;
};
export function Player({ film: given, brand, format, assets, scene, onScene, auto = false, run = 0, sound, locked = false, seekTo, clock: hand }: PlayerProps) {
  // Shots that share a list or a picture need to know each other.
  const film = useMemo(() => ({ ...given, scenes: relist(given.scenes) }), [given]);
  const [on, setOn] = useState(auto), [t, setT] = useState<number>(), [jump, setJump] = useState(0), i = Math.min(scene, film.scenes.length - 1), s = film.scenes[i]!;
  // `now` is the second within the scene, and `ours` the scene we moved to ourselves. Any other scene was picked in the script beside it.
  const now = useRef(0), ours = useRef(i), wasOn = useRef(false);
  const starts = film.scenes.reduce<number[]>((a, x) => [...a, a.at(-1)! + x.seconds], [0]), total = starts.at(-1)!, second = Math.min(total, starts[i]! + (t ?? 0));
  const put = (k: number, at: number | undefined) => { now.current = at ?? 0; ours.current = k; setT(at); if (k !== i) onScene(k); };
  // One that starts by itself rests off screen, so its clips don't slow down what someone is looking at.
  const box = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(true), playing = on && (!auto || seen);
  useEffect(() => { if (!auto || !box.current) return; const o = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: 0.25 }); o.observe(box.current); return () => o.disconnect(); }, [auto]);
  useEffect(() => { if (ours.current === i) return; put(i, on ? 0 : undefined); setJump((n) => n + 1); if (on) sound?.from(starts[i]!); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return; const start = performance.now() - now.current * 1000; let id = 0;
    const tick = (time: number) => {
      const at = Math.max(0, (time - start) / 1000);
      if (at < s.seconds) { now.current = at; setT(at); id = requestAnimationFrame(tick); } else if (i + 1 < film.scenes.length) put(i + 1, 0); else if (auto) { put(0, 0); setJump((n) => n + 1); } else { put(i, s.seconds); setOn(false); }
    };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [playing, i, jump, s.seconds, film.scenes.length, onScene, auto]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (run) { put(0, 0); setJump((n) => n + 1); setOn(true); } else if (!auto) { put(i, undefined); setOn(false); } }, [run, auto]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Moves to a second of the whole film. */
  const seek = (to: number) => { let k = film.scenes.length - 1; while (k > 0 && starts[k]! > to + 0.001) k--; put(k, Math.max(0, to - starts[k]!)); setJump((n) => n + 1); if (on) sound?.from(to); };
  useLayoutEffect(() => { if (seekTo) seekTo.current = locked ? null : seek; hand?.current?.(second); });
  const play = () => { const again = second > total - 0.05 || (t === undefined && i === film.scenes.length - 1), from = again ? 0 : second; seek(from); sound?.from(from); setOn(true); }, hold = () => { setOn(false); sound?.hold(); };
  const drop = () => { if (wasOn.current) { wasOn.current = false; if (second < total - 0.05) play(); } };
  const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  return <div className="player" ref={box}><Frame scene={s} brand={brand} format={format} assets={assets} at={t} jump={jump} playing={t === undefined && !on ? undefined : playing} />
    <div className="bar"><input type="range" min={0} max={total} step={0.1} value={second} disabled={locked} aria-label="Place in the film" aria-valuetext={`${clock(second)} of ${clock(total)}, scene ${i + 1}`} style={{ '--at': `${(second / total) * 100}%` } as CSSProperties}
      onPointerDown={() => { if (on) { wasOn.current = true; hold(); } }} onPointerUp={drop} onPointerCancel={drop} onChange={(e) => seek(Number(e.target.value))} />
      <div className="keys"><button type="button" className="btn plain" aria-label="Previous scene" disabled={locked || i === 0} onClick={() => seek(starts[i - 1]!)}>←</button>
        <Button kind="main" disabled={locked} onClick={() => (on ? hold() : play())}>{on ? 'Pause' : 'Play'}</Button>
        <button type="button" className="btn plain" aria-label="Next scene" disabled={locked || i === film.scenes.length - 1} onClick={() => seek(starts[i + 1]!)}>→</button>
        <span className="n">{clock(second)} / {clock(total)}</span></div></div></div>;
}
