import { cardsOf, crowd, rowsOf, turnsOf, type Said, type TrickId } from '../core/tricks.ts';
import { burst, calendar, cube, finger, floating, kaleido, letters, typed } from './tricks2.ts';
import { type Format } from '../core/formats.ts';
import type { Scene } from '../core/schema.ts';

/** The picture of one moment, whole. */
export type Pic = { el: CanvasImageSource; w: number; h: number; /** The middle of the face, 0 at the top. */ face?: number; /** The pictures before this one, nearest first, and which one this is. */ before?: Pic[]; n?: number; /** The camera is already here. */ still?: boolean; /** Which one of how many, on counted cards. */ of?: number; /** A number that counts up. */ year?: { from: string; to: string; under: string } | null; /** Words the effect sets itself. */ said?: Said | null };
type Media = HTMLImageElement & HTMLVideoElement;
export type C = CanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number; r?: number };
const TAU = Math.PI * 2;
export const cl = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => { const u = cl(x); return u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; };

/** Fills a box with the picture. `near` comes closer, `fx` moves the view from its left edge, 0, to its right edge, 1. */
export function put(c: C, p: Pic, b: Box, near = 1, fx = 0.5, fy?: number) {
  const k = Math.max(b.w / p.w, b.h / p.h) * near, w = b.w / k, h = b.h / k, x = (p.w - w) * fx, y = fy === undefined ? Math.max(0, Math.min(p.h - h, (p.face ?? 0.38) * p.h - h * 0.45)) : (p.h - h) * fy;
  c.drawImage(p.el, x, y, w, h, b.x, b.y, b.w, b.h);
}
const round = (c: C, b: Box) => { const r = Math.min(b.r ?? 0, b.w / 2, b.h / 2); c.beginPath(); c.moveTo(b.x + r, b.y); c.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r); c.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r); c.arcTo(b.x, b.y + b.h, b.x, b.y, r); c.arcTo(b.x, b.y, b.x + b.w, b.y, r); c.closePath(); };
const inside = (c: C, b: Box, draw: () => void) => { c.save(); round(c, b); c.clip(); draw(); c.restore(); };
const fill = (c: C, b: Box, color: string | CanvasGradient) => { round(c, b); c.fillStyle = color; c.fill(); };
export const wash = (c: C, W: number, H: number, how: GlobalCompositeOperation, color: string | CanvasGradient, much = 1) => { c.save(); c.globalCompositeOperation = how; c.globalAlpha = much; c.fillStyle = color; c.fillRect(0, 0, W, H); c.restore(); };
const shade = (c: C, x: number, y: number, r0: number, r1: number, ...stops: [number, string][]) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); for (const [at, color] of stops) g.addColorStop(at, color); return g; };

