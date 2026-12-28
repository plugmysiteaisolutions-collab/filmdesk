import { cardsOf } from '../core/tricks.ts';
import { type Box, type C, cl, ease, LOUD, other, type Pic, put, wash, wideAs } from './tricks.ts';

/** More tricks, drawn like those in `tricks.ts`. Nothing changes more than three times a second, so none of them flashes. */
const TAU = Math.PI * 2, out = (x: number) => 1 - (1 - cl(x)) ** 3, whole = (W: number, H: number): Box => ({ x: 0, y: 0, w: W, h: H });
const clip = (c: C, b: Box, draw: () => void) => { c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); draw(); c.restore(); };
const low = (c: C, W: number, H: number, much = 0.7) => { const g = c.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, `rgba(0,0,0,${much})`); g.addColorStop(1, `rgba(0,0,0,${much})`); wash(c, W, H, 'source-over', g); };
const SERIF = (px: number) => `400 ${px}px 'Instrument Serif',serif`, PLAIN = (px: number, weight = 700) => `${weight} ${px}px Inter,sans-serif`;
/** A short line in the middle, as large as it fits. */
const line = (c: C, text: string, x: number, y: number, w: number, px: number, font: (px: number) => string) => { c.font = font(px); const k = Math.min(1, w / Math.max(1, c.measureText(text).width)); c.font = font(px * k); c.fillText(text, x, y); };
/** Breaks words over lines of about the same length. */
const broken = (c: C, words: string[], w: number) => { const rows: string[] = []; for (const x of words) { const last = rows.at(-1); if (last !== undefined && c.measureText(`${last} ${x}`).width <= w) rows[rows.length - 1] = `${last} ${x}`; else rows.push(x); } return rows; };

/** A wall calendar whose old page falls off. The first word is what the page says. */
export function calendar(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, flat = W > H; put(c, p, whole(W, H), 1.02 + 0.07 * (t / total)); low(c, W, H, 0.62); const say = p.said; if (!say) return;
  const size = (flat ? 330 : 400) * u, x = W * 0.075, y = H * (flat ? 0.4 : 0.475), bar = size * 0.24, name = say.words[0]!.text.toUpperCase(), rest = say.words.slice(1);
  const page = (text: string) => {
    c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 14 * u; c.fillStyle = '#fbf8f1'; c.fillRect(0, 0, size, size); c.restore(); c.fillStyle = say.accent; c.fillRect(0, 0, size, bar);
    c.fillStyle = '#17181d'; for (const q of [0.27, 0.73]) { c.beginPath(); c.arc(size * q, bar * 0.5, 13 * u, 0, TAU); c.fill(); } c.textAlign = 'center'; c.textBaseline = 'middle'; if (text) { const px = wideAs(c, text, size * 0.82, size * 0.62); c.font = LOUD(px); c.fillText(text, size / 2, bar + (size - bar) * 0.53); }
  };
  c.save(); c.translate(x, y); c.rotate(-0.035); page(name);
  // The page before it lets go at one corner, swings and drops.
  const fall = cl((t - 0.04) / 0.5); if (fall < 1) { c.save(); c.globalAlpha = 1 - fall ** 3; c.translate(size * 0.9 * fall ** 2 * 0.35, H * 0.5 * fall ** 2.4); c.translate(size * 0.1, 0); c.rotate(0.75 * fall ** 1.3); c.translate(-size * 0.1, 0); page(''); c.restore(); } c.restore();
  if (!rest.length) return; const px = (flat ? 84 : 104) * u, w = W * 0.85; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = PLAIN(px, 800); const rows = broken(c, rest.map((r) => r.text), w); let n = 0, top = y + size + px * 1.35;
  for (const row of rows.slice(0, 3)) { let left = x; for (const text of row.split(' ')) { const k = out((t - 0.2 - n * 0.07) / 0.25); c.globalAlpha = k; c.fillStyle = rest[n]!.big ? say.accent : '#fff'; c.fillText(text, left, top + (1 - k) * 30 * u); left += c.measureText(`${text} `).width; n++; } top += px * 1.12; } c.globalAlpha = 1;
}

