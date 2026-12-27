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

export function Player({ film, brand, format, assets, scene, onScene, auto = false, run = 0 }: { /** A new number plays it from the start, and 0 stops it. */ run?: number; /** Starts by itself and keeps looping. */ auto?: boolean; film: Film; brand: Brand; format: Format; assets: (Asset & { id: string })[]; scene: number; onScene: (n: number) => void }) {
  const [on, setOn] = useState(auto), [t, setT] = useState<number>(), i = Math.min(scene, film.scenes.length - 1), s = film.scenes[i]!;
  // One that starts by itself rests off screen, so its clips don't slow down what someone is looking at.
  const box = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(true);
  useEffect(() => { if (!auto || !box.current) return; const o = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: 0.25 }); o.observe(box.current); return () => o.disconnect(); }, [auto]);
  useEffect(() => {
    if (!on || (auto && !seen)) return; const start = performance.now(); let id = 0;
    const tick = (now: number) => { const at = (now - start) / 1000; if (at < s.seconds) { setT(at); id = requestAnimationFrame(tick); } else if (i + 1 < film.scenes.length) { setT(0); onScene(i + 1); } else if (auto) { setT(0); onScene(0); } else { setT(undefined); setOn(false); } };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [on, i, s.seconds, film.scenes.length, onScene, auto, seen]);
  useEffect(() => { if (run) { onScene(0); setT(0); setOn(true); } else if (!auto) { setT(undefined); setOn(false); } }, [run, auto]); // eslint-disable-line react-hooks/exhaustive-deps
  const before = film.scenes.slice(0, i).reduce((n, x) => n + x.seconds, 0), total = before + film.scenes.slice(i).reduce((n, x) => n + x.seconds, 0);
  return <div className="player" ref={box}><Frame scene={s} brand={brand} format={format} assets={assets} at={on ? t : undefined} />
    <div className="bar"><Button kind="main" onClick={() => { if (on) { setOn(false); setT(undefined); } else { if (i === film.scenes.length - 1) onScene(0); setT(0); setOn(true); } }}>{on ? 'Stop' : 'Play preview'}</Button><progress max={total} value={before + (on ? t ?? 0 : 0)} aria-label="Preview progress" /><span className="n">{Math.round(total * 10) / 10} s</span></div></div>;
}