function fisheye(c: C, p: Pic, W: number, H: number, t: number) {
  const R = Math.min(W * 0.56, H * 0.46), x = W / 2, y = H * (W > H ? 0.5 : 0.42), rings = 80; c.fillStyle = '#050505'; c.fillRect(0, 0, W, H);
  // Each ring shows the picture a little smaller than the one inside it, which bends straight lines outwards.
  const side = R * 2, k = Math.max(side / p.w, side / p.h), cx = p.w * (0.5 + 0.05 * Math.sin(t * 0.9)), cy = Math.max((side / k) / 2, Math.min(p.h - side / k / 2, (p.face ?? 0.38) * p.h + (p.h * 0.02) * Math.sin(t * 1.3)));
  for (let i = rings; i > 0; i--) {
    const u = i / rings, z = k * (0.98 + 1.05 * (1 - u ** 2.2)) * (1 + 0.05 * Math.sin(t * 1.1)); c.save(); c.beginPath(); c.arc(x, y, R * u + 0.6, 0, TAU); c.clip(); c.drawImage(p.el, x - cx * z, y - cy * z, p.w * z, p.h * z); c.restore();
  }
  c.fillStyle = shade(c, x, y, R * 0.55, R * 1.01, [0, 'rgba(0,0,0,0)'], [0.75, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,.92)']); c.beginPath(); c.arc(x, y, R * 1.01, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(150,190,255,.16)'; c.lineWidth = R * 0.012; c.beginPath(); c.arc(x, y, R * 0.985, 0, TAU); c.stroke();
}
function mirror(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const near = 1.02 + 0.1 * (t / total), half: Box = { x: 0, y: H / 2, w: W, h: H / 2 };
  put(c, p, half, near); c.save(); c.translate(W, H); c.rotate(Math.PI); put(c, p, half, near); c.restore();
  wash(c, W, H, 'saturation', '#808080'); const g = c.createLinearGradient(0, 0, 0, H); for (const [at, a] of [[0, 0.35], [0.3, 0], [0.42, 0.45], [0.5, 0.75], [0.58, 0.45], [0.7, 0], [1, 0.35]] as const) g.addColorStop(at, `rgba(0,0,0,${a})`); wash(c, W, H, 'source-over', g);
}
function swing(c: C, p: Pic, W: number, H: number, t: number) {
  const every = 1.05, all: Box = { x: 0, y: 0, w: W, h: H }, at = (s: number) => { const n = Math.floor(Math.max(0, s) / every), k = ease((Math.max(0, s) - n * every - (every - 0.3)) / 0.3), from = n % 2; return from + (1 - 2 * from) * k; };
  // While it moves, a few moments are mixed, as a camera would blur them.
  for (let i = 0; i < 6; i++) { const v = at(t - i * 0.012); c.globalAlpha = 1 / (i + 1); put(c, p, all, 1.42 + 0.1 * Math.sin(Math.PI * v), 0.06 + 0.88 * v); } c.globalAlpha = 1;
}
function flash(c: C, p: Pic, W: number, H: number, t: number) {
  // At most three changes a second, so it stays safe for people who are sensitive to flashing.
  const step = Math.floor(t / 0.36), look = [0, 1, 0, 2][step % 4]!, all: Box = { x: 0, y: 0, w: W, h: H }; put(c, p, all, [1.02, 1.25, 1.12][step % 3]!);
  if (look === 1) { wash(c, W, H, 'saturation', '#808080'); wash(c, W, H, 'multiply', '#2742d8'); wash(c, W, H, 'source-over', 'rgba(0,4,30,.25)'); }
  if (look === 2) { wash(c, W, H, 'saturation', '#808080', 0.75); wash(c, W, H, 'screen', '#6f7480'); }
}
function glitch(c: C, p: Pic, W: number, H: number, t: number) {
  const every = 1.15, n = Math.floor(t / every), u = t - n * every, on = u > every - 0.3 || (n > 0 && u < 0.06), all: Box = { x: 0, y: 0, w: W, h: H }, near = [1, 1.3, 1.08, 1.45][n % 4]!, fx = [0.5, 0.35, 0.6, 0.5][n % 4]!; put(c, p, all, near, fx); if (!on) return;
  let seed = Math.floor(t * 12) * 7919 + 17; const roll = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let y = 0; y < H;) { const h = H * (0.012 + roll() * 0.09), off = roll() > 0.45 ? (roll() - 0.5) * W * 0.34 : 0; c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip(); put(c, p, { ...all, x: off }, near, fx); if (off) { put(c, p, { ...all, x: off + (off > 0 ? -W : W) }, near, fx); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.5; c.fillStyle = roll() > 0.5 ? '#ff2a55' : '#19e3ff'; c.fillRect(0, y, W, h); } c.restore(); y += h; }
  c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += H / 240) c.fillRect(0, y, W, H / 700);
}
function echo(c: C, p: Pic, W: number, H: number, t: number) {
  const step = 0.7, along = (t * 0.32) % 1; let s = step ** -along; put(c, p, { x: 0, y: 0, w: W, h: H }, 1.02);
  for (let i = 0; i < 9; i++) {
    if (s < 1.02) { const w = W * s, h = H * s, b: Box = { x: (W - w) / 2, y: (H - h) * 0.42, w, h, r: W * 0.05 * s }; c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = W * 0.06 * s; fill(c, b, '#000'); c.restore(); inside(c, b, () => { put(c, p, b, 1.02); }); round(c, b); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1, W * 0.006 * s); c.stroke(); }
    s *= step; if (s < 0.04) break;
  }
}
/** Where the picture before lies as a print, in parts of the frame. It takes turns between the sides. */
const PRINT = 0.27, spotAt = (n: number) => ({ x: n % 2 ? 0.74 : 0.26, y: [0.52, 0.49, 0.54][n % 3]!, turn: (n % 2 ? 1 : -1) * [0.07, 0.04, 0.1][n % 3]! });
function pull(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const n = p.n ?? 0, all = [p, ...(p.before ?? [])], moves = all.length > 1 && !p.still, move = Math.min(0.55, total * 0.5), e = moves ? 1 - (1 - cl(t / move)) ** 3 : 1, near = (p.still ? 1 : 1.05 - 0.05 * cl(t / total)) * (1 / PRINT) ** (1 - e) / (moves ? 1 + 0.05 * (1 - e) : 1);
  const spot = spotAt(n), z0 = 1 / PRINT, fx = (W / 2 - spot.x * W * z0) / (1 - z0), fy = (H / 2 - spot.y * H * z0) / (1 - z0);
  const page = (i: number) => { const pic = all[i]!; put(c, pic, { x: 0, y: 0, w: W, h: H }); const inner = all[i + 1]; if (!inner) return; const s = spotAt(n - i), w = W * PRINT, h = H * PRINT, edge = W * 0.012;
    c.save(); c.translate(s.x * W, s.y * H); c.rotate(s.turn); c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = W * 0.03 * near; c.shadowOffsetY = W * 0.01 * near; c.fillStyle = '#fff'; c.fillRect(-w / 2 - edge, -h / 2 - edge, w + edge * 2, h + edge * 2); c.restore();
    c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip(); c.translate(-w / 2, -h / 2); c.scale(PRINT, PRINT); page(i + 1); c.restore(); };
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.translate(W / 2, H / 2); c.rotate(-spot.turn * (moves ? 1 - e : 0)); c.translate(-W / 2, -H / 2); c.translate(fx, fy); c.scale(near, near); c.translate(-fx, -fy); page(0);
}
function screens(c: C, p: Pic, W: number, H: number, t: number) {
  const u = Math.min(W, H) / 1080, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#6d4a2f'); g.addColorStop(0.5, '#8a6040'); g.addColorStop(1, '#4f3421'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // The grain of a wooden table.
  for (let i = 0; i < 46; i++) { const y = (H * i) / 46; c.strokeStyle = `rgba(${i % 3 ? '40,22,10' : '255,214,170'},${0.05 + (i % 5) * 0.012})`; c.lineWidth = (2 + (i % 4) * 2) * u; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + 26 * u * Math.sin(i * 1.7), W * 0.7, y - 26 * u * Math.cos(i), W, y + 12 * u * Math.sin(i)); c.stroke(); } c.fillStyle = shade(c, W * 0.4, H * 0.3, 0, Math.max(W, H) * 0.75, [0, 'rgba(255,225,180,.28)'], [1, 'rgba(0,0,0,.45)']); c.fillRect(0, 0, W, H);
  const wide = W > H, thing = (x: number, y: number, turn: number, wait: number, draw: () => void) => { const k = 1 - (1 - cl((t - wait) / 0.45)) ** 4; if (k <= 0) return; c.save(); c.translate(x * W, y * H - (1 - k) * 160 * u); c.rotate(turn + 0.01 * Math.sin(t * 1.4 + x * 9)); c.scale(u * (1.12 - 0.12 * k), u * (1.12 - 0.12 * k)); c.globalAlpha = cl(k * 3); draw(); c.restore(); };
  const body = (b: Box, color: string) => { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 50 * u; c.shadowOffsetX = 14 * u; c.shadowOffsetY = 26 * u; fill(c, b, color); c.restore(); round(c, b); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 3; c.stroke(); }, screen = (b: Box, near: number, fx: number) => { fill(c, { x: b.x - 9, y: b.y - 9, w: b.w + 18, h: b.h + 18, r: (b.r ?? 0) + 9 }, '#050505'); inside(c, b, () => put(c, p, b, near, fx)); }, dot = (x: number, y: number, r: number, color: string) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = color; c.fill(); };
  // A camera seen from behind.
  thing(wide ? 0.2 : 0.42, wide ? 0.36 : 0.2, -0.07, 0, () => { fill(c, { x: -120, y: -262, w: 210, h: 60, r: 18 }, '#24262a'); body({ x: -370, y: -225, w: 740, h: 450, r: 46 }, '#2b2d32'); screen({ x: -320, y: -175, w: 520, h: 350, r: 14 }, 1, 0.5); dot(290, -110, 34, '#17181b'); dot(290, 40, 62, '#17181b'); dot(290, 40, 24, '#3a3d44'); });
  thing(wide ? 0.53 : 0.72, wide ? 0.5 : 0.53, 0.09, 0.15, () => { body({ x: -170, y: -345, w: 340, h: 690, r: 56 }, '#15161a'); screen({ x: -148, y: -323, w: 296, h: 646, r: 38 }, 1.05, 0.5); fill(c, { x: -44, y: -306, w: 88, h: 24, r: 12 }, '#050505'); });
  thing(wide ? 0.8 : 0.38, wide ? 0.4 : 0.63, -0.05, 0.3, () => { body({ x: -395, y: -165, w: 790, h: 330, r: 120 }, '#d8452e'); screen({ x: -225, y: -128, w: 450, h: 256, r: 14 }, 1.3, 0.5); fill(c, { x: -345, y: -18, w: 84, h: 28, r: 6 }, '#2a1210'); fill(c, { x: -317, y: -46, w: 28, h: 84, r: 6 }, '#2a1210'); for (const [x, y] of [[303, -46], [303, 38], [262, -4], [344, -4]] as const) dot(x, y, 17, '#ffe7c2'); });
}
function posts(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const wide = W > H, w = wide ? H * 0.62 : W * 0.86, x = (W - w) / 2, bar = w * 0.11, gap = w * 0.05, top = H * (wide ? 0.04 : 0.085) - w * 0.05 * (t / total), ph = wide ? H * 0.38 : (H * 0.8 - bar * 3 - gap) / 2, u = w / 930; c.fillStyle = '#eceae5'; c.fillRect(0, 0, W, H);
  // One picture behind both posts. The bars between them hide a slice of it, as a wall between two windows does.
  const view: Box = { x, y: top + bar, w, h: ph * 2 + bar * 2 + gap };
  for (let i = 0; i < 2; i++) {
    const y = top + i * (ph + bar * 2 + gap), card: Box = { x, y, w, h: ph + bar * 2, r: 34 * u }; c.save(); c.shadowColor = 'rgba(30,24,14,.22)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 14 * u; fill(c, card, '#ffffff'); c.restore();
    c.save(); c.beginPath(); c.rect(x, y + bar, w, ph); c.clip(); const near = 1.06 + 0.05 * (t / total), k = Math.max(view.w / p.w, view.h / p.h) * near, dh = p.h * k, dy = Math.min(view.y, Math.max(view.y + view.h - dh, view.y + ph * 0.52 - (p.face ?? 0.38) * dh)); c.drawImage(p.el, view.x + (view.w - p.w * k) / 2, dy, p.w * k, dh); c.restore();
    c.beginPath(); c.arc(x + bar * 0.62, y + bar / 2, bar * 0.28, 0, TAU); c.fillStyle = '#e8622c'; c.fill(); fill(c, { x: x + bar * 1.12, y: y + bar * 0.3, w: w * 0.24, h: bar * 0.17, r: 9 * u }, '#23252a'); fill(c, { x: x + bar * 1.12, y: y + bar * 0.58, w: w * 0.15, h: bar * 0.13, r: 9 * u }, '#b9b7b1');
    const by = y + bar + ph + bar / 2, liked = t > 0.7 + i * 0.5, pop = 1 + 0.5 * Math.max(0, 1 - Math.abs(t - 0.8 - i * 0.5) / 0.14), hx = x + bar * 0.62, s = bar * 0.25 * pop; c.lineWidth = 6 * u; c.strokeStyle = '#23252a'; c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx, by + s); c.bezierCurveTo(hx - s * 2, by - s * 0.3, hx - s * 0.9, by - s * 1.5, hx, by - s * 0.45); c.bezierCurveTo(hx + s * 0.9, by - s * 1.5, hx + s * 2, by - s * 0.3, hx, by + s); if (liked) { c.fillStyle = '#e8622c'; c.fill(); } else c.stroke();
    c.beginPath(); c.arc(x + bar * 1.45, by, bar * 0.22, 0.75 * Math.PI, 2.6 * Math.PI); c.lineTo(x + bar * 1.22, by + bar * 0.24); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(x + bar * 2.05, by - bar * 0.2); c.lineTo(x + bar * 2.5, by - bar * 0.2); c.lineTo(x + bar * 2.22, by + bar * 0.24); c.closePath(); c.stroke();
  }
}
/** Lines of a picture, white on black. The picture is laid over itself, moved a little: what differs is an edge. */
let pad: [HTMLCanvasElement, HTMLCanvasElement] | null = null;
function lines(p: Pic, W: number, H: number, near: number): HTMLCanvasElement {
  const k = Math.min(1, 620 / Math.min(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), all: Box = { x: 0, y: 0, w, h }; pad ??= [document.createElement('canvas'), document.createElement('canvas')];
  for (const x of pad) if (x.width !== w || x.height !== h) { x.width = w; x.height = h; } const [a, b] = pad.map((x) => x.getContext('2d')!) as [C, C];
  for (const x of [a, b]) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; } put(a, p, all, near); wash(a, w, h, 'saturation', '#808080');
  // Both directions, one after the other, so that upright and level edges are drawn alike.
  b.drawImage(a.canvas, 0, 0); b.globalCompositeOperation = 'difference'; b.drawImage(a.canvas, 1.4, 1.4); b.globalCompositeOperation = 'source-over';
  a.save(); a.globalCompositeOperation = 'difference'; a.drawImage(a.canvas, -1.4, 1.4); a.globalCompositeOperation = 'lighten'; a.drawImage(b.canvas, 0, 0); a.restore();
  wash(a, w, h, 'color-burn', '#f3f3f3'); wash(a, w, h, 'color-dodge', '#dedede'); return a.canvas;
}
/** The picture as a drawing on a blue board. */
function drawing(c: C, p: Pic, W: number, H: number, near: number) {
  c.fillStyle = '#10204a'; c.fillRect(0, 0, W, H); const step = Math.min(W, H) / 15; c.strokeStyle = 'rgba(160,190,255,.13)'; c.lineWidth = Math.max(1, Math.min(W, H) / 700); c.beginPath(); for (let x = step / 2; x < W; x += step) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = step / 2; y < H; y += step) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
  c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(lines(p, W, H, near), 0, 0, W, H); c.restore();
}
function sketch(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const near = 1.03 + 0.05 * (t / total), in_ = 1 - (1 - cl(t / 0.5)) ** 3, x = W * (1.25 - 0.72 * in_ - 0.1 * (t / total)), lean = Math.min(W, H) * 0.16; put(c, p, { x: 0, y: 0, w: W, h: H }, near);
  c.save(); c.beginPath(); c.moveTo(x + lean, 0); c.lineTo(W * 1.6, 0); c.lineTo(W * 1.6, H); c.lineTo(x - lean, H); c.closePath(); c.clip(); drawing(c, p, W, H, near); c.restore();
  c.strokeStyle = '#ffd23f'; c.lineWidth = Math.min(W, H) * 0.012; c.beginPath(); c.moveTo(x + lean * 1.1, -H * 0.05); c.lineTo(x - lean * 1.1, H * 1.05); c.stroke();
}
function grow(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const near = 1.03, cols = W > H ? 8 : 5, rows = Math.max(3, Math.round((cols * H) / W)), w = W / cols, h = H / rows, from = Math.min(0.45, total * 0.2), span = Math.max(0.3, Math.min(1.9, total * 0.68) - from - 0.3), full = t >= from + span + 0.34;
  if (full) return put(c, p, { x: 0, y: 0, w: W, h: H }, near); drawing(c, p, W, H, near);
  // From the floor up, a little out of order, as things are carried into a room.
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const odd = ((q * 37 + r * 61) % 17) / 17, at = from + span * cl(((rows - 1 - r) / rows) * 0.78 + odd * 0.26), k = cl((t - at) / 0.3); if (k <= 0) continue; const e = 1 - (1 - k) ** 3, up = (1 - e) * h * 0.5;
    c.save(); c.beginPath(); c.rect(q * w - 0.5, r * h - up - 0.5, w + 1, h + 1); c.clip(); c.globalAlpha = cl(k * 2.5); c.translate(0, -up); put(c, p, { x: 0, y: 0, w: W, h: H }, near); c.restore();
    if (k < 1) { c.strokeStyle = `rgba(255,210,63,${1 - k})`; c.lineWidth = Math.min(W, H) * 0.005; c.strokeRect(q * w, r * h - up, w, h); }
  }
}
function count(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, second = total >= 1.5 && t >= total * 0.52; put(c, p, { x: 0, y: 0, w: W, h: H }, (second ? 1.34 : 1.02) + 0.05 * (t / total), second ? 0.42 : 0.5);
  const g = c.createLinearGradient(0, 0, 0, H); for (const [at, a] of [[0, 0.45], [0.24, 0], [0.5, 0], [0.78, 0.6], [1, 0.8]] as const) g.addColorStop(at, `rgba(0,0,0,${a})`); wash(c, W, H, 'source-over', g);
  const n = p.n || 1, of = Math.max(n, p.of ?? 1), k = 1 - (1 - cl(t / 0.22)) ** 3, x = W * (W > H ? 0.95 : 0.93), y = H * (W > H ? 0.15 : 0.15); c.textAlign = 'right'; c.textBaseline = 'alphabetic';
  c.font = `600 ${46 * u}px Inter,sans-serif`; const rest = `/${of}`, w = c.measureText(rest).width; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(rest, x, y); c.font = `800 ${108 * u}px Inter,sans-serif`; c.fillStyle = '#fff'; c.globalAlpha = k; c.fillText(String(n), x - w - 8 * u, y + (1 - k) * 40 * u); c.globalAlpha = 1;
}
function wall(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const all = [p, ...(p.before ?? [])], n = all.length, e = ease(cl(t / Math.min(1.5, total * 0.6))), a = 0.4, tall = (a * H) / W, near = W / a, far = W / (a * (W > H ? 4.2 : 3.5)), f = near * (far / near) ** e, turn = 0.1 * e * (t / total) + 0.05 * Math.max(0, t - 1.5), rise = 0.012 * e * t, air = 0.012;
  c.fillStyle = '#08090c'; c.fillRect(0, 0, W, H); const strips = Math.min(240, Math.round(W / 3)), sw = W / strips;
  // We stand in the middle of a round wall. Every upright strip of the frame looks at one place on it, and the sides are nearer.
  for (let i = 0; i < strips; i++) {
    const v = (i + 0.5) * sw - W / 2, th = Math.atan(v / f) + turn, z = f / Math.cos(th - turn), col = Math.round(th / a), at = th / a - col + 0.5, gap = (air / 2 / a) * e; if (at < gap || at > 1 - gap) continue; const u = (at - gap) / (1 - gap * 2), wide = Math.min(1, (sw / z / a) * 1.6), h = tall * z, first = Math.ceil((-H / 2 / h) - 0.5 + rise), last = Math.floor(H / 2 / h + 0.5 + rise);
    for (let row = first; row <= last; row++) {
      const pic = all[(((col + row * (n > 2 ? 2 : 1)) % n) + n) % n]!, k = Math.max(W / pic.w, H / pic.h), pw = W / k, ph = H / k, px = (pic.w - pw) / 2, py = Math.max(0, Math.min(pic.h - ph, (pic.face ?? 0.38) * pic.h - ph * 0.45)), g = h * (air / tall) * e;
      c.drawImage(pic.el, px + Math.min(1 - wide, Math.max(0, u - wide / 2)) * pw, py, pw * wide, ph, i * sw - 0.3, H / 2 + (row - rise - 0.5) * h + g / 2, sw + 0.6, h - g);
    }
  }
  const d = c.createLinearGradient(0, 0, 0, H); for (const [at, x] of [[0, 0.12], [0.3, 0.16], [0.5, 0.5], [0.7, 0.16], [1, 0.3]] as const) d.addColorStop(at, `rgba(5,6,10,${x * e})`); wash(c, W, H, 'source-over', d);
}
function app(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const wide = W > H, u = Math.min(W, H) / 1080, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1c2340'); g.addColorStop(1, '#0a0c14'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = shade(c, W * 0.3, H * 0.15, 0, Math.max(W, H) * 0.6, [0, 'rgba(110,135,255,.28)'], [1, 'rgba(110,135,255,0)']); c.fillRect(0, 0, W, H);
  const k = 1 - (1 - cl(t / 0.5)) ** 4, b: Box = { x: W * (wide ? 0.2 : 0.06), y: H * (wide ? 0.05 : 0.1), w: W * (wide ? 0.6 : 0.88), h: H * (wide ? 0.68 : 0.62), r: 30 * u }; c.translate(0, (1 - k) * 90 * u); c.globalAlpha = cl(k * 2);
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 70 * u; c.shadowOffsetY = 30 * u; fill(c, b, '#14161d'); c.restore(); round(c, b); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2 * u; c.stroke();
  const bar = 58 * u, line = (wide ? 0.36 : 0.31) * b.h, view: Box = { x: b.x + 18 * u, y: b.y + bar, w: b.w - 36 * u, h: b.h - bar - line, r: 14 * u }; ['#ff5f57', '#febc2e', '#28c840'].forEach((x, i) => { c.beginPath(); c.arc(b.x + (34 + i * 30) * u, b.y + bar / 2, 9 * u, 0, TAU); c.fillStyle = x; c.fill(); });
  inside(c, view, () => put(c, p, view, 1.02 + 0.05 * (t / total)));
  // The timeline fills from left to right: pictures, words, sound.
  const x0 = b.x + 18 * u, y0 = view.y + view.h + 40 * u, tw = view.w, th = (b.y + b.h - y0 - 22 * u) / 3, along = cl((t - 0.35) / Math.max(0.6, Math.min(2.4, total * 0.75) - 0.35)); c.save(); round(c, { x: x0, y: y0, w: tw, h: th * 3, r: 10 * u }); c.clip(); c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(x0, y0, tw, th * 3);
  const cuts = [[[0, 0.27], [0.28, 0.5], [0.51, 0.79], [0.8, 1]], [[0.05, 0.22], [0.31, 0.55], [0.6, 0.94]], [[0, 1]]] as const; c.beginPath(); c.rect(x0, y0, tw * along, th * 3); c.clip();
  cuts.forEach((row, r) => row.forEach(([a, z], i) => { const q: Box = { x: x0 + a * tw + 2 * u, y: y0 + r * th + 5 * u, w: (z - a) * tw - 4 * u, h: th - 10 * u, r: 8 * u }; if (r === 0) { inside(c, q, () => { const n = Math.max(1, Math.round(q.w / (q.h * 1.5))); for (let j = 0; j < n; j++) put(c, p, { x: q.x + (q.w / n) * j, y: q.y, w: q.w / n, h: q.h }, 1.1 + i * 0.25, 0.3 + i * 0.13); }); round(c, q); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2 * u; c.stroke(); } else { fill(c, q, r === 1 ? '#6d5efc' : '#12705a'); if (r === 2) { c.fillStyle = '#7ff0cb'; for (let j = 0; j < 90; j++) { const s = q.h * (0.15 + 0.6 * Math.abs(Math.sin(j * 1.7) * Math.cos(j * 0.43))); c.fillRect(q.x + (q.w * (j + 0.3)) / 90, q.y + (q.h - s) / 2, q.w / 200, s); } } else fill(c, { x: q.x + 16 * u, y: q.y + q.h * 0.42, w: q.w * 0.6, h: q.h * 0.16, r: 4 * u }, 'rgba(255,255,255,.75)'); } })); c.restore();
  const hx = x0 + tw * along; c.fillStyle = '#ff5136'; c.fillRect(hx - 2.5 * u, y0 - 14 * u, 5 * u, th * 3 + 14 * u); c.beginPath(); c.arc(hx, y0 - 16 * u, 10 * u, 0, TAU); c.fill(); c.globalAlpha = 1;
}
/** Another picture of the film, or this one from closer by when there are not enough. */
export const other = (p: Pic, i: number): { pic: Pic; near: number; fx: number } => { const all = [p, ...(p.before ?? [])], pic = all[i % all.length]!, round = Math.floor(i / all.length); return { pic, near: 1.04 + round * 0.35, fx: round ? [0.25, 0.75, 0.5][round % 3]! : 0.5 }; };
function nine(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const join = Math.min(1.7, total * 0.55), e = ease((t - join) / 0.55), line = Math.min(W, H) * 0.007 * (1 - e), beat = 0.3, now = Math.floor(t / beat); c.fillStyle = '#0b0c0f'; c.fillRect(0, 0, W, H); if (t > 0.45) { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H); }
  for (let i = 0; i < 9; i++) {
    const q = i % 3, r = Math.floor(i / 3), b: Box = { x: (q * W) / 3 + (q ? line / 2 : 0), y: (r * H) / 3 + (r ? line / 2 : 0), w: W / 3 - (q === 1 ? line : line / 2), h: H / 3 - (r === 1 ? line : line / 2) };
    // Three windows change on each beat, and never the same three twice.
    const turn = Math.floor((now + ((i * 2) % 3)) / 3), o = other(p, i + r + 1 + turn * 3), born = cl((t - ((i * 4) % 9) * 0.05) / 0.12); if (born <= 0) continue;
    c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); if (e < 1) { c.globalAlpha = born; put(c, o.pic, b, o.near + 0.06 * ((t % (beat * 3)) / (beat * 3)), o.fx); } if (e > 0) { c.globalAlpha = e; put(c, p, { x: 0, y: 0, w: W, h: H }, 1.06 - 0.04 * cl((t - join) / Math.max(0.1, total - join))); } c.restore();
  }
}
function strips(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const n = W > H ? 6 : 4, gap = Math.min(W, H) * 0.006, w = (W - gap * (n - 1)) / n, each = Math.min(0.26, (total * 0.5) / n); c.fillStyle = '#08090b'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < n; i++) { const e = 1 - (1 - cl((t - i * each) / 0.38)) ** 4; if (e <= 0) continue; const o = other(p, i), b: Box = { x: i * (w + gap), y: (i % 2 ? 1 : -1) * H * (1 - e), w, h: H }; c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); put(c, o.pic, b, o.near + 0.1 * (t / total), o.fx); c.restore(); }
  const g = c.createLinearGradient(0, 0, 0, H); for (const [at, a] of [[0, 0.1], [0.35, 0.12], [0.5, 0.42], [0.65, 0.12], [1, 0.25]] as const) g.addColorStop(at, `rgba(0,0,0,${a})`); wash(c, W, H, 'source-over', g);
}
function wedges(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const all: Box = { x: 0, y: 0, w: W, h: H }, open = Math.min(1.5, total * 0.6), lean = H * 0.16, n = 4, part = (H + lean * 2) / n, done = ease((t - open) / 0.4); put(c, p, all, 1.12 - 0.08 * (t / total)); if (done >= 1) return;
  for (let i = 0; i < n; i++) {
    const e = 1 - (1 - cl((t - i * 0.09) / 0.36)) ** 4, side = i % 2 ? 1 : -1, off = side * W * 1.1 * (1 - e + done), y0 = -lean + i * part, o = other(p, i + 1); if (Math.abs(off) >= W * 1.09) continue;
    // Each panel leans the same way, and its picture drifts against it.
    c.save(); c.beginPath(); c.moveTo(off, y0 + lean); c.lineTo(W + off, y0 - lean); c.lineTo(W + off, y0 + part - lean); c.lineTo(off, y0 + part + lean); c.closePath(); c.clip(); const b: Box = { x: off - W * 0.06, y: y0 - lean, w: W * 1.12, h: part + lean * 2 }; put(c, o.pic, b, o.near + 0.12 * (t / total), cl(o.fx + side * 0.12 * (t / total)));
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = Math.min(W, H) * 0.012; c.stroke(); c.restore();
  }
}
function washes(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  // Half a second for each color. That is slow enough for people who are sensitive to flashing.
  const colors = ['#ff4f9a', '#ff8a1f', '#a8743f'] as const, own = Math.min(1.8, total * 0.62), step = own / 3, i = Math.floor(t / step), all: Box = { x: 0, y: 0, w: W, h: H }; put(c, p, all, t < own ? [1.02, 1.22, 1.1][i % 3]! : 1.12 - 0.06 * ((t - own) / Math.max(0.1, total - own))); if (t >= own) return;
  wash(c, W, H, 'saturation', '#808080'); wash(c, W, H, 'multiply', colors[i % 3]!); wash(c, W, H, 'screen', '#2a0a24', 0.7); const y = H * (p.face ?? 0.38); wash(c, W, H, 'soft-light', shade(c, W / 2, y, 0, Math.max(W, H) * 0.5, [0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']));
}
function dive(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const n = p.n ?? 0, all = [p, ...(p.before ?? [])], moves = all.length > 1 && !p.still, move = Math.min(0.6, total * 0.5), e = moves ? cl((t - (total - move)) / move) ** 3 : 0, z0 = 1 / PRINT, near = z0 ** e, spot = spotAt(n), fx = (W / 2 - spot.x * W * z0) / (1 - z0), fy = (H / 2 - spot.y * H * z0) / (1 - z0);
  const page = (i: number) => { const pic = all[i]!; put(c, pic, { x: 0, y: 0, w: W, h: H }); const inner = all[i + 1]; if (!inner) return; const s = spotAt(n + i), w = W * PRINT, h = H * PRINT, edge = W * 0.012, k = i ? 1 : 1 - (1 - cl((t - 0.15) / 0.3)) ** 3; if (k <= 0) return;
    c.save(); c.translate(s.x * W, s.y * H); c.rotate(s.turn); c.scale(1.25 - 0.25 * k, 1.25 - 0.25 * k); c.globalAlpha *= k; c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = W * 0.03 * near; c.shadowOffsetY = W * 0.01 * near; c.fillStyle = '#fff'; c.fillRect(-w / 2 - edge, -h / 2 - edge, w + edge * 2, h + edge * 2); c.restore();
    c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip(); c.translate(-w / 2, -h / 2); c.scale(PRINT, PRINT); page(i + 1); c.restore(); };
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.translate(W / 2, H / 2); c.rotate(-spot.turn * e); c.translate(-W / 2, -H / 2); c.translate(fx, fy); c.scale(near, near); c.translate(-fx, -fy); page(0);
}
function year(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H; put(c, p, { x: 0, y: 0, w: W, h: H }, 1.02 + 0.06 * (t / total)); wash(c, W, H, 'source-over', 'rgba(6,7,10,.34)');
  const roll = Math.min(total * 0.62, 2.2), spots = flat ? [[0.14, 0.24], [0.86, 0.26], [0.14, 0.76], [0.86, 0.76], [0.36, 0.17], [0.64, 0.83]] : [[0.24, 0.2], [0.75, 0.25], [0.22, 0.75], [0.77, 0.72], [0.5, 0.13], [0.5, 0.84]], count = Math.min(6, Math.max(4, p.before?.length ?? 0)), step = (roll - 0.25) / count;
  for (let i = 0; i < count; i++) {
    const at = 0.15 + i * step, k = cl((t - at) / 0.2); if (k <= 0) continue; const pop = 1 + 0.16 * Math.sin(Math.PI * k) * (1 - k * 0.4), o = other(p, p.before?.length ? i + 1 : i), [sx, sy] = spots[i]!, w = 300 * u, h = 380 * u, b: Box = { x: -w / 2, y: -h / 2, w, h, r: 16 * u };
    c.save(); c.translate(sx! * W, sy! * H - (t - at) * 9 * u); c.rotate((i % 2 ? 1 : -1) * (0.03 + (i % 3) * 0.02)); c.scale(k * pop, k * pop); c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 16 * u; fill(c, b, '#fff'); c.restore(); inside(c, b, () => put(c, o.pic, b, o.near, o.fx)); round(c, b); c.strokeStyle = '#fff'; c.lineWidth = 9 * u; c.stroke(); c.restore();
  }
  const y = p.year; if (!y) return; const px = Math.min(400 * u, (W * 0.8) / (y.to.length * 0.52)), mid = H * 0.5; c.font = `400 ${px}px Anton,Impact,sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'center'; const each = Math.max(...[...'0123456789'].map((d) => c.measureText(d).width)) * 1.02, x0 = W / 2 - (each * (y.to.length - 1)) / 2, e = ease((t - roll) / 0.5);
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 50 * u; c.fillStyle = '#fff';
  // Only the digits that differ roll, as on an old counter.
  [...y.to].forEach((d, i) => { const was = y.from[i] ?? '', x = x0 + i * each; c.save(); c.beginPath(); c.rect(x - each, mid - px * 0.56, each * 2, px * 1.12); if (was !== d) c.clip(); if (was === d) c.fillText(d, x, mid); else { if (e < 1) c.fillText(was, x, mid - e * px * 1.15); if (e > 0) c.fillText(d, x, mid + (1 - e) * px * 1.15); } c.restore(); }); c.restore();
  if (y.under) { const a = cl((t - roll - 0.3) / 0.3); c.globalAlpha = a; c.fillStyle = '#fff'; let s = 46 * u; c.font = `600 ${s}px Inter,sans-serif`; const w = c.measureText(y.under.toUpperCase()).width * 1.02; if (w > W * 0.82) { s *= (W * 0.82) / w; c.font = `600 ${s}px Inter,sans-serif`; } c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 24 * u; c.fillText(y.under.toUpperCase(), W / 2, mid + px * 0.72); c.restore(); c.globalAlpha = 1; }
}
function signal(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, n = p.n || 1, of = Math.max(n, p.of ?? 1), left = (k: number) => (of === 1 ? 4 - Math.min(4, Math.floor((t / total) * 5)) : Math.round(4 * (1 - (k - 1) / (of - 1)))), was = n === 1 ? 4 : left(n - 1), now = left(n), bars = t < 0.45 && of > 1 ? was : now; put(c, p, { x: 0, y: 0, w: W, h: H }, 1.02 + 0.06 * (t / total));
  const g = c.createLinearGradient(0, 0, 0, H); for (const [at, a] of [[0, 0.35], [0.3, 0.15], [0.5, 0.35], [0.7, 0.3], [1, 0.45]] as const) g.addColorStop(at, `rgba(0,0,0,${a})`); wash(c, W, H, 'source-over', g);
  const bw = 34 * u, gap = 15 * u, x0 = W / 2 - (bw * 4 + gap * 3) / 2, base = H * 0.47; for (let i = 0; i < 4; i++) { const h = (44 + i * 34) * u, on = i < bars; fill(c, { x: x0 + i * (bw + gap), y: base - h, w: bw, h, r: 8 * u }, on ? '#fff' : 'rgba(255,255,255,.28)'); }
  if (!bars) { const k = ease((t - 0.45) / 0.25); c.strokeStyle = '#fff'; c.lineWidth = 12 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 - 14 * u, base - 156 * u); c.lineTo(x0 - 14 * u + (bw * 4 + gap * 3 + 28 * u) * k, base - 156 * u + 166 * u * k); c.stroke(); }
}
function cutout(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const all: Box = { x: 0, y: 0, w: W, h: H }, flat = Math.min(1.5, total * 0.55), e = ease((t - flat) / 0.55), near = 1.04 + 0.08 * (t / total); put(c, p, all, near); if (e >= 1) return;
  // Gray, then so much contrast that only two tones are left, then a color for each of them.
  c.save(); c.globalAlpha = 1; const paint = () => { put(c, p, all, near); wash(c, W, H, 'saturation', '#808080'); wash(c, W, H, 'color-burn', '#a4a4a4'); wash(c, W, H, 'color-dodge', '#c4c4c4'); wash(c, W, H, 'color-burn', '#8c8c8c'); wash(c, W, H, 'color-dodge', '#bcbcbc'); wash(c, W, H, 'multiply', '#f2e6cf'); wash(c, W, H, 'lighten', '#6d1016'); };
  // The paper opens from the middle, along two crossing lines.
  c.beginPath(); c.rect(0, 0, W, H); if (e > 0) { const r = Math.hypot(W, H) * 0.62 * e, x = W / 2, y = H * 0.42; c.moveTo(x, y - r); c.lineTo(x - r * 0.8, y); c.lineTo(x, y + r); c.lineTo(x + r * 0.8, y); c.closePath(); } c.clip('evenodd'); paint(); c.restore();
}
function trail(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  put(c, p, { x: 0, y: 0, w: W, h: H }, 1.03 + 0.05 * (t / total)); wash(c, W, H, 'source-over', 'rgba(4,6,16,.22)'); const u = Math.min(W, H) / 1080, head = ease(t / Math.min(1.7, total * 0.7)), tail = ease((t - Math.min(1.5, total * 0.55)) / Math.max(0.5, total * 0.4)), N = 90;
  const at = (k: number) => ({ x: W * (-0.1 + 1.2 * k) + W * 0.17 * Math.sin(k * TAU * 1.5), y: H * (0.62 - 0.34 * k) + H * 0.15 * Math.cos(k * TAU * 1.5 + 0.5) }); if (head <= 0 || tail >= 1) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round';
  const path = () => { c.beginPath(); for (let i = 0; i <= N; i++) { const q = at(tail + (head - tail) * (i / N)); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); } }; for (const [w, a] of [[64, 0.07], [38, 0.12], [20, 0.25]] as const) { path(); c.lineWidth = w * u; c.strokeStyle = `rgba(255,150,60,${a})`; c.stroke(); } path(); c.lineWidth = 8 * u; c.strokeStyle = '#fff3d6'; c.stroke();
  if (head < 1) { const q = at(head); c.fillStyle = shade(c, q.x, q.y, 0, 90 * u, [0, 'rgba(255,240,200,.95)'], [0.25, 'rgba(255,180,90,.5)'], [1, 'rgba(255,140,40,0)']); c.fillRect(q.x - 90 * u, q.y - 90 * u, 180 * u, 180 * u); } c.restore();
}
export const LOUD = (px: number) => `400 ${px}px Anton,Impact,sans-serif`;
/** The size at which a line is exactly this wide, up to a limit. */
export const wideAs = (c: C, text: string, w: number, most: number) => { c.font = LOUD(100); return Math.min(most, (100 * w) / Math.max(1, c.measureText(text).width)); };
function block(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const flat = W > H; put(c, p, { x: 0, y: 0, w: W, h: H }, 1.03 + 0.07 * (t / total)); wash(c, W, H, 'source-over', 'rgba(6,8,12,.3)'); const say = p.said; if (!say) return;
  const rows: { words: { text: string; i: number }[]; big: boolean }[] = []; say.words.forEach((x, i) => { const last = rows.at(-1), text = x.text.toUpperCase(); if (last && last.big === x.big && last.words.map((y) => y.text).join(' ').length + text.length < (x.big ? 7 : 13)) last.words.push({ text, i }); else rows.push({ words: [{ text, i }], big: x.big }); });
  const w = flat ? W * 0.44 : W * 0.8, gap = 0.1; let sizes = rows.map((r) => wideAs(c, r.words.map((x) => x.text).join(' '), w, Math.min(W, H) * (r.big ? 0.46 : 0.2))); const high = () => sizes.reduce((n, x) => n + x * (0.92 + gap), 0), room = H * (flat ? 0.84 : 0.58); if (high() > room) { const k = room / high(); sizes = sizes.map((x) => x * k); }
  let y = H * (flat ? 0.5 : 0.47) - high() / 2; const each = Math.min(0.17, (total * 0.5) / say.words.length); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = Math.min(W, H) * 0.02;
  rows.forEach((r, q) => { const px = sizes[q]!; c.font = LOUD(px); const line = r.words.map((x) => x.text).join(' '); let x = W / 2 - c.measureText(line).width / 2; y += px * 0.92; for (const one of r.words) { const k = cl((t - one.i * each) / 0.16), e = 1 - (1 - k) ** 3, wide = c.measureText(one.text).width; if (k > 0) { c.save(); c.translate(x + wide / 2, y - px * 0.4); c.scale(1.3 - 0.3 * e, 1.3 - 0.3 * e); c.globalAlpha = k; c.fillStyle = r.big ? say.accent : '#fff'; c.fillText(one.text, -wide / 2, px * 0.4); c.restore(); } x += wide + c.measureText(' ').width; } y += px * gap; });
}
function split(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H, half = total * 0.5, second = total >= 1.6 && t >= half, h = flat ? H * 0.74 : W * 0.68, b: Box = { x: 0, y: H * (flat ? 0.5 : 0.46) - h / 2, w: W, h }; c.fillStyle = '#060607'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); put(c, p, b, (second ? 1.28 : 1.04) + 0.05 * (t / total), second ? 0.42 : 0.5); c.restore();
  // One soft yellow breath on each cut.
  const since = second ? t - half : t, glow = 1 - cl(since / 0.32); if (glow > 0) { c.save(); c.globalAlpha = glow * 0.6; c.fillStyle = '#ffd23f'; c.fillRect(b.x, b.y, b.w, b.h); c.restore(); }
  const say = p.said; if (!say) return; const all = say.words, cut = Math.max(1, Math.ceil(all.length / 2)), sides = [all.slice(0, cut), all.slice(cut)], mid = b.y + b.h / 2; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 26 * u;
  const lines = sides.map((x) => x.map((y) => y.text.toUpperCase()).join(' ')), px = Math.min(...lines.filter(Boolean).map((x) => wideAs(c, x, W * (sides[1]!.length ? 0.42 : 0.8), 170 * u))); c.font = LOUD(px);
  lines.forEach((x, i) => { if (!x) return; const k = 1 - (1 - cl((t - 0.12 - i * 0.22) / 0.28)) ** 3; if (k <= 0) return; c.globalAlpha = k; c.fillStyle = sides[i]!.some((y) => y.big) ? say.accent : '#fff'; c.textAlign = i ? 'right' : 'left'; c.fillText(x, i ? W * 0.945 + (1 - k) * W * 0.06 : W * 0.055 - (1 - k) * W * 0.06, mid); });
  if (say.small) { c.globalAlpha = cl((t - 0.6) / 0.3); c.fillStyle = '#fff'; c.textAlign = 'center'; const q = 40 * u; c.font = `600 ${q}px Inter,sans-serif`; c.fillText(say.small, W / 2, b.y + b.h + 64 * u, W * 0.86); }
}
function news(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H, all: Box = { x: 0, y: 0, w: W, h: H }, pop = cl(t / 0.4); put(c, p, all, 1.04 + 0.05 * (t / total));
  // The picture jumps closer and leaves a trail of itself behind.
  if (pop < 1) for (let i = 3; i > 0; i--) { c.globalAlpha = 0.26 * (1 - pop); put(c, p, all, 1.04 + i * 0.16 * (1 - pop)); } c.globalAlpha = 1; const say = p.said; if (!say) return;
  const g = c.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); wash(c, W, H, 'source-over', g); const x = W * 0.06, w = W * (flat ? 0.7 : 0.82), pad = 26 * u, words = say.words.map((y) => y.text.toUpperCase()), most = (flat ? 108 : 118) * u;
  // Up to three lines, as large as they fit.
  let lines: string[] = [], px = most; for (const n of [1, 2, 3]) { const long = words.join(' ').length / n; lines = []; let line = ''; for (const y of words) { if (line && lines.length < n - 1 && (line + ' ' + y).length > long + 2) { lines.push(line); line = y; } else line = line ? `${line} ${y}` : y; } lines.push(line); px = Math.min(...lines.map((y) => wideAs(c, y, w - pad * 2, most))); if (px >= 84 * u) break; }
  const row = px * 1.24, foot = H * (flat ? 0.88 : 0.74), top = foot - row * lines.length; c.textBaseline = 'middle'; c.textAlign = 'left';
  lines.forEach((y, i) => { const k = 1 - (1 - cl((t - 0.3 - i * 0.1) / 0.32)) ** 4; if (k <= 0) return; c.font = LOUD(px); const wide = c.measureText(y).width + pad * 2; c.save(); c.beginPath(); c.rect(x, top + i * row, wide * k, row - 5 * u); c.clip(); c.fillStyle = '#c8102e'; c.fillRect(x, top + i * row, wide, row); c.fillStyle = '#fff'; c.fillText(y, x + pad, top + i * row + row * 0.5); c.restore(); });
  if (say.small) { const k = 1 - (1 - cl((t - 0.15) / 0.3)) ** 4, q = 50 * u; c.font = `800 ${q}px Inter,sans-serif`; const wide = c.measureText(say.small).width + pad * 2; c.save(); c.beginPath(); c.rect(x, top - q * 1.75, wide * k, q * 1.75); c.clip(); c.fillStyle = '#fff'; c.fillRect(x, top - q * 1.75, wide, q * 1.75); c.fillStyle = '#111'; c.fillText(say.small, x + pad, top - q * 0.86); c.restore(); }
}
function tunnel(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const land = Math.min(1.9, total * 0.58), n = 24, e = cl((t - land * 0.62) / (land * 0.38)) ** 2; c.fillStyle = '#07080b'; c.fillRect(0, 0, W, H); const side = Math.min(W, H) * 0.56;
  // The farthest is drawn first. Each one starts as a dot in the middle and leaves past the edge of the frame.
  const flying = Array.from({ length: n }, (_, i) => ({ i, z: (t - (i / n) * land * 0.86 + 0.45) / 0.85 })).filter((x) => x.z > 0 && x.z < 1).sort((a, b) => a.z - b.z);
  for (const { i, z } of flying) {
    const o = other(p, i + 1), near = 0.08 / (1.045 - z), turn = i * 2.399, far = near * 0.62, shape = o.pic.w > o.pic.h ? 0.72 : 1.3, w = side * near * (shape < 1 ? 1.25 : 0.86), h = w * shape, b: Box = { x: -w / 2, y: -h / 2, w, h };
    for (const back of [0.05, 0.025, 0]) { const m = 0.08 / (1.045 - Math.max(0, z - back)) / near; c.save(); c.globalAlpha = cl(z * 5) * (back ? 0.22 : 1) * (1 - e); c.translate(W / 2 + Math.cos(turn) * W * far * 0.62 * m, H / 2 + Math.sin(turn) * H * far * 0.62 * m); c.rotate(Math.cos(turn) * 0.09); c.transform(1, Math.sin(turn) * 0.05, Math.cos(turn) * 0.05, 1, 0, 0); c.scale(m, m); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); put(c, o.pic, b, o.near, o.fx); c.restore(); }
  }
  const k = cl((t - land * 0.55) / (land * 0.45)), size = k >= 1 ? 1 : 0.02 + 0.98 * k ** 3.2; if (k <= 0) return; const w = W * size, h = H * size, b: Box = { x: (W - w) / 2, y: (H - h) / 2, w, h }; c.save(); c.globalAlpha = cl(k * 6); c.beginPath(); c.rect(b.x, b.y, w, h); c.clip(); put(c, p, b, 1.02 + 0.05 * cl((t - land) / Math.max(0.1, total - land))); c.restore();
}
/** What fits on a line of the plain cards, in one or two lines. */
const twoLines = (text: string) => { const w = text.split(' '); if (text.length < 15 || w.length < 2) return [text]; let at = 1; for (let i = 1; i < w.length; i++) if (Math.abs(w.slice(0, i).join(' ').length - text.length / 2) < Math.abs(w.slice(0, at).join(' ').length - text.length / 2)) at = i; return [w.slice(0, at).join(' '), w.slice(at).join(' ')]; };
function plain(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const say = p.said, u = Math.min(W, H) / 1080, cards = say ? cardsOf(say.words) : [], long = total * 0.66, each = long / Math.max(1, cards.length), at = Math.floor(t / each); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (say && at < cards.length) {
    const [back, ink] = ([['#0b0b0c', '#f4f1ea'], ['#efeae0', '#17181d'], ['#8d8d8a', '#ffffff']] as const)[at % 3]!, px = 104 * u; c.fillStyle = back; c.fillRect(0, 0, W, H); c.fillStyle = ink; c.font = `400 ${px}px 'Instrument Serif',serif`;
    const rows = twoLines(cards[at]!), fit = Math.min(1, ...rows.map((x) => (W * 0.8) / Math.max(1, c.measureText(x).width))); c.font = `400 ${px * fit}px 'Instrument Serif',serif`; rows.forEach((x, i) => c.fillText(x, W / 2, H / 2 + (i - (rows.length - 1) / 2) * px * fit * 1.08)); return;
  }
  const since = t - long; put(c, p, { x: 0, y: 0, w: W, h: H }, 1.07 - 0.05 * (say ? cl(since / Math.max(0.1, total - long)) : t / total)); if (!say?.small) return;
  const px = 78 * u, y = H * 0.74, g = c.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); wash(c, W, H, 'source-over', g); c.globalAlpha = cl((since - 0.15) / 0.3); c.fillStyle = '#fff'; c.font = `400 ${px}px 'Instrument Serif',serif`; c.fillText(say.small, W / 2, y, W * 0.84);
}
const INK = (px: number, weight = 800) => `${weight} ${px}px Inter,sans-serif`, SERIF = (px: number) => `400 ${px}px 'Instrument Serif',serif`, out3 = (x: number) => 1 - (1 - cl(x)) ** 3;
/** Words in at most `most` rows, as large as fits. It leaves the font set. */
function rowed(c: C, words: string[], w: number, top: number, most: number, font: (px: number) => string): { rows: string[]; px: number } {
  let best = { rows: [words.join(' ')], px: 0 }; const long = words.join(' ').length;
  for (let n = 1; n <= Math.min(most, words.length); n++) { const rows: string[] = []; let row = ''; for (const x of words) { if (row && rows.length < n - 1 && `${row} ${x}`.length > long / n + 2) { rows.push(row); row = x; } else row = row ? `${row} ${x}` : x; } rows.push(row); c.font = font(100); const px = Math.min(top / (1 + (n - 1) * 0.16), ...rows.map((x) => (100 * w) / Math.max(1, c.measureText(x).width))); if (px > best.px * 1.02) best = { rows, px }; }
  c.font = font(best.px); return best;
}
const tag = (c: C, text: string, x: number, y: number, px: number, back: string, ink: string, at: 'left' | 'center' = 'left') => { c.save(); c.font = INK(px); const w = c.measureText(text).width + px * 1.1, h = px * 1.8, left = at === 'center' ? x - w / 2 : x; c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = px * 0.5; fill(c, { x: left, y, w, h, r: px * 0.42 }, back); c.shadowColor = 'transparent'; c.fillStyle = ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, left + px * 0.55, y + h * 0.53); c.restore(); return h; };
const paper = (c: C, W: number, H: number, color: string) => { c.fillStyle = color; c.fillRect(0, 0, W, H); const u = Math.min(W, H) / 1080; c.fillStyle = 'rgba(60,45,25,.05)'; for (let i = 0; i < 260; i++) c.fillRect((i * 397.7) % W, (i * 811.3) % H, (2 + (i % 3)) * u, (2 + (i % 2)) * u); };
/** Every picture fills the frame for a moment and then takes its place on one page. */
function album(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const land = total * 0.74, most = Math.max(2, Math.floor(land / 0.36)), pics = [...(p.before ?? []).slice(0, Math.min(8, most - 1)).reverse(), p], n = pics.length, flat = W > H, cols = flat ? Math.min(n, n > 5 ? Math.ceil(n / 2) : n) : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), u = Math.min(W, H) / 1080, each = land / n, say = p.said; paper(c, W, H, '#f6f2ea');
  const x0 = W * 0.075, w = W - x0 * 2, gap = 22 * u, top = H * (flat ? 0.24 : 0.25), cw = (w - gap * (cols - 1)) / cols, foot = 44 * u, ch = Math.min(cw * (flat ? 0.75 : 1.5), (H * (flat ? 0.7 : 0.54)) / rows - gap - foot);
  if (say) { const { rows: r, px } = rowed(c, say.words.map((x) => x.text), w, 150 * u, 2, SERIF); c.fillStyle = '#17181d'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; r.forEach((x, i) => c.fillText(x, W / 2, top - 48 * u - (r.length - 1 - i) * px)); }
  const slot = (i: number): Box => { const r = Math.floor(i / cols), short = r === rows - 1 ? n - r * cols : cols; return { x: x0 + (w - short * cw - (short - 1) * gap) / 2 + (i % cols) * (cw + gap), y: top + r * (ch + gap + foot), w: cw, h: ch, r: 12 * u }; };
  c.textAlign = 'left'; c.textBaseline = 'middle'; for (let i = 0; i < n; i++) { const b = slot(i); round(c, b); c.strokeStyle = 'rgba(23,24,29,.2)'; c.lineWidth = 2 * u; c.setLineDash([9 * u, 9 * u]); c.stroke(); c.setLineDash([]); c.fillStyle = '#6a655c'; c.font = INK(24 * u, 600); c.fillText(String(i + 1).padStart(2, '0'), b.x + 2 * u, b.y + b.h + 24 * u); }
  pics.forEach((pic, i) => { const since = t - i * each; if (since < 0) return; const e = ease((since - each * 0.3) / (each * 0.68)), b = slot(i), q: Box = { x: b.x * e, y: b.y * e, w: W + (b.w - W) * e, h: H + (b.h - H) * e, r: 12 * u * e }; inside(c, q, () => put(c, pic, q, 1.02)); });
  if (say?.small) { c.globalAlpha = cl((t - land - 0.05) / 0.3); c.font = SERIF(62 * u); c.fillStyle = '#17181d'; c.textAlign = 'center'; c.fillText(say.small, W / 2, Math.min(H * 0.9, slot(n - 1).y + ch + foot + 74 * u), w); }
}
/** A line in marker pen goes through the words. The ones between stars stay. */
function crossed(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, say = p.said, stays = !!say?.words.some((x) => x.big), cut = Math.min(0.75, total * 0.38), gone = stays ? 0 : out3((t - cut) / 0.3); put(c, p, { x: 0, y: 0, w: W, h: H }, 1.02 + 0.06 * (t / total)); if (gone) wash(c, W, H, 'saturation', '#808080', gone); wash(c, W, H, 'source-over', 'rgba(8,9,12,.36)'); if (!say) return;
  const w = W * (W > H ? 0.6 : 0.8), { rows, px } = rowed(c, say.words.map((x) => x.text), w, 168 * u, 3, INK), mid = H * 0.5, y0 = mid - ((rows.length - 1) * px * 1.12) / 2, k = out3(t / 0.2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(W / 2, mid); c.scale(1.14 - 0.14 * k, 1.14 - 0.14 * k); c.translate(-W / 2, -mid); c.globalAlpha = k; c.fillStyle = stays ? say.accent : '#fff'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 30 * u; const wide = rows.map((x) => c.measureText(x).width); rows.forEach((x, i) => c.fillText(x, W / 2, y0 + i * px * 1.12)); c.restore();
  // One stroke for each row, a little uneven, as a hand would draw it.
  rows.forEach((_, i) => { const e = out3((t - cut - i * 0.12) / 0.24); if (stays || e <= 0) return; const half = wide[i]! / 2 + 34 * u, y = y0 + i * px * 1.12; c.save(); c.strokeStyle = '#ff3b2f'; c.lineCap = 'round'; c.lineWidth = Math.max(12 * u, px * 0.13); c.beginPath(); for (let q = 0; q <= 30; q++) { const f = q / 30; if (f > e) break; const x = W / 2 - half + half * 2 * f, yy = y + px * 0.07 + px * 0.05 * Math.sin(f * 5 + i) - px * 0.07 * (f - 0.5); q ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke(); c.restore(); });
  if (say.small) tag(c, say.small, W / 2, H * (W > H ? 0.1 : 0.17), 44 * u, '#fff', '#111', 'center');
}
/** The picture before this one is the plan. This one is what happened. */
function versus(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H, o = other(p, 1), names = p.said ? turnsOf(p.said.words) : [], come = Math.min(0.9, total * 0.32), e = out3((t - come) / 0.26), hit = Math.max(0, 1 - Math.abs(t - come - 0.2) / 0.16) * 9 * u, gap = 10 * u; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  const a: Box = flat ? { x: 0, y: 0, w: W - (W / 2 + gap / 2) * e, h: H } : { x: 0, y: 0, w: W, h: H - (H / 2 + gap / 2) * e }, b: Box = flat ? { x: W - (W / 2 - gap / 2) * e, y: 0, w: W / 2 - gap / 2, h: H } : { x: 0, y: H - (H / 2 - gap / 2) * e, w: W, h: H / 2 - gap / 2 }; c.translate(flat ? -hit : 0, flat ? 0 : -hit);
  inside(c, a, () => put(c, o.pic, a, o.near + 0.05 * (t / total), o.fx)); if (e > 0) inside(c, b, () => put(c, p, b, 1.04 + 0.05 * (t / total)));
  const px = 54 * u, x = W * 0.07; if (names[0] && t > 0.1) tag(c, names[0], x, H * (flat ? 0.1 : 0.14), px, '#fff', '#111'); if (names[1] && e > 0.6) tag(c, names[1], flat ? W / 2 + x * 0.6 : x, flat ? H * 0.1 : H * 0.55, px, p.said!.accent, '#111');
  if (p.said?.small && t > come + 0.5) { c.globalAlpha = cl((t - come - 0.5) / 0.25); tag(c, p.said.small, W / 2, H * (flat ? 0.8 : 0.71), 46 * u, '#111', '#fff', 'center'); }
}
/** A chat over the picture. Each sentence is one message, and the two people take turns. */
function texts(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H, say = p.said; put(c, p, { x: 0, y: 0, w: W, h: H }, 1.04 + 0.05 * (t / total)); wash(c, W, H, 'source-over', 'rgba(8,10,16,.4)'); if (!say) return;
  const all = turnsOf(say.words), px = 58 * u, line = px * 1.24, pad = 36 * u, x = W * (flat ? 0.24 : 0.07), w = W - x * 2, most = w * 0.76, each = Math.min(1.1, (total * 0.72) / all.length); c.font = INK(px, 600); c.textBaseline = 'middle'; c.textAlign = 'left';
  const boxes = all.map((m) => { const rows: string[] = []; let row = ''; for (const q of m.split(' ')) { if (row && c.measureText(`${row} ${q}`).width > most - pad * 2) { rows.push(row); row = q; } else row = row ? `${row} ${q}` : q; } rows.push(row); return { rows, w: Math.max(...rows.map((r) => c.measureText(r).width)) + pad * 2, h: rows.length * line + pad * 1.3 }; }), high = boxes.reduce((n, b) => n + b.h + 24 * u, 0); let y = H * (flat ? 0.5 : 0.5) - high / 2;
  if (say.small) { c.save(); c.fillStyle = 'rgba(255,255,255,.8)'; c.textAlign = 'center'; c.font = INK(36 * u, 600); c.fillText(say.small, W / 2, y - 46 * u); c.restore(); }
  boxes.forEach((b, i) => { const mine = i % 2 === 1, at = 0.1 + i * each, wait = i ? Math.min(0.45, each * 0.5) : 0, since = t - at; if (since >= 0) { const typing = since < wait, k = out3((since - (typing ? 0 : wait)) / 0.2), bw = typing ? 150 * u : b.w, bh = typing ? 84 * u : b.h, bx = mine ? x + w - bw : x; c.save(); c.globalAlpha = cl(k * 2); c.translate(mine ? bx + bw : bx, y + bh); c.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); c.translate(mine ? -bw : 0, -bh); fill(c, { x: 0, y: 0, w: bw, h: bh, r: 42 * u }, mine ? say.accent : '#f2f2f4'); c.beginPath(); const tx = mine ? bw - 20 * u : 20 * u; c.moveTo(tx, bh - 40 * u); c.lineTo(mine ? bw + 14 * u : -14 * u, bh); c.lineTo(mine ? bw - 60 * u : 60 * u, bh - 2 * u); c.fill(); c.fillStyle = '#101114'; if (typing) for (let d = 0; d < 3; d++) { c.globalAlpha = 0.35 + 0.4 * Math.max(0, Math.sin(t * 9 - d)); c.beginPath(); c.arc((45 + d * 30) * u, bh / 2, 10 * u, 0, TAU); c.fill(); } else b.rows.forEach((r, q) => c.fillText(r, pad, pad * 0.65 + (q + 0.52) * line)); c.restore(); } y += b.h + 24 * u; });
}
/** Much too close, then the whole picture at once. */
function reveal(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, open = total * 0.46, e = ease((t - open) / 0.34), all: Box = { x: 0, y: 0, w: W, h: H }, near = 2.9 + 0.25 * cl(t / open), names = p.said ? turnsOf(p.said.words) : []; put(c, p, all, near + (1.02 - near) * e + 0.05 * cl((t - open) / total));
  const one = names[0], two = names.slice(1).join(' '); if (one && e < 0.4) { c.globalAlpha = cl(t / 0.15) * (1 - e / 0.4); const { rows, px } = rowed(c, one.split(' '), W * 0.78, 82 * u, 2, INK); rows.forEach((x, i) => tag(c, x, W / 2, H * (W > H ? 0.68 : 0.64) + i * px * 1.86, px, '#fff', '#111', 'center')); }
  if (two && e > 0.7) { const k = out3((t - open - 0.28) / 0.25), g = c.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); wash(c, W, H, 'source-over', g); c.globalAlpha = k; const { rows, px } = rowed(c, two.split(' '), W * 0.82, 150 * u, 2, INK); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; rows.forEach((x, i) => c.fillText(x, W / 2, H * (W > H ? 0.8 : 0.7) + (i - (rows.length - 1) / 2) * px * 1.08 + (1 - k) * 40 * u)); }
}
/** Pages of a scrapbook that turn over the top, one for each picture, and stop at this one. */
function scrap(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const land = total * 0.66, most = Math.max(2, Math.floor(land / 0.42)), pics = [...(p.before ?? []).slice(0, Math.min(6, most - 1)).reverse(), p], n = pics.length, each = land / Math.max(1, n - 1), u = Math.min(W, H) / 1080, flat = W > H, low = !flat && H < W * 1.2, colors = ['#efe3cf', '#dfe6da', '#f0d9d2', '#d9e2ec', '#f3e6b8'];
  const page = (i: number) => {
    const pic = pics[i]!, lean = (i % 2 ? 1 : -1) * (0.02 + (i % 3) * 0.012), pw = flat ? W * 0.5 : W * 0.78, ph = H * (flat ? 0.56 : low ? 0.44 : 0.5), cy = H * (flat ? 0.4 : low ? 0.36 : 0.395), m = 24 * u; paper(c, W, H, i === n - 1 ? '#f6f2ea' : colors[i % 5]!);
    c.strokeStyle = 'rgba(40,50,80,.09)'; c.lineWidth = 2 * u; c.beginPath(); for (let y = 60 * u; y < H; y += 60 * u) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); for (let q = 0; q < (flat ? 20 : 12); q++) { c.fillStyle = 'rgba(20,20,25,.75)'; c.beginPath(); c.arc((q + 0.5) * (W / (flat ? 20 : 12)), 34 * u, 13 * u, 0, TAU); c.fill(); }
    c.save(); c.translate(W / 2, cy); c.rotate(lean); c.save(); c.shadowColor = 'rgba(40,30,15,.35)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 16 * u; c.fillStyle = '#fff'; c.fillRect(-pw / 2 - m, -ph / 2 - m, pw + m * 2, ph + m * 4.4); c.restore(); const b: Box = { x: -pw / 2, y: -ph / 2, w: pw, h: ph }; inside(c, b, () => put(c, pic, b, 1.03)); c.fillStyle = 'rgba(255,224,130,.78)'; for (const side of [-1, 1]) { c.save(); c.translate((side * pw) / 2, -ph / 2 - m * 0.4); c.rotate(side * 0.7); c.fillRect(-88 * u, -26 * u, 176 * u, 52 * u); c.restore(); } c.restore();
  };
  const now = Math.min(n - 1, Math.floor(t / each)), turn = now < n - 1 ? cl((t - now * each - each * 0.45) / (each * 0.55)) : 0; page(Math.min(n - 1, now + (turn > 0 ? 1 : 0)));
  if (turn > 0) { const k = Math.cos((turn ** 1.6 * Math.PI) / 2); c.save(); c.beginPath(); c.rect(0, 0, W, H * k); c.clip(); c.save(); c.scale(1, Math.max(0.001, k)); page(now); c.restore(); c.fillStyle = `rgba(20,16,10,${0.4 * turn})`; c.fillRect(0, 0, W, H * k); c.restore(); }
  const say = p.said; if (say && t > land) { const k = cl((t - land) / 0.3), { rows, px } = rowed(c, say.words.map((x) => x.text), W * 0.8, (flat ? 104 : low ? 120 : 132) * u, 2, SERIF); c.globalAlpha = k; c.fillStyle = '#17181d'; c.textAlign = 'center'; c.textBaseline = 'middle'; rows.forEach((x, i) => c.fillText(x, W / 2, H * (flat ? 0.87 : low ? 0.81 : 0.775) + (i - (rows.length - 1) / 2) * px)); }
}
/** A talk show clip: the title on top, the picture in a frame, moving sound bars and the words a few at a time. */
function mic(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H, say = p.said, accent = say?.accent ?? '#ff7a4d'; put(c, p, { x: 0, y: 0, w: W, h: H }, 2.4); wash(c, W, H, 'source-over', 'rgba(12,11,14,.84)');
  const b: Box = flat ? { x: W * 0.05, y: H * 0.1, w: W * 0.42, h: H * 0.8, r: 40 * u } : { x: W * 0.07, y: H * (H < W * 1.2 ? 0.17 : 0.21), w: W * 0.86, h: H * (H < W * 1.2 ? 0.31 : 0.36), r: 44 * u }; inside(c, b, () => put(c, p, b, 1.04 + 0.05 * (t / total))); round(c, b); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3 * u; c.stroke();
  const x = flat ? W * 0.52 : W * 0.07, w = flat ? W * 0.42 : W * 0.86; if (say?.small) { const { rows, px } = rowed(c, say.small.split(' '), w, 70 * u, 2, INK); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; const y = flat ? H * 0.2 : b.y - 58 * u - (rows.length - 1) * px * 1.1; rows.forEach((r, i) => c.fillText(r, x, y + i * px * 1.1)); }
  const n = flat ? 40 : 46, step = w / n, y = flat ? H * 0.42 : b.y + b.h + 92 * u, along = t / total; for (let i = 0; i < n; i++) { const tall = (18 + 96 * Math.abs(Math.sin(i * 1.9) * Math.sin(i * 0.37 + 1)) * (0.62 + 0.38 * Math.sin(t * 7 + i * 1.3))) * u; fill(c, { x: x + i * step, y: y - tall / 2, w: step * 0.56, h: tall, r: step }, i / n <= along ? accent : 'rgba(255,255,255,.26)'); }
  if (!say) return; const size = Math.max(2, Math.min(4, Math.ceil(say.words.length / Math.max(1, Math.round(total / 1.1))))), parts = Array.from({ length: Math.ceil(say.words.length / size) }, (_, i) => say.words.slice(i * size, (i + 1) * size)), long = (total * 0.92) / parts.length, at = Math.min(parts.length - 1, Math.floor(t / long)), part = parts[at]!, k = out3((t - at * long) / 0.16), { rows, px } = rowed(c, part.map((q) => q.text), w, 150 * u, 2, INK); let q = 0;
  c.globalAlpha = k; c.textAlign = 'left'; c.textBaseline = 'middle'; rows.forEach((r, i) => { let xx = x + (w - c.measureText(r).width) / 2; const yy = (flat ? H * 0.68 : y + 225 * u) + (i - (rows.length - 1) / 2) * px * 1.1 + (1 - k) * 24 * u; for (const one of r.split(' ')) { c.fillStyle = part[q++]?.big ? accent : '#fff'; c.fillText(one, xx, yy); xx += c.measureText(`${one} `).width; } });
}
/** The picture before this one melts into it, and so does its year. */
function then(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H, all: Box = { x: 0, y: 0, w: W, h: H }, o = other(p, 1), e = ease((t - total * 0.34) / (total * 0.24)), near = 1.03 + 0.06 * (t / total); put(c, o.pic, all, o.near + near - 1.03, o.fx); wash(c, W, H, 'saturation', '#808080', 0.75); wash(c, W, H, 'soft-light', '#c79a5b', 0.6); if (e > 0) { c.globalAlpha = e; put(c, p, all, near); c.globalAlpha = 1; }
  const g = c.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); wash(c, W, H, 'source-over', g); const say = p.said; if (!say) return; const names = turnsOf(say.words), x = W * 0.07, y = H * (flat ? 0.74 : 0.7), px = Math.min(...names.slice(0, 2).map((q) => { c.font = SERIF(100); return Math.min(230 * u, (100 * W * 0.84) / c.measureText(q).width); })); c.textAlign = 'left'; c.textBaseline = 'middle';
  c.save(); c.beginPath(); c.rect(0, y - px * 0.62, W, px * 1.24); c.clip(); c.font = SERIF(px); c.fillStyle = '#fff'; if (names[0]) c.fillText(names[0], x, y - (names[1] ? e * px * 1.25 : 0)); if (names[1]) { c.fillStyle = say.accent; c.fillText(names[1], x, y + (1 - e) * px * 1.25); } c.restore();
  if (say.small) { c.font = INK(46 * u, 600); c.fillStyle = '#fff'; c.globalAlpha = cl((e - 0.6) / 0.4); c.fillText(say.small, x, y + px * 0.62 + 42 * u, W * 0.86); }
}
const DRAW: Partial<Record<TrickId, (c: C, p: Pic, W: number, H: number, t: number, total: number) => void>> = { fisheye, mirror, swing, flash, glitch, echo, pull, screens, posts, sketch, grow, count, wall, app, nine, strips, wedges, washes, dive, year, signal, cutout, trail, block, split, news, tunnel, plain, album, crossed, versus, texts, reveal, scrap, mic, then, calendar, finger, cube, floating, burst, letters, typed, kaleido };
/** Draws one moment of a trick over the whole canvas. */
export function drawTrick(c: C, id: TrickId, p: Pic, W: number, H: number, t: number, total: number) { if (p.w && p.h) { c.save(); c.imageSmoothingQuality = 'high'; DRAW[id]?.(c, p, W, H, Math.min(t, total), total); c.restore(); } }

/** Lettering that is drawn on the canvas. A page only loads a font once something asks for it. */
export const TYPE = ['400 40px Anton', '800 40px Inter', '600 40px Inter', "400 40px 'Instrument Serif'", "700 40px 'JetBrains Mono'"];
/** Tricks inside a page. They read the clip or photo that lies under their canvas. `data-full` on the page asks for every pixel. */
export function poseTricks(root: ParentNode, t: number, total: number) {
  root.querySelectorAll<HTMLCanvasElement>('canvas.trick').forEach((k) => {
    const prints = [...k.parentElement!.querySelectorAll<Media>('.print')], seen = (m?: Media | null, face = 0.38): Pic | null => { const w = m?.videoWidth || m?.naturalWidth || 0, h = m?.videoHeight || m?.naturalHeight || 0; return !m || !w || !h || ('readyState' in m && m.readyState < 2) ? null : { el: m, w, h, face }; };
    const faces = (k.dataset.face ?? '').split(',').map(Number), id = k.dataset.trick as TrickId, pic = prints.length && !crowd(id) ? seen(prints[0], faces[0]) : seen(k.parentElement!.querySelector<Media>('img:not([data-soft],.print),video:not([data-soft])'), faces[0]); if (!pic) return; if (k.dataset.year) pic.year = JSON.parse(k.dataset.year) as Pic['year']; if (k.dataset.said) pic.said = JSON.parse(k.dataset.said) as Said; if (crowd(id)) pic.before = prints.map((m, i) => seen(m, faces[i + 1])).filter((x): x is Pic => !!x); else if (k.dataset.of) { pic.n = Number(k.dataset.n); pic.of = Number(k.dataset.of); } else if (prints.length) Object.assign(pic, { n: Number(k.dataset.n), still: k.dataset.still === 'true', before: prints.slice(1).map((m, i) => seen(m, faces[i + 1])).filter(Boolean) });
    const big = document.documentElement.dataset.full ? devicePixelRatio : 0.5, W = Math.round(k.offsetWidth * big), H = Math.round(k.offsetHeight * big); if (!W || !H) return; if (k.width !== W || k.height !== H) { k.width = W; k.height = H; }
    if ((id === 'count' || k.dataset.year || k.dataset.said) && !k.dataset.type && !TYPE.every((x) => document.fonts.check(x, '0'))) { k.dataset.type = 'asked'; void Promise.all(TYPE.map((x) => document.fonts.load(x, '0'))).then(() => { if (k.isConnected) poseTricks(root, t, total); }).catch(() => {}); }
    drawTrick(k.getContext('2d')!, k.dataset.trick as TrickId, pic, W, H, t, total);
  });
}

type Shape = Pick<Format, 'w' | 'h' | 'safe'>;
/** Where the smaller picture sits in the tricks that leave room around it. */
export function roomOf(id: 'circle' | 'wide' | 'list', f: Shape): Box {
  const { w, h } = f, flat = w > h * 1.2;
  if (id === 'circle') { const d = Math.min(w * 0.8, h * (flat ? 0.62 : 0.5)); return { x: (w - d) / 2, y: h * (flat ? 0.07 : 0.33) - (flat ? 0 : d / 2) + (flat ? 0 : h * 0.03), w: d, h: d, r: d / 2 }; }
  if (id === 'wide') { const pw = flat ? w * 0.6 : w * 0.92, ph = (pw * 9) / 16; return { x: (w - pw) / 2, y: flat ? h * 0.08 : h * 0.5 - ph * 0.95, w: pw, h: ph, r: Math.min(w, h) * 0.03 }; }
  const ch = Math.min(h * (flat ? 0.8 : 0.4), (w * 0.39 * 16) / 9), cw = (ch * 9) / 16; return { x: w * (1 - Math.max(0.05, f.safe.right * 0.5)) - cw, y: h * (flat ? 0.1 : 0.31), w: cw, h: ch, r: Math.min(w, h) * 0.03 };
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** What lies around that smaller picture. `hole` cuts the picture out of it. */
export function roomHtml(id: 'circle' | 'wide' | 'list', scene: Scene, f: Shape, b: Box, hole: string, accent: string): string {
  const u = Math.min(f.w, f.h) / 1080, rim = (css: string) => `<div style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;border-radius:${b.r}px;${css}"></div>`;
  if (id === 'circle') return `<div style="position:absolute;inset:0;background:radial-gradient(circle at ${b.x + b.w / 2}px ${b.y + b.h / 2}px,${accent}66 ${b.w * 0.45}px,${accent}22 ${b.w * 0.68}px,transparent ${b.w * 0.95}px),#060505;${hole}"></div>${rim(`box-shadow:0 0 ${70 * u}px ${accent}aa,inset 0 0 ${90 * u}px ${accent}66,inset 0 0 0 ${3 * u}px ${accent}cc`)}`;
  if (id === 'wide') return `<div style="position:absolute;inset:0;background:radial-gradient(90% 40% at 50% 34%,#1b1c22,#060607);${hole}"></div>${rim(`box-shadow:0 0 0 ${3 * u}px rgba(255,255,255,.55),0 ${30 * u}px ${90 * u}px rgba(0,0,0,.6)`)}`;
  const { title, total, names } = rowsOf(scene), flat = f.w > f.h * 1.2, x = f.w * Math.max(0.06, f.safe.left), top = f.h * (flat ? 0.1 : Math.max(0.11, f.safe.top)), grid = `linear-gradient(rgba(255,255,255,.07) 2px,transparent 2px) 0 0/${72 * u}px ${72 * u}px,linear-gradient(90deg,rgba(255,255,255,.07) 2px,transparent 2px) 0 0/${72 * u}px ${72 * u}px`;
  const wide = b.x - x - 40 * u, tw = flat ? wide : f.w - x * 2, words = title.split(/\s+/).filter(Boolean), tp = Math.min(92 * u, tw / Math.max(6, Math.max(title.length / 2 + 2, ...words.map((w) => w.length)) * 0.56)), from = flat ? top + (title ? tp * 2.5 : 0) : b.y, room = (flat ? f.h * 0.9 : f.h * (1 - Math.max(0.14, f.safe.bottom))) - from, row = Math.min(118 * u, room / total), num = Math.min(48 * u, row * 0.56), left = num * 1.75;
  const list = Array.from({ length: total }, (_, i) => { const name = names[i], now = i === names.length - 1, px = Math.min(num, (wide - left) / Math.max(3, Math.min(name?.length ?? 1, 26)) / 0.54); return `<div style="position:absolute;left:0;top:${i * row}px;width:${wide}px;height:${row}px;display:flex;align-items:center;font:700 ${num}px/1 Inter,sans-serif;letter-spacing:-.03em"><span style="width:${left}px;flex:none;color:${now ? accent : '#fff'}">${i + 1}</span>${name ? `<span ${now ? 'data-in="0.02" data-how="left"' : ''} style="font-size:${px}px;line-height:1.05;max-height:${row}px;color:${now ? '#fff' : 'rgba(255,255,255,.72)'}">${esc(name)}</span>` : ''}</div>`; }).join('');
  return `<div style="position:absolute;inset:0;background:#0b0c0e;${hole}"></div><div style="position:absolute;inset:0;background:${grid};-webkit-mask-image:radial-gradient(75% 55% at 50% 45%,#000 20%,transparent);mask-image:radial-gradient(75% 55% at 50% 45%,#000 20%,transparent);${hole}"></div>${rim(`box-shadow:0 0 0 ${3 * u}px rgba(255,255,255,.4),0 ${24 * u}px ${70 * u}px rgba(0,0,0,.6)`)}
${title ? `<p style="position:absolute;left:${x}px;top:${top}px;width:${tw}px;margin:0;color:#fff;font:800 ${tp}px/1.08 Outfit,sans-serif;letter-spacing:-.03em;text-align:${flat ? 'left' : 'center'};text-wrap:balance">${esc(title.replaceAll('*', ''))}</p>` : ''}<div style="position:absolute;left:${x}px;top:${from}px">${list}</div>`;
}
