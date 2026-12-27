import { createContext, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { fitText, pose, sceneHtml, STAGE_CSS } from '../../src/render/stage.ts';
import { type Asset, type Brand, type Film, file, type Format } from './api.ts';
import { Button } from './ui.tsx';

export const StageStyles = () => <style>{STAGE_CSS}</style>;
/** Where pictures come from. The customer site swaps this for files that have not been sent yet. */
export const Pictures = createContext((id: string) => file(`/assets/${encodeURIComponent(id)}`));

/** Our own clips come with a still, so a slow connection shows a picture and not an empty box. */
const posterOf = (url: string) => (url.startsWith('/real/') ? ` poster="${url.replace(/mp4$/, 'jpg')}"` : '');
/** One scene, drawn by the same code that renders the video. `at` is the time shown, in seconds. */
export const Frame = memo(function Frame({ scene, brand, format, at, assets, label }: { scene: Film['scenes'][number]; brand: Brand; format: Format; at?: number; assets?: Asset[] | (Asset & { id: string })[]; label?: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), [w, setW] = useState(0), src = useContext(Pictures);
  const clip = (scene.visual === 'footage' || scene.visual === 'demo') && (assets as (Asset & { id: string })[] | undefined)?.find((a) => a.id === scene.assets[0] && a.type.startsWith('video/'));
  const html = useMemo(() => sceneHtml(scene, brand, format, src, clip ? { html: `<video src="${src(clip.id)}#t=${scene.from ?? 0}"${posterOf(src(clip.id))} muted playsinline autoplay loop></video>`, shade: true } : undefined), [scene, brand, format, clip, src]);
  useLayoutEffect(() => { const el = box.current!; const o = new ResizeObserver(() => setW(el.clientWidth)); o.observe(el); setW(el.clientWidth); return () => o.disconnect(); }, []);
  useLayoutEffect(() => { const el = inner.current!; el.innerHTML = html; fitText(el); let live = true; void document.fonts.ready.then(() => { if (live) fitText(el); }); return () => { live = false; }; }, [html]);
  useLayoutEffect(() => {
    const el = inner.current!, draw = () => pose(el, at ?? scene.seconds, scene.seconds); draw();
    // A demo is measured from its picture, so draw again once that has arrived.
    const media = [...el.querySelectorAll('.shot img, .shot video')]; media.forEach((m) => { m.addEventListener('load', draw); m.addEventListener('loadedmetadata', draw); });
    return () => media.forEach((m) => { m.removeEventListener('load', draw); m.removeEventListener('loadedmetadata', draw); });
  }, [html, at, scene.seconds]);
  return <div ref={box} className="frame" role="img" aria-label={label ?? `Preview: ${scene.headline.replaceAll('*', '')}`} style={{ aspectRatio: `${format.w} / ${format.h}` }}><div ref={inner} aria-hidden="true" style={{ width: format.w, height: format.h, transform: `scale(${w / format.w})`, transformOrigin: '0 0' }} /></div>;
});

type Spot = { i: number; /** Seconds into the scene. Without it, the scene shows finished. */ t?: number };
/** The film, scene by scene: play, pause, drag to any moment, or step and swipe to the next scene. */
export function Player({ film, brand, format, assets, scene, onScene, auto = false, run = 0 }: { /** A new number plays it from the start with a voice, and 0 stops it. */ run?: number; /** Starts by itself and keeps looping. */ auto?: boolean; film: Film; brand: Brand; format: Format; assets: (Asset & { id: string })[]; scene: number; onScene: (n: number) => void }) {
  const last = film.scenes.length - 1, i = Math.min(scene, last), s = film.scenes[i]!, [on, setOn] = useState(auto), [spot, setSpot] = useState<Spot>({ i });
  // A scene picked somewhere else on the page starts fresh.
  const t = spot.i === i && spot.t !== undefined ? Math.min(spot.t, s.seconds) : undefined, now = useRef(0); now.current = t ?? 0;
  // One that starts by itself rests off screen, so its clips don't slow down what someone is looking at.
  const box = useRef<HTMLDivElement>(null), from = useRef<{ x: number; y: number }>(undefined), [seen, setSeen] = useState(true);
  useEffect(() => { if (!auto || !box.current) return; const o = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: 0.25 }); o.observe(box.current); return () => o.disconnect(); }, [auto]);
  useEffect(() => {
    if (!on || (auto && !seen)) return; let id = 0, was = performance.now();
    const go = (n: number, at?: number) => { setSpot({ i: n, t: at }); if (n !== i) onScene(n); };
    // With a voice the picture follows the clock. Without one, a page left in the background picks up where it was.
    const tick = (time: number) => { const gone = Math.max(0, time - was) / 1000, at = now.current + (run ? gone : Math.min(gone, 0.25)); was = time;
      if (at < s.seconds) { now.current = at; setSpot({ i, t: at }); id = requestAnimationFrame(tick); } else if (i < last) go(i + 1, run ? at - s.seconds : 0); else if (auto) { go(0, 0); if (!last) { now.current = 0; id = requestAnimationFrame(tick); } } else { setSpot({ i, t: s.seconds }); setOn(false); } };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [on, i, s.seconds, last, onScene, auto, seen, run]);
  useEffect(() => { if (run) { onScene(0); setSpot({ i: 0, t: 0 }); setOn(true); } else if (!auto) { setSpot({ i }); setOn(false); } }, [run, auto]); // eslint-disable-line react-hooks/exhaustive-deps
  // A clip inside the scene holds still with it, on the moment the slider shows.
  useEffect(() => {
    const clips = [...box.current!.querySelectorAll<HTMLVideoElement>('.frame video')], hold = !on && t !== undefined;
    const set = (v: HTMLVideoElement) => { if (!hold) return void v.play().catch(() => undefined); v.pause(); const at = (s.from ?? 0) + t, long = v.duration; if (long > 0 && Number.isFinite(long)) v.currentTime = at % long; };
    const late = (e: Event) => set(e.currentTarget as HTMLVideoElement);
    clips.forEach((v) => { set(v); v.addEventListener('loadedmetadata', late); }); return () => clips.forEach((v) => v.removeEventListener('loadedmetadata', late));
  }, [on, i, on ? 0 : t, s]); // eslint-disable-line react-hooks/exhaustive-deps
  const starts = film.scenes.map((_, k) => film.scenes.slice(0, k).reduce((n, x) => n + x.seconds, 0)), total = starts[last]! + film.scenes[last]!.seconds, at = starts[i]! + (t ?? 0), locked = !!run;
  const step = (to: number) => { if (locked || to < 0 || to > last) return; setSpot({ i: to, t: on ? 0 : undefined }); onScene(to); };
  const drag = (to: number) => { let k = last; while (k && starts[k]! > to) k--; setOn(false); setSpot({ i: k, t: to - starts[k]! }); if (k !== i) onScene(k); };
  const toggle = () => { if (locked) return; if (on) { setSpot({ i, t: now.current }); setOn(false); return; } const over = i === last && (t === undefined || t >= s.seconds); setSpot(over ? { i: 0, t: 0 } : { i, t: t ?? 0 }); if (over && i) onScene(0); setOn(true); };
  const time = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  return <div className="player" ref={box}>
    <div className="swipe" onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; }} onPointerCancel={() => { from.current = undefined; }} onPointerUp={(e) => { const a = from.current; from.current = undefined; if (!a || e.button) return; const x = e.clientX - a.x, y = e.clientY - a.y; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) step(i + (x < 0 ? 1 : -1)); else if (Math.hypot(x, y) < 8) toggle(); }}>
      <Frame scene={s} brand={brand} format={format} assets={assets} at={t} /></div>
    <div className="bar"><input type="range" min={0} max={total} step={0.05} value={at} disabled={locked} aria-label="Move through the film" aria-valuetext={`Scene ${i + 1} of ${last + 1}, ${time(at)} of ${time(total)}`} onChange={(e) => drag(Number(e.target.value))} />
      <div className="keys"><button type="button" className="btn plain" aria-label="Previous scene" disabled={locked || !i} onClick={() => step(i - 1)}>←</button><Button kind="main" disabled={locked} onClick={toggle}>{on ? 'Pause' : 'Play'}</Button><button type="button" className="btn plain" aria-label="Next scene" disabled={locked || i === last} onClick={() => step(i + 1)}>→</button></div>
      <span className="n">Scene {i + 1} of {last + 1} · {time(at)} / {time(total)}</span></div></div>;
}