/** A black screen asks for a finger on a slow ring. Then the ring opens and the picture is behind it. */
export function finger(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, say = p.said, wait = say ? Math.min(total * 0.62, total - 1.1) : 0, y0 = H * 0.56, x = W / 2 + Math.sin(t * 1.5) * W * 0.13 * (1 - ease((t - wait + 0.6) / 0.5)), y = y0 + Math.sin(t * 2.1) * H * 0.03 * (1 - ease((t - wait + 0.6) / 0.5)), r = 96 * u;
  const open = ease((t - wait) / 0.6); if (open > 0) put(c, p, whole(W, H), 1.22 - 0.16 * out((t - wait) / Math.max(0.3, total - wait)));
  if (open < 1) { const R = r + open * Math.hypot(W, H) * 0.62; c.save(); c.beginPath(); c.rect(0, 0, W, H); if (open > 0) c.arc(x, y, R, 0, TAU, true); c.fillStyle = '#070708'; c.fill(); c.restore(); }
  if (say && t < wait + 0.25) {
    const gone = 1 - cl((t - wait) / 0.2), part = cl(t / wait); c.save(); c.globalAlpha = gone; c.lineCap = 'round';
    for (let i = 0; i < 2; i++) { const q = (t * 0.55 + i / 2) % 1; c.globalAlpha = gone * 0.4 * (1 - q); c.strokeStyle = say.accent; c.lineWidth = 5 * u; c.beginPath(); c.arc(x, y, r + q * 130 * u, 0, TAU); c.stroke(); } c.globalAlpha = gone;
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 12 * u; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * part); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 20 * u, 0, TAU); c.fill();
    const px = 74 * u; c.font = PLAIN(px); c.textAlign = 'center'; c.textBaseline = 'middle'; const words = say.words.map((w) => w.text), full = c.measureText(words.join(' ')).width, rows = broken(c, words, Math.min(W * 0.78, (full / Math.ceil(full / (W * 0.78))) * 1.18)).slice(0, 4), k = out(t / 0.35); c.globalAlpha = gone * k; rows.forEach((row, i) => { c.fillStyle = '#fff'; line(c, row, W / 2, H * 0.3 + (i - (rows.length - 1) / 2) * px * 1.2, W * 0.84, px, PLAIN); }); c.restore();
  }
  if (say?.small && open > 0.6) { low(c, W, H, 0.6 * cl((open - 0.6) / 0.4)); c.globalAlpha = cl((t - wait - 0.45) / 0.3); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; line(c, say.small, W / 2, H * 0.74, W * 0.84, 92 * u, (px) => PLAIN(px, 800)); c.globalAlpha = 1; }
}

