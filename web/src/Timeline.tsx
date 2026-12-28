import { type MutableRefObject, type PointerEvent as Press, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './timeline.css';

/** One block on the timeline. `row` is its place among the shots; the product and the last card stay where they are and have none. */
export type Block = { key: string; scene: number; row: number | null; seconds: number; name: string; words: string; still?: string; video?: string; color?: string };
type Props = {
  blocks: Block[]; scene: number; onPick: (scene: number) => void;
  /** Set by the player: moves the film to a second. */ seek: MutableRefObject<((to: number) => void) | null>;
  /** Called by the player with the second it shows. */ clock: MutableRefObject<((second: number) => void) | null>;
  onTrim: (row: number, side: 'start' | 'end', by: number) => void; onMove: (from: number, to: number) => void; onSplit: (row: number, at: number) => void; onCopy: (row: number) => void; onRemove: (row: number) => void;
  undo?: (() => void) | undefined; redo?: (() => void) | undefined; full: boolean;
  /** The place where something new goes, counted in shots, and what can go there. */ gap: number | null; onGap: (gap: number | null) => void; adding: ReactNode;
};
const mark = (n: number) => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`, STEPS = [1, 2, 5, 10, 15, 30, 60];

/** Every shot of the film in a row, as long as it lasts. Drag an edge to change the length, drag a shot to move it, and press a plus to put something in between. */
export function Timeline({ blocks, scene, onPick, seek, clock, onTrim, onMove, onSplit, onCopy, onRemove, undo, redo, full, gap, onGap, adding }: Props) {
  const box = useRef<HTMLDivElement>(null), head = useRef<HTMLElement>(null), now = useRef(0), [wide, setWide] = useState(900), [zoom, setZoom] = useState(0), [drag, setDrag] = useState<{ row: number; to: number; x: number } | null>(null);
  const starts = blocks.reduce<number[]>((a, b) => [...a, a.at(-1)! + b.seconds], [0]), total = starts.at(-1)!, fit = (wide - 40) / total, pps = zoom || Math.min(110, Math.max(wide < 600 ? 34 : 15, fit)), picked = blocks[scene], row = picked?.row ?? null, shots = blocks.filter((b) => b.row !== null).length;
  useLayoutEffect(() => { const el = box.current!, o = new ResizeObserver(() => setWide(el.clientWidth)); o.observe(el); setWide(el.clientWidth); return () => o.disconnect(); }, []);
  const place = (t: number) => { now.current = t; const el = head.current, b = box.current; if (!el || !b) return; const x = t * pps; el.style.transform = `translateX(${x}px)`; if (x < b.scrollLeft + 10 || x > b.scrollLeft + b.clientWidth - 60) b.scrollLeft = Math.max(0, x - 60); };
  useLayoutEffect(() => { clock.current = place; place(Math.min(now.current, total)); });
  const at = (e: { clientX: number }) => { const b = box.current!; return Math.min(total, Math.max(0, (e.clientX - b.getBoundingClientRect().left - 14 + b.scrollLeft) / pps)); };
  const step = STEPS.find((s) => s * pps >= 56) ?? 60;
  /** Follows a finger or the mouse until it lets go. */
  const follow = (e: Press<HTMLElement>, move: (e: PointerEvent) => void, end?: (e: PointerEvent) => void) => {
    const el = e.currentTarget, id = e.pointerId; el.setPointerCapture(id); const on = (x: PointerEvent) => { if (x.pointerId === id) move(x); }, off = (x: PointerEvent) => { if (x.pointerId !== id) return; removeEventListener('pointermove', on); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); if (x.type === 'pointerup') end?.(x); else setDrag(null); };
    addEventListener('pointermove', on); addEventListener('pointerup', off); addEventListener('pointercancel', off);
  };
  const latest = useRef(onTrim); latest.current = onTrim;
  const pull = (e: Press<HTMLElement>, r: number, side: 'start' | 'end') => { e.stopPropagation(); e.preventDefault(); let left = e.clientX; follow(e, (x) => { const by = Math.round(((x.clientX - left) / pps) * 10) / 10; if (by) { left += by * pps; latest.current(r, side, by); } }); };
  const carry = (e: Press<HTMLElement>, b: Block) => {
    if (e.button || e.pointerType === 'touch' || b.row === null) return; const from = e.clientX, r = b.row; let to: number | null = null;
    follow(e, (x) => { if (to === null && Math.abs(x.clientX - from) < 6) return; const t = at(x), mids = blocks.flatMap((y, i) => (y.row === null ? [] : [{ row: y.row, mid: starts[i]! + y.seconds / 2 }])); to = mids.filter((m) => m.mid < t).length; setDrag({ row: r, to, x: x.clientX - from }); }, () => { setDrag(null); if (to !== null) { moved.current = true; const n = to > r ? to - 1 : to; if (n !== r) onMove(r, n); } });
  };
  const moved = useRef(false), scrub = (e: Press<HTMLElement>) => { if (e.button) return; seek.current?.(at(e)); follow(e, (x) => seek.current?.(at(x))); };
  /** A shot starts where the shots before it end. After the product or before it is the same place. */
  const gaps = blocks.flatMap((b, i) => (b.row !== null ? [{ n: b.row, x: starts[i]! }] : i === blocks.length - 1 ? [{ n: shots, x: starts[i]! }] : []));
  const split = () => { if (row !== null) onSplit(row, now.current - starts[scene]!); }, keys = (e: React.KeyboardEvent, r: number | null) => { if (r !== null && (e.key === 'Delete' || e.key === 'Backspace') && shots > 1) { e.preventDefault(); onRemove(r); } };
  useEffect(() => { const h = (e: KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || (e.target as Element).closest?.('input:not([type=range]),textarea,select')) return; const f = e.shiftKey ? redo : undo; if (f) { e.preventDefault(); f(); } }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, [undo, redo]);
  return <section className="tl" aria-label="Timeline">
    <div className="tools"><b>Timeline</b><button type="button" disabled={!undo} onClick={undo}>Undo</button><button type="button" disabled={!redo} onClick={redo}>Redo</button><i /><button type="button" className="add" disabled={full} aria-expanded={gap !== null} onClick={() => onGap(gap === null ? (row === null ? shots : row + 1) : null)}>Add</button><button type="button" disabled={row === null || full} onClick={split}>Split</button><button type="button" disabled={row === null || full} onClick={() => onCopy(row!)}>Copy</button><button type="button" disabled={row === null || shots < 2} onClick={() => onRemove(row!)}>Remove</button>
      <span><button type="button" aria-label="Zoom out" disabled={pps <= Math.min(fit, 15)} onClick={() => setZoom(Math.max(Math.min(fit, 15), pps / 1.5))}>−</button><button type="button" onClick={() => setZoom(0)}>Fit</button><button type="button" aria-label="Zoom in" disabled={pps >= 240} onClick={() => setZoom(Math.min(240, pps * 1.5))}>+</button></span></div>
    {gap !== null && adding}
    <div className="belt" ref={box}><div className="reel" style={{ width: total * pps + 28 }}>
      <div className="ruler" onPointerDown={scrub}>{Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => <span key={i} style={{ left: i * step * pps }}>{mark(i * step)}</span>)}</div>
      <div className="gaps">{gaps.map((g) => <button key={g.n} type="button" style={{ left: g.x * pps }} disabled={full} aria-label={g.n === 0 ? 'Add before the first shot' : g.n === shots ? 'Add after the last shot' : `Add between shot ${g.n} and ${g.n + 1}`} aria-expanded={gap === g.n} onClick={() => onGap(gap === g.n ? null : g.n)}>+</button>)}</div>
      <ol>{blocks.map((b, i) => { const on = i === scene; return <li key={b.key} className={`${on ? 'on' : ''}${b.row === null ? ' fixed' : ''}${drag?.row === b.row && b.row !== null ? ' held' : ''}`} style={{ left: starts[i]! * pps, width: b.seconds * pps - 3, ...(drag && drag.row === b.row ? { transform: `translateX(${drag.x}px)` } : {}) }}>
        <button type="button" className="shot" aria-pressed={on} aria-label={`${b.name}, ${b.seconds} seconds${b.words ? `: ${b.words}` : ''}`} style={{ backgroundColor: b.color, ...(b.still ? { backgroundImage: `url("${b.still}")` } : {}) }} onPointerDown={(e) => carry(e, b)} onClick={(e) => { if (moved.current) { moved.current = false; return; } if (e.detail) seek.current?.(at(e)); else onPick(b.scene); }} onKeyDown={(e) => keys(e, b.row)}>{b.video && <video src={b.video} muted playsInline preload="metadata" />}<span>{b.words || b.name}</span><em>{b.seconds} s</em></button>
        {b.row !== null && (['start', 'end'] as const).map((side) => <i key={side} className={`edge ${side}`} role="slider" tabIndex={on ? 0 : -1} aria-label={side === 'start' ? 'Start of this shot' : 'End of this shot'} aria-valuenow={b.seconds} aria-valuetext={`${b.seconds} seconds`} onPointerDown={(e) => pull(e, b.row!, side)} onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 0.5 : e.key === 'ArrowLeft' ? -0.5 : 0; if (d) { e.preventDefault(); onTrim(b.row!, side, d); } }} />)}</li>; })}
        {drag && <li className="drop" aria-hidden="true" style={{ left: (gaps.find((g) => g.n === drag.to)?.x ?? 0) * pps - 3 }} />}</ol>
      <b className="head" ref={head} aria-hidden="true" onPointerDown={scrub} /></div></div>
  </section>;
}
