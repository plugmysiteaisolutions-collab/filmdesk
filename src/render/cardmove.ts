import { type Card, template } from '../core/cards.ts';
import type { Brand } from '../core/schema.ts';
import { blend } from './stage.ts';

/** How long a moving picture lasts, in seconds. */
export const MOVE = 6;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export type Moving = (t: number) => void;
export const MOVES = { camera: 'Close up, then the whole picture', turn: 'Turning in 3D', ring: 'A ring of posters in 3D' } as const;
export type Move = keyof typeof MOVES;
/** What a moving picture needs to know besides the picture itself. `back` is the color of the room around it in 3D. */
export type MoveOptions = { how: Move; close: boolean; back: string; light: string };
/** How this picture moves, with the room around it in the brand's color. */
export const moveOf = (card: Card, brand: Brand, how: Move): MoveOptions => ({ how, close: template(card.template).kind === 'ad', back: blend(brand.colors.primary, '#0b0c12', 0.72), light: blend(brand.colors.primary, '#ffffff', 0.3) });
export const mover = (root: ParentNode & Node, o: MoveOptions): Moving => (o.how === 'camera' ? flat(root, o.close) : deep(root as HTMLElement, o));

/**
 * Makes a drawn picture move. An ad starts close on its big line, the words land one by one, and the camera pulls back to show what they are written on.
 * Any other layout keeps still while its lines arrive in reading order. Call it after `fitCard`, with the words at their final size.
 */
function flat(root: ParentNode, close: boolean): Moving {
  const page = root.querySelector<HTMLElement>('.cd')!, W = parseFloat(page.style.width), H = parseFloat(page.style.height), at = page.getBoundingClientRect(), k = W / at.width;
  const all = [...page.querySelectorAll<HTMLElement>('[data-box]')].filter((b) => b.textContent?.trim()), size = (b: HTMLElement) => ((b.textContent ?? '').trim().length < 3 ? 0 : parseFloat((b.firstElementChild as HTMLElement).style.fontSize) || 0);
  const lead = close ? all.reduce<HTMLElement | null>((a, b) => (size(b) > (a ? size(a) : 0) ? b : a), null) : null, r = lead?.firstElementChild?.getBoundingClientRect();
  // Words are measured first and wrapped after, because wrapping them must not move anything.
  const words = (b: HTMLElement) => { const out: HTMLElement[] = [], walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), texts: Text[] = []; while (walk.nextNode()) texts.push(walk.currentNode as Text); for (const x of texts) x.replaceWith(...x.data.split(/(\s+)/).filter(Boolean).map((w) => { if (!w.trim()) return document.createTextNode(w); const s = document.createElement('span'); s.textContent = w; out.push(s); return s; })); return out; };
  const zoom = r ? Math.min(2.1, Math.max(1.12, Math.min(W / (r.width * k * 1.22), H / (r.height * k * 1.5)))) : 1, px = r ? (r.left + r.width / 2 - at.left) * k : W / 2, py = r ? (r.top + r.height / 2 - at.top) * k : H / 2;
  const rest = all.filter((b) => b !== lead), from = lead ? 2.35 : 0.25, gap = Math.min(0.55, (lead ? 1.5 : 2.9) / Math.max(1, rest.length));
  const parts = [...(lead ? [{ start: 0.15, step: 0.16, words: words(lead) }] : []), ...rest.map((b, i) => { const w = words(b); return { start: from + i * gap, step: Math.min(0.12, 0.6 / Math.max(1, w.length)), words: w }; })];
  // A long big line still has to be complete before the camera leaves it.
  if (lead) parts[0]!.step = Math.min(0.16, 1.2 / Math.max(1, parts[0]!.words.length));
  page.style.transformOrigin = '0 0';
  return (t) => {
    for (const p of parts) p.words.forEach((w, i) => { w.style.opacity = String(Math.round(clamp((t - p.start - i * p.step) / 0.1) * 100) / 100); });
    const back = ease(clamp((t - 1.75) / 1.05)), z = 1 + (zoom * (1 + 0.03 * clamp(t / 1.75)) - 1) * (1 - back) + 0.035 * clamp((t - 2.8) / (MOVE - 2.8)) * back;
    // The picture always covers the frame, so its edge is never seen.
    const hold = (p: number, full: number) => Math.min(0, Math.max(full * (1 - z), full / 2 - p * z)), mx = hold(px + (W / 2 - px) * back, W), my = hold(py + (H / 2 - py) * back, H);
    page.style.transform = `translate(${mx.toFixed(2)}px,${my.toFixed(2)}px) scale(${z.toFixed(5)})`;
  };
}