let sheet: HTMLCanvasElement | undefined;
/** Your words on the sides of a cube that rolls towards you. Every side also carries a picture. */
export function cube(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const say = p.said, sides = say ? cardsOf(say.words, 6) : [''], n = sides.length, each = total / n, at = Math.min(n - 1, Math.floor(t / each)), turn = at < n - 1 ? ease((t - at * each - each * 0.62) / (each * 0.38)) : 0, S = Math.min(W * 0.78, H * 0.62), cx = W / 2, cy = H * (W > H ? 0.5 : 0.46);
  put(c, other(p, at).pic, whole(W, H), 1.5); wash(c, W, H, 'saturation', '#808080', 0.8); wash(c, W, H, 'multiply', say?.accent ?? '#c33'); wash(c, W, H, 'source-over', 'rgba(8,4,6,.62)');
  const bumpy = S * (1 - 0.09 * Math.sin(Math.PI * turn)), px0 = Math.round(S); sheet ??= document.createElement('canvas'); if (sheet.width !== px0) { sheet.width = px0; sheet.height = px0; } const f = sheet.getContext('2d')!; f.imageSmoothingQuality = 'high';
  const side = (i: number, angle: number) => {
    if (Math.cos(angle) <= 0.01) return; const o = other(p, i), text = (sides[i] ?? '').toUpperCase(), all: Box = { x: 0, y: 0, w: px0, h: px0 }; f.save(); put(f, o.pic, all, o.near, o.fx); f.fillStyle = 'rgba(8,6,10,.42)'; f.fillRect(0, 0, px0, px0);
    f.textAlign = 'center'; f.textBaseline = 'middle'; f.shadowColor = 'rgba(0,0,0,.5)'; f.shadowBlur = S * 0.03; const w = text.split(' '), tries = w.length > 1 ? Array.from({ length: Math.min(3, w.length) }, (_, k) => { const long = text.length / (k + 1), rows: string[] = []; for (const y of w) { const last = rows.at(-1); if (last !== undefined && (`${last} ${y}`.length <= long + 2 || rows.length > k)) rows[rows.length - 1] = `${last} ${y}`; else rows.push(y); } return rows; }) : [w];
    let best = { rows: w, px: 0 }; for (const rows of tries) { const px = Math.min(...rows.map((y) => wideAs(f, y, px0 * 0.86, (px0 * 0.8) / rows.length / 1.02))); if (px > best.px) best = { rows, px }; } f.font = LOUD(best.px);
    let k = sides.slice(0, i).reduce((q, x) => q + x.split(' ').length, 0); best.rows.forEach((row, r) => { const lit = row.split(' ').some((_, j) => say?.words[k + j]?.big); k += row.split(' ').length; f.fillStyle = lit ? say!.accent : '#fff'; f.fillText(row, px0 / 2, px0 / 2 + (r - (best.rows.length - 1) / 2) * best.px * 1.02); }); f.shadowColor = 'transparent'; f.fillStyle = `rgba(0,0,0,${0.6 * (1 - Math.cos(angle))})`; f.fillRect(0, 0, px0, px0); f.restore();
    // The side is laid down in thin rows. Rows that are further away are narrower.
    const cuts = Math.abs(angle) < 0.001 ? 1 : 90, d = 3.2, spot = (v: number) => { const y = v * Math.cos(angle) + 0.5 * Math.sin(angle), z = 0.5 * Math.cos(angle) - v * Math.sin(angle), k = (d - 0.5) / (d - z); return { y: cy + y * bumpy * k, w: bumpy * k }; };
    for (let q = 0; q < cuts; q++) { const a = spot(q / cuts - 0.5), b = spot((q + 1) / cuts - 0.5); if (b.y > a.y) c.drawImage(sheet!, 0, (q * px0) / cuts, px0, px0 / cuts, cx - (a.w + b.w) / 4, a.y, (a.w + b.w) / 2, b.y - a.y + (cuts > 1 ? 1 : 0)); }
  };
  if (turn > 0) { side(at, -turn * (Math.PI / 2)); side(at + 1, (1 - turn) * (Math.PI / 2)); } else side(at, 0);
}

/** Words hang in the air at different depths in front of one still view. At the end only the last one stays. */
export function floating(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const u = Math.min(W, H) / 1080, say = p.said; put(c, p, whole(W, H), 1.05 + 0.05 * (t / total)); wash(c, W, H, 'source-over', 'rgba(6,8,14,.34)'); if (!say) return;
  const all = say.words.map((w) => ({ ...w, text: w.text.toUpperCase() })), last = all.length - 1, end = total * 0.68, each = Math.min(0.3, (end - 0.35) / all.length), rows = Math.max(1, last), left = cl((t - end) / 0.4); c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.45)';
  all.forEach((w, i) => {
    const since = t - i * each; if (since <= 0) return; const final = i === last, near = final ? 1 : [0.62, 1.12, 0.8, 1.3, 0.7][i % 5]!, k = out(since / 0.42), y = final ? H * (0.2 + (0.56 * last) / (rows + 0.001)) : H * (0.2 + (0.56 * i) / (rows + 0.001)), x = W * (0.5 + [-0.17, 0.14, -0.06, 0.18, -0.13][i % 5]! * (W > H ? 1.5 : 1));
    // Near words drift more than far ones, which is what gives the depth.
    const sway = Math.sin(t * 0.9 + i) * 16 * u * near, px = wideAs(c, w.text, W * 0.52 * near, 215 * u * near), e = final ? ease(left) : 0, half = (c.font = LOUD(px), c.measureText(w.text).width / 2) + W * 0.05, safe = Math.max(half, Math.min(W - half, x + sway)), cx = safe * (1 - e) + (W / 2) * e, cy = y * (1 - e) + H * 0.47 * e, grow = final ? 1 + e * Math.min(1.1, (W * 0.84) / Math.max(1, (c.font = LOUD(px), c.measureText(w.text).width)) - 1) : 1 + left * 0.9;
    c.save(); c.globalAlpha = k * (final ? 1 : 1 - left) * (near < 0.75 && !final ? 0.82 : 1); c.translate(cx, cy); const z = (1 + 1.7 * (1 - k)) * grow; c.scale(z, z); c.shadowBlur = 24 * u; c.font = LOUD(px); c.fillStyle = w.big || final ? say.accent : '#fff'; c.fillText(w.text, 0, 0); c.restore();
  });
  if (say.small) { c.save(); c.globalAlpha = cl((t - end - 0.35) / 0.3); c.fillStyle = '#fff'; line(c, say.small, W / 2, H * 0.6, W * 0.8, 58 * u, (px) => PLAIN(px, 600)); c.restore(); }
}

