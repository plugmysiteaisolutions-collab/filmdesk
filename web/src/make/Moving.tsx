import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { still } from '../Filmed.tsx';

/** Seconds each film takes to move one place. */
const PACE = 6;
export type Moved = { id: string; still: string; /** A few seconds that begin at the still. */ clip: string; /** All of it, without sound, for someone who points at it. */ whole: string };

/** The still is there first. The clip fades in over it once it is really playing, from the same moment. */
function Clip({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null), [on, setOn] = useState(false);
  useEffect(() => { const v = ref.current!; v.muted = true; v.src = src; void v.play().catch(() => undefined); return () => { v.removeAttribute('src'); v.load(); }; }, [src]);
  return <video ref={ref} className={on ? 'on' : undefined} muted loop playsInline preload="auto" onPlaying={() => setOn(true)} />;
}

/** Films that glide past behind one that stays in the middle, without end. They follow a finger, a press plays one in the middle, and only the ones on screen download and play. */
export function Moving({ films, onPick, onTurn, hold = false, under, children }: { films: Moved[]; onPick: (id: string) => void; /** The arrows were pressed while a film plays in the middle. */ onTurn: (by: 1 | -1) => void; /** The row waits while a film plays in the middle. */ hold?: boolean; /** Buttons for the film in the middle. */ under?: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), glide = useRef<Animation>(undefined), n = films.length, all = n * PACE * 1000;
  const [seen, setSeen] = useState({ from: 0, to: 7, live: false }), [ready, setReady] = useState(() => new Set(films.slice(0, 8).map((f) => f.id))), [stopped, setStopped] = useState(false), [hot, setHot] = useState(-1);
  const held = useRef(false), away = useRef(true), halt = useRef(false), busy = useRef(false), drag = useRef<{ x: number; at: number; moved: boolean; last: number; time: number; speed: number }>(undefined), slide = useRef(0);
  const run = () => { const g = glide.current; if (g) { if (held.current || away.current || halt.current || busy.current) g.pause(); else g.play(); } };
  const step = () => (track.current!.firstElementChild as HTMLElement).offsetWidth;
  const go = (ms: number) => { if (glide.current) glide.current.currentTime = ((ms % all) + all) % all; };

  useEffect(() => {
    const el = box.current!, move = track.current!, calm = still();
    let wide = el.clientWidth, one = step();
    if (!calm) { glide.current = move.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-50%,0,0)' }], { duration: all, iterations: Infinity }); glide.current.pause(); }
    const look = () => {
      const x = calm ? el.querySelector('.rail')!.scrollLeft / one : (Number(glide.current!.currentTime ?? 0) % all) / (PACE * 1000), from = Math.floor(x - 0.1), to = Math.ceil(x + wide / one + 0.1) - 1, live = !away.current && !calm;
      setSeen((s) => (s.from === from && s.to === to && s.live === live ? s : { from, to, live }));
      setReady((r) => { const need = []; for (let i = from - 1; i <= to + 3; i++) { const id = films[((i % n) + n) % n]!.id; if (!r.has(id)) need.push(id); } return need.length ? new Set([...r, ...need]) : r; });
    };
    const size = new ResizeObserver(() => { wide = el.clientWidth; one = step(); look(); }); size.observe(el);
    const near = new IntersectionObserver(([e]) => { away.current = !e!.isIntersecting; run(); look(); }, { threshold: 0.05 }); near.observe(el);
    const clock = setInterval(() => { if (!away.current) look(); }, 300);
    return () => { clearInterval(clock); cancelAnimationFrame(slide.current); near.disconnect(); size.disconnect(); glide.current?.cancel(); };
  }, [films, n, all]);

  useEffect(() => { busy.current = hold; run(); }, [hold]);

  /* Two fingers sideways on a trackpad, or Shift and the wheel, move the row. Up and down still move the page. React's own wheel handler cannot stop the browser from going back a page. */
  useEffect(() => {
    const el = box.current!, wheel = (e: WheelEvent) => {
      if (!glide.current || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); cancelAnimationFrame(slide.current); go(Number(glide.current.currentTime ?? 0) + ((e.deltaX * (e.deltaMode ? 16 : 1)) / step()) * PACE * 1000);
    };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }, [all]);

  const down = (e: PointerEvent) => { if (!glide.current || e.button) return; cancelAnimationFrame(slide.current); drag.current = { x: e.clientX, at: Number(glide.current.currentTime ?? 0), moved: false, last: e.clientX, time: e.timeStamp, speed: 0 }; held.current = true; run(); };
  const pull = (e: PointerEvent) => {
    const d = drag.current; if (!d) return; const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
    if (d.moved) { const gap = Math.max(1, e.timeStamp - d.time); d.speed = 0.7 * ((e.clientX - d.last) / gap) + 0.3 * d.speed; d.last = e.clientX; d.time = e.timeStamp; go(d.at - (dx / step()) * PACE * 1000); }
  };
  const up = (e: PointerEvent) => {
    const d = drag.current; if (!d) return; drag.current = undefined; let v = d.moved && e.timeStamp - d.time < 90 ? Math.max(-3, Math.min(3, d.speed)) : 0, was = performance.now(); const over = e.pointerType === 'mouse' && box.current!.matches(':hover'), one = step();
    const on = (now: number) => { const gap = Math.min(40, now - was); was = now; go(Number(glide.current?.currentTime ?? 0) - ((v * gap) / one) * PACE * 1000); v *= 0.95 ** (gap / 16); if (Math.abs(v) > 0.02) slide.current = requestAnimationFrame(on); else { held.current = over; run(); } };
    slide.current = requestAnimationFrame(on); if (d.moved) { const stop = (c: Event) => { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 60); }
  };
  /** One film along, for a thumb or a keyboard. */
  const turn = (by: 1 | -1) => {
    if (hold) onTurn(by); if (!glide.current) return void box.current!.querySelector('.rail')!.scrollBy({ left: by * step() });
    cancelAnimationFrame(slide.current); const from = Number(glide.current.currentTime ?? 0), began = performance.now(); held.current = true; run();
    const on = (now: number) => { const t = Math.min(1, (now - began) / 380); go(from + by * PACE * 1000 * (1 - (1 - t) ** 3)); if (t < 1) slide.current = requestAnimationFrame(on); else { held.current = false; run(); } }; slide.current = requestAnimationFrame(on);
  };
  const mouse = (on: boolean) => (e: PointerEvent) => { if (e.pointerType === 'mouse' && !drag.current) { cancelAnimationFrame(slide.current); held.current = on; run(); } };

  return <div className="fan" ref={box} onPointerEnter={mouse(true)} onPointerLeave={mouse(false)}
    /* The film in the middle covers half of a phone, so a swipe has to work on it too. Its own controls are left alone. */
    onPointerDown={(e) => { const v = (e.target as Element).closest('video.watching')?.getBoundingClientRect(); if (!(e.target as Element).closest('.under,input') && !(v && e.clientY > v.bottom - 76)) down(e); }} onPointerMove={pull} onPointerUp={up} onPointerCancel={up}>
    {/* The same films are listed with their names further down, so this row is only for looking and for a pointer. */}
    <div className="rail" aria-hidden="true"><div className="track" ref={track}>
      {[...films, ...films].map((f, i) => <button type="button" key={i} tabIndex={-1} className={[i < n ? '' : 'again', hot === i ? 'hot' : ''].join(' ').trim() || undefined} onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !drag.current) setHot(i); }} onPointerLeave={() => setHot(-1)} onClick={() => onPick(f.id)}>
        <span>{ready.has(f.id) && <img src={f.still} alt="" width={360} height={640} decoding="async" draggable={false} />}{hot === i && !hold ? <Clip key="whole" src={f.whole} /> : seen.live && i >= seen.from && i <= seen.to && <Clip key="part" src={f.clip} />}{hot === i ? <b>Click for sound</b> : <i />}</span></button>)}</div></div>
    <div className="middle">{children}</div>
    <div className="under"><button type="button" className="arrow" aria-label="Previous film" onClick={() => turn(-1)}>←</button><div>{under || <button type="button" className="halt" onClick={() => { halt.current = !stopped; setStopped(!stopped); run(); }}>{stopped ? 'Move the films' : 'Pause the films'}</button>}</div><button type="button" className="arrow" aria-label="Next film" onClick={() => turn(1)}>→</button></div></div>;
}