const out = (x: number) => 1 - (1 - x) ** 4;
/** Stands the finished picture up in a room, as one thick panel or as a ring of them. Each panel gets its own full transform, so it draws the same in every browser. */
function deep(root: HTMLElement, { how, back, light }: MoveOptions): Moving {
  const page = root.querySelector<HTMLElement>('.cd')!, W = parseFloat(page.style.width), H = parseFloat(page.style.height), P = Math.max(W, H) * 1.5, room = document.createElement('div'), div = (css: string, to: HTMLElement) => { const d = document.createElement('div'); d.style.cssText = css; to.append(d); return d; };
  room.style.cssText = `position:relative;overflow:hidden;width:${W}px;height:${H}px;background:radial-gradient(circle at 50% 42%,${light},${back} 72%)`; page.replaceWith(room);
  const s = how === 'ring' ? 0.5 : 0.8, w = W * s, h = H * s, r = Math.min(W, H) * 0.022, place = `position:absolute;left:${(W - w) / 2}px;top:${(H - h) / 2}px;width:${w}px;height:${h}px;border-radius:${r}px;overflow:hidden;`;
  const stand = (to: HTMLElement, copy: HTMLElement) => { copy.style.transform = `scale(${s})`; copy.style.transformOrigin = '0 0'; to.append(copy); };
  if (how === 'turn') {
    const shade = div(`position:absolute;left:${W * 0.12}px;top:${H * 0.5 + h * 0.47}px;width:${W * 0.76}px;height:${H * 0.09}px;background:radial-gradient(closest-side,rgba(0,0,0,.5),transparent)`, room), thick = Array.from({ length: 9 }, (_, i) => div(`${place}background:${i ? '#d9d6cf' : '#8f8c86'}`, room)), face = div(place, room); stand(face, page);
    const shine = div(`position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.38) 50%,transparent 60%)`, face);
    return (t) => {
      const come = out(clamp(t / 1.5)), end = ease(clamp((t - 4.4) / 1.2)), y = (-76 + 58 * come + 9 * clamp((t - 0.8) / 3.6) * 4) * (1 - end), x = (16 - 11 * come) * (1 - end), z = -W * (1.5 * (1 - come) - 0.12 * end), up = H * 0.012 * Math.sin(t * 1.5) * (1 - end), at = `perspective(${P}px) translate3d(${(W * 0.5 * (1 - come)).toFixed(1)}px,${up.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
      thick.forEach((e, i) => { e.style.transform = `${at} translateZ(${((i - 9) * W * 0.004).toFixed(1)}px)`; }); face.style.transform = at; shine.style.transform = `translateX(${(-90 + 200 * clamp((t - 0.7) / 2.6)).toFixed(1)}%)`; shade.style.opacity = String(Math.round(come * 100) / 100); shade.style.transform = `scale(${(0.7 + 0.3 * come).toFixed(3)},1)`;
    };
  }
  const n = 8, R = (w / 2 / Math.tan(Math.PI / n)) * 1.14, panels = Array.from({ length: n }, (_, i) => { const e = div(place, room); stand(e, i ? (page.cloneNode(true) as HTMLElement) : page); return { e, dim: div(`position:absolute;inset:0;background:${back}`, e) }; });
  return (t) => {
    const go = out(clamp(t / 3.5)), near = ease(clamp((t - 3) / 1.25)), full = P * (1 - s), z = -W * (0.3 - 0.5 * go) * (1 - near) + (full + P * s * 0.03 * clamp((t - 4.25) / 1.75)) * near, tilt = (-14 + 6 * go) * (1 - near);
    panels.forEach(({ e, dim }, i) => { const a = (360 / n) * i - 250 * (1 - go), c = Math.cos((a * Math.PI) / 180); e.style.transform = `perspective(${P}px) translateZ(${z.toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg) translateZ(${(-R).toFixed(1)}px) rotateY(${a.toFixed(2)}deg) translateZ(${R.toFixed(1)}px)`; e.style.zIndex = String(Math.round(c * 100) + 100); dim.style.opacity = c < 0.02 ? '1' : String(Math.round((1 - c) * 60) / 100); e.style.borderRadius = `${(r * (1 - near)).toFixed(1)}px`; });
  };
}