/** The picture breaks into tiles that fly out, show the rest of the film, and fly back together. */
export function burst(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const cols = W > H ? 7 : 4, rows = W > H ? 4 : 7, go = total * 0.24, back = total * 0.74, s = out((t - go) / 0.7) * (1 - ease((t - back) / 0.45)), near = 1.02 + 0.06 * (t / total); if (s <= 0.001) { put(c, p, whole(W, H), near); return; }
  put(c, p, whole(W, H), near + 0.25); wash(c, W, H, 'source-over', `rgba(7,8,12,${0.86 * cl(s * 2)})`); const w = W / cols, h = H / rows, spin = (t - go) * 0.1;
  Array.from({ length: cols * rows }, (_, i) => i).sort((a, b) => ((a * 7) % 5) - ((b * 7) % 5)).forEach((i) => {
    const x = (i % cols) + 0.5 - cols / 2, y = Math.floor(i / cols) + 0.5 - rows / 2, deep = 0.75 + ((i * 7) % 5) * 0.13, a = Math.sin(i * 2.4) * 0.16 * s + spin * s * 0.12, far = 1 + (0.08 + 0.12 * deep) * s, z = 1 - (1 - 0.9 * deep) * s, cx = W / 2 + (x * Math.cos(spin * s) * w - y * Math.sin(spin * s) * h * 0.4) * far, cy = H / 2 + (y * Math.cos(spin * s) * h + x * Math.sin(spin * s) * w * 0.4) * far, b: Box = { x: -w / 2, y: -h / 2, w, h };
    c.save(); c.translate(cx, cy); c.rotate(a); c.scale(z, z); if (s > 0.1) { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = W * 0.02; c.fillStyle = '#000'; c.fillRect(b.x + 1, b.y + 1, w - 2, h - 2); c.shadowColor = 'transparent'; }
    clip(c, { x: b.x - 0.5, y: b.y - 0.5, w: w + 1, h: h + 1 }, () => { c.save(); c.translate(-W / 2 - x * w, -H / 2 - y * h); put(c, p, whole(W, H), near); c.restore(); const o = other(p, i + 1), k = cl((s - 0.35) / 0.4); if (k > 0) { c.globalAlpha = k; put(c, o.pic, b, o.near, o.fx); } }); c.restore();
  });
}

/** A name built from narrow strips of pictures, one letter on each. The strips then close into one picture. */
export function letters(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const say = p.said, u = Math.min(W, H) / 1080, mark = say ? (say.words.find((w) => w.big) ?? say.words[0]!) : null, name = [...(mark?.text ?? '').toUpperCase().replace(/[^\p{L}\p{N}&]/gu, '')].slice(0, 10), n = Math.max(3, name.length), join = total * 0.66, each = Math.min(0.26, (join - 0.4) / n), e = ease((t - join) / 0.5), gap = Math.min(W, H) * 0.008 * (1 - e), w = W / n; c.fillStyle = '#08090b'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < n; i++) { const k = 1 - (1 - cl((t - i * each) / 0.34)) ** 4; if (k <= 0) continue; const o = other(p, i + 1), b: Box = { x: i * w + gap / 2, y: 0, w: w - gap, h: H }; clip(c, { ...b, y: i % 2 ? H * (1 - k) : 0, h: H * k }, () => put(c, o.pic, b, o.near + 0.08 * (t / total), o.fx)); }
  if (e > 0) { c.globalAlpha = e; put(c, p, whole(W, H), 1.08 - 0.05 * e); c.globalAlpha = 1; } wash(c, W, H, 'source-over', 'rgba(8,8,12,.24)'); if (!say) return;
  const px = Math.min(330 * u, (W / n) * 1.5); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 26 * u; c.font = SERIF(px); const broad = name.reduce((q, x) => Math.max(q, c.measureText(x).width), 1), fit = Math.min(1, (w * 0.88) / broad); c.font = SERIF(px * fit);
  name.forEach((x, i) => { const k = out((t - i * each - 0.14) / 0.3), lift = (i % 2 ? 1 : -1) * H * 0.045 * (1 - e); if (k <= 0) return; c.globalAlpha = k; const tight = 1 - 0.14 * e, at = W / 2 + ((i + 0.5 + (n - name.length) / 2) * w - W / 2) * tight; c.save(); c.translate(at, H * 0.46 + lift + (1 - k) * 50 * u); c.scale(tight, tight); c.fillText(x, 0, 0); c.restore(); });
  const rest = [say.words.filter((x) => x !== mark).map((x) => x.text).join(' '), say.small].filter(Boolean).join('  ·  '); if (rest) { c.globalAlpha = cl((t - join - 0.2) / 0.3); line(c, rest, W / 2, H * 0.46 + px * fit * 0.85, W * 0.82, 62 * u, (q) => PLAIN(q, 600)); } c.globalAlpha = 1;
}

const MONO = (px: number) => `700 ${px}px 'JetBrains Mono',monospace`;
/** Lines are typed on black one under the other. Then one cut to the picture. */
export function typed(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const say = p.said, u = Math.min(W, H) / 1080, cards = say ? cardsOf(say.words, 5) : [], long = say ? Math.min(total * 0.68, total - 1) : 0, chars = cards.reduce((n, x) => n + x.length, 0) + cards.length * 7;
  if (t < long && say) {
    c.fillStyle = '#08080a'; c.fillRect(0, 0, W, H); const px0 = 58 * u; c.font = MONO(px0); const px = Math.min(px0, ...cards.map((x) => (px0 * W * 0.82) / Math.max(1, c.measureText(x).width))), wide = Math.max(...cards.map((x) => (c.font = MONO(px), c.measureText(x).width))), x = (W - wide) / 2, step = px * 2, top = H * 0.46 - ((cards.length - 1) * step) / 2; c.textAlign = 'left'; c.textBaseline = 'middle';
    let left = Math.floor((t / (long * 0.88)) * chars), row = 0; for (const [i, text] of cards.entries()) { if (left <= 0 && i) break; row = i; const now = text.slice(0, left); c.fillStyle = '#ffd84a'; c.fillText(now, x, top + i * step); if (left < text.length + 7 || i === cards.length - 1) { if (Math.floor(t * 2.4) % 2 === 0 || left < text.length) { c.fillRect(x + c.measureText(now).width + px * 0.12, top + row * step - px * 0.5, px * 0.52, px); } break; } left -= text.length + 7; } return;
  }
  const since = t - long; put(c, p, whole(W, H), 1.02 + 0.06 * cl(since / Math.max(0.1, total - long))); if (!say?.small) return; low(c, W, H, 0.5 * cl(since / 0.3)); c.globalAlpha = cl((since - 0.25) / 0.35); c.fillStyle = '#ffd84a'; c.textAlign = 'center'; c.textBaseline = 'middle'; line(c, say.small, W / 2, H * 0.74, W * 0.82, 58 * u, MONO); c.globalAlpha = 1;
}

/** Mirrored wedges that turn slowly, and open into the real picture. */
export function kaleido(c: C, p: Pic, W: number, H: number, t: number, total: number) {
  const open = ease((t - total * 0.52) / 0.65), x = W / 2, y = H * 0.46, R = Math.hypot(W, H) * 0.62, n = 12, slice = TAU / n, turn = t * 0.22; if (open >= 1) { put(c, p, whole(W, H), 1.1 - 0.05 * cl((t - total * 0.52) / total)); return; }
  const k = Math.max((R * 1.05) / p.w, (R * 1.05) / p.h) * (1.55 + 0.12 * Math.sin(t * 0.8)), fx = p.w * (0.5 + 0.12 * Math.sin(t * 0.5)), fy = p.h * Math.max(0.3, Math.min(0.62, p.face ?? 0.4));
  for (let i = 0; i < n; i++) { c.save(); c.translate(x, y); c.rotate(i * slice + turn); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -slice / 2 - 0.004, slice / 2 + 0.004); c.closePath(); c.clip(); if (i % 2) c.scale(1, -1); c.scale(k, k); c.drawImage(p.el, -fx * 0.55, -fy, p.w, p.h); c.restore(); }
  const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); wash(c, W, H, 'source-over', g);
  if (open > 0) { c.save(); c.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = (i * slice) / 2 + turn, r = open * R * 1.25 * (i % 2 ? 0.8 : 1); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.clip(); put(c, p, whole(W, H), 1.1); c.restore(); }
}
