import { cardOn, faceOf, type Insert, layOf, sinceOf, type SkinId } from '../core/inserts.ts';
import type { Format } from '../core/formats.ts';
import type { Brand, Scene } from '../core/schema.ts';
import { roomy, trickOn } from '../core/tricks.ts';
import { roomHtml, roomOf } from './tricks.ts';
import { blend, contrast, FONT, palette, WIDTH } from './look.ts';

/** Draws the cards from `core/inserts.ts`. Everything that moves carries `data-in`, the second it arrives, and is placed by `poseInserts`. */
type Box = { x: number; y: number; w: number; h: number; r?: number };
type Face = Brand['font'];
type Skin = { paper: string; /** Texture over the paper. */ tex?: string; ink: string; card: string; cardInk: string; edge: string; font: Face; caps?: boolean; tilt?: number };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const grid = (c: string, gap: number) => `repeating-linear-gradient(0deg,${c} 0 2px,transparent 2px ${gap}px),repeating-linear-gradient(90deg,${c} 0 2px,transparent 2px ${gap}px)`;
const SOFT = 'box-shadow:0 18px 50px rgba(20,24,32,.16)';
const SKIN: Record<Exclude<SkinId, 'brand'>, Skin> = {
  canvas: { paper: '#f4f5f7', ink: '#14171c', card: '#ffffff', cardInk: '#14171c', edge: SOFT, font: 'inter' },
  dots: { paper: '#101217', tex: 'radial-gradient(rgba(255,255,255,.16) 2.5px,transparent 3px) 0 0/44px 44px', ink: '#ffffff', card: '#1e222b', cardInk: '#ffffff', edge: 'border:2px solid rgba(255,255,255,.14)', font: 'montserrat' },
  blueprint: { paper: '#2450c4', tex: grid('rgba(255,255,255,.15)', 72), ink: '#ffffff', card: '#fbf6ea', cardInk: '#1b2340', edge: 'box-shadow:0 14px 30px rgba(8,16,60,.4)', font: 'instrument', tilt: 2 },
  peach: { paper: '#ffe1cd', tex: 'radial-gradient(70% 50% at 85% 0,rgba(255,150,90,.4),transparent)', ink: '#2a1710', card: '#fff6ef', cardInk: '#2a1710', edge: 'border:3px solid #2a1710', font: 'bricolage' },
  block: { paper: '#15130e', ink: '#ffffff', card: 'var(--c)', cardInk: '#15130e', edge: '', font: 'anton', caps: true },
  glass: { paper: 'linear-gradient(160deg,#20262f,#0f1216)', ink: '#ffffff', card: 'rgba(17,20,26,.8)', cardInk: '#ffffff', edge: 'border:2px solid rgba(255,255,255,.28);box-shadow:0 24px 60px rgba(0,0,0,.35)', font: 'inter' },
  retro: { paper: '#1c6b72', tex: grid('rgba(255,255,255,.08)', 54), ink: '#ffffff', card: '#fdf6e3', cardInk: '#14213d', edge: 'border:5px solid #14213d;box-shadow:14px 14px 0 rgba(10,24,40,.55)', font: 'spacemono' },
  torn: { paper: '#e7dfcf', ink: '#241f18', card: '#fffdf6', cardInk: '#241f18', edge: 'filter:drop-shadow(0 8px 10px rgba(50,35,10,.25))', font: 'bricolage', tilt: -1.6 },
  cobalt: { paper: '#1b3be0', ink: '#ffffff', card: '#ffffff', cardInk: '#101a5c', edge: '', font: 'sora' },
  neon: { paper: '#07080c', tex: `radial-gradient(70% 45% at 50% 0,color-mix(in srgb,var(--c) 26%,transparent),transparent),${grid('rgba(255,255,255,.05)', 60)}`, ink: '#ffffff', card: '#10131a', cardInk: '#ffffff', edge: 'border:2px solid var(--c);box-shadow:0 0 40px color-mix(in srgb,var(--c) 38%,transparent)', font: 'space' },
  cream: { paper: '#f3ebdb', tex: 'radial-gradient(60% 40% at 10% 0,rgba(255,255,255,.7),transparent)', ink: '#26201a', card: '#fffaf0', cardInk: '#26201a', edge: 'border:2px solid #d9cbb1', font: 'instrument' },
  pink: { paper: '#ffbdd4', tex: grid('rgba(255,255,255,.4)', 64), ink: '#1a2150', card: '#ffffff', cardInk: '#1a2150', edge: 'border:4px solid #1a2150', font: 'outfit' },
};
function skinOf(id: SkinId, brand: Brand, tone: Scene['tone']): Skin {
  if (id !== 'brand') return SKIN[id];
  const p = palette(brand, tone), light = !p.dark;
  return { paper: p.bg, tex: light ? `radial-gradient(80% 45% at 100% 0,${p.mark}26,transparent),radial-gradient(70% 40% at 0 100%,${p.mark}1c,transparent)` : `radial-gradient(80% 45% at 100% 0,${blend(p.bg, p.mark, 0.45)}aa,transparent),radial-gradient(70% 40% at 0 100%,${blend(p.bg, '#ffffff', 0.12)},transparent)`, ink: p.text, card: light ? '#ffffff' : blend(p.bg, '#ffffff', 0.1), cardInk: light ? blend(brand.colors.ink, '#000000', 0.2) : '#ffffff', edge: light ? SOFT : 'border:2px solid rgba(255,255,255,.18)', font: brand.font };
}
const first = (c: string) => /#[0-9a-f]{6}/i.exec(c)?.[0] ?? '#ffffff';
/** The key color, made darker or lighter until large letters in it can be read on this background. */
export const strong = (c: string, bg: string) => [0, 0.2, 0.35, 0.5, 0.65, 0.8].map((k) => blend(c, contrast(bg, '#000000') > contrast(bg, '#ffffff') ? '#000000' : '#ffffff', k)).find((x) => contrast(x, bg) >= 3.2) ?? (contrast(bg, '#000000') > 7 ? '#000000' : '#ffffff');

const width = (w: string, f: Face) => (f === 'spacemono' || f === 'jetbrains' ? w.length * 0.61 : [...w].reduce((n, x) => n + WIDTH[f] * (/[WMmw@]/.test(x) ? 1.4 : /[A-Z0-9&%$]/.test(x) ? 1.08 : /[iljt.,'’!:;|]/.test(x) ? 0.55 : 0.92), 0));
/** The largest letters that fit a box, wrapping between words. Works without a page, so every drawing agrees. */
export function fit(text: string, box: { w: number; h: number }, font: Face, most: number, lead = 1.08, caps = false) {
  const words = (caps ? text.toUpperCase() : text).replaceAll('*', '').split(/\s+/).filter(Boolean).map((w) => width(w, font)); let px = most;
  for (; px > 24; px *= 0.95) { let lines = 1, x = 0, over = false; for (const w of words) { const k = w * px; if (k > box.w) { over = true; break; } if (x && x + 0.27 * px + k > box.w) { lines++; x = k; } else x += (x ? 0.27 * px : 0) + k; } if (!over && lines * px * lead <= box.h) break; }
  return Math.round(px);
}

/** Where the picture sits, where the card goes, and whether the usual words stay. */
export function stageOf(scene: Scene, f: Pick<Format, 'w' | 'h' | 'safe'>): { picture: Box; card: Box; words: boolean; paper: boolean; /** The card stands on the bottom of its space. */ low?: boolean } | null {
  const l = layOf(scene.items), room = trickOn(scene); if (roomy(room)) return { picture: roomOf(room, f), card: { x: 0, y: 0, w: f.w, h: f.h }, words: room !== 'list', paper: true }; if (!l) return null;
  const card = cardOn(scene), { w, h } = f, L = w * f.safe.left, R = w * (1 - f.safe.right), T = h * f.safe.top, B = h * (1 - f.safe.bottom), wide = w > h * 1.2, full: Box = { x: 0, y: 0, w, h }, lay = scene.visual === 'words' ? 'away' : l.lay, edge = Math.min(w, h) * 0.05;
  // A card that already says the whole line does not need it again underneath.
  const words = !card || (card.kind === 'list' || card.kind === 'stat' || card.kind === 'versus' || card.kind === 'shot') && card.parts.length > 0 && !!scene.items.find((i) => i.startsWith('said: '));
  if (lay === 'away') return { picture: full, card: { x: L, y: T, w: R - L, h: B - T }, words: false, paper: true };
  if (wide) { const half = w * 0.5; if (lay === 'full' || lay === 'over') return { picture: full, card: { x: L, y: T, w: half - L - edge, h: (B - T) * 0.62 }, words, paper: false }; if (lay === 'inset') return { picture: { x: edge, y: edge, w: w - edge * 2, h: h - edge * 2, r: 44 }, card: full, words, paper: true }; return { picture: lay === 'split' ? { x: half, y: 0, w: half, h } : { x: half, y: edge, w: half - edge, h: h - edge * 2, r: 44 }, card: { x: L, y: T, w: half - L - edge, h: B - T }, words, paper: true }; }
  const mid = h * 0.45;
  // With captions low on the picture the card goes on top. Alone it sits low, because faces are mostly in the upper half.
  if (lay === 'full' || lay === 'over') return { picture: full, card: { x: L, y: words ? T : B - h * 0.27, w: R - L, h: h * 0.27 }, words, paper: false, low: !words };
  if (lay === 'inset') return { picture: { x: edge, y: h * 0.1, w: w - edge * 2, h: h * 0.78, r: 56 }, card: full, words, paper: true };
  if (lay === 'split') return { picture: { x: 0, y: mid, w, h: h - mid }, card: { x: L, y: T, w: R - L, h: mid - T - edge }, words, paper: true };
  if (lay === 'corner') return { picture: { x: w * 0.56, y: h * 0.6, w: w * 0.38, h: h * 0.25, r: 44 }, card: { x: L, y: T, w: R - L, h: h * 0.44 }, words: false, paper: true };
  return { picture: { x: edge, y: mid, w: w - edge * 2, h: h * 0.47, r: 52 }, card: { x: L, y: T, w: R - L, h: mid - T - edge }, words, paper: true };
}
/** How far down a tall picture is cropped, from 0 at its top to 1 at its bottom, so the face sits a little above the middle of the window. */
export function cropOf(items: string[], box: Box, ratio = 16 / 9) { const y = faceOf(items), spare = box.w * ratio - box.h; return y === null || spare <= 1 ? 0.5 : Math.max(0, Math.min(1, (y * box.w * ratio - box.h * 0.48) / spare)); }
/** Paper with a window cut in it, so whatever plays behind shows through. */
const cut = (f: Pick<Format, 'w' | 'h'>, b: Box) => { const r = b.r ?? 0, { x, y, w, h } = b; return `clip-path:path(evenodd,'M0 0H${f.w}V${f.h}H0Z M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z')`; };

type Draw = { b: Box; s: Skin; c: string; u: number; scene: Scene; brand: Brand; src: (id: string) => string; bare: boolean; low: boolean };
const at = (t: number, how: string, more = '') => `data-in="${t.toFixed(2)}" data-how="${how}"${more}`;
const type = (s: Skin, px: number, lead = 1.08) => `font:${FONT[s.font].replace('1em', `${px}px`)};line-height:${lead};letter-spacing:${s.font === 'instrument' || s.font === 'anton' ? '-.005em' : '-.03em'};${s.caps ? 'text-transform:uppercase;' : ''}`;
/** Words that arrive one after another. The *starred* ones sit on the key color. */
function said(text: string, from: number, d: Draw, marked: 'block' | 'ink' | 'line', bg: string) {
  // On paper of the same color the block would vanish, so it turns dark or light instead.
  const dark = contrast(d.c, '#111111') >= contrast(d.c, '#ffffff') ? '#111111' : '#ffffff', gone = contrast(d.c, bg) < 1.4, fill = gone ? dark : d.c, ink = gone ? d.c : dark, own = strong(d.c, bg); let lit = false;
  return text.split(/\s+/).filter(Boolean).map((w, i) => { if (w.startsWith('*')) lit = true; const look = !lit ? '' : marked === 'block' || gone ? `background:${fill};color:${ink};box-shadow:.12em 0 0 ${fill},-.1em 0 0 ${fill};` : `color:${own};${d.s.font === 'instrument' ? 'font-style:italic;' : ''}`; const out = `<span ${at(from + i * 0.07, 'rise')} style="display:inline-block;${look}">${esc(w.replaceAll('*', ''))}</span>`; if (/\*\W*$/.test(w)) lit = false; return out; }).join(' ');
}
const sheet = (d: Draw, box: Box, html: string, t = 0, how = 'pop', more = '') => `<div ${at(t, how)} style="position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px"><div style="width:100%;height:100%;background:${d.s.card};color:${d.s.cardInk};border-radius:${(d.s.font === 'spacemono' || d.s.font === 'anton' ? 0 : 38) * d.u}px;${d.s.edge};transform:rotate(${d.s.tilt ?? 0}deg);overflow:hidden;${more}">${d.s.font === 'spacemono' ? `<div style="height:${54 * d.u}px;background:#14213d;display:flex;gap:${12 * d.u}px;align-items:center;padding:0 ${20 * d.u}px">${['#ff8fab', '#ffd166', '#8ee3c8'].map((c) => `<i style="width:${22 * d.u}px;height:${22 * d.u}px;border-radius:50%;background:${c}"></i>`).join('')}</div>` : ''}${html}</div></div>`;

function inside(card: Insert, d: Draw): string {
  const { b, s, c, u, scene } = d, cardBg = s.card === 'var(--c)' ? c : first(s.card.startsWith('rgba') ? '#14171c' : s.card), paperBg = d.bare ? '#15181d' : first(s.paper), head = scene.headline, [p0 = '', p1 = '', p2 = ''] = card.parts, pad = 48 * u;
  const chrome = s.font === 'spacemono' ? 54 * u : 0;
  /** A line of type with nothing around it on paper, or on a card when it lies over a picture. */
  const say = (text: string, most: number) => {
    if (!d.bare) { const px = fit(text, { w: b.w, h: b.h }, s.font, most * u, 1.1, s.caps); return `<div style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;display:flex;align-items:center;color:${s.ink}"><p style="margin:0;${type(s, px, 1.1)}">${said(text, 0.05, d, 'block', paperBg)}</p></div>`; }
    const px = fit(text, { w: b.w - pad * 2, h: b.h - pad * 1.6 - chrome }, s.font, most * 0.72 * u, 1.12, s.caps), rows = Math.max(1, Math.ceil((width(text.replaceAll('*', ''), s.font) * px * 1.08) / (b.w - pad * 2))), h = Math.min(b.h, rows * px * 1.12 + pad * 1.6 + chrome); return sheet(d, { ...b, y: d.low ? b.y + b.h - h : b.y, h }, `<div style="height:${h - chrome}px;display:flex;align-items:center;padding:0 ${pad}px"><p style="margin:0;${type(s, px, 1.12)}">${said(text, 0.12, d, s.card === 'var(--c)' ? 'ink' : 'block', cardBg)}</p></div>`);
  };
  switch (card.kind) {
    case 'hook': return say(p0 || head, 168);
    case 'word': return say(p0 || head, 200);
    case 'ask': return say(p0 || head, 150);
    case 'stat': {
      const label = p1 || head, big = p0, waits = Number(p2) || 0, h = d.bare ? Math.min(b.h, 460 * u) : Math.min(b.h, 760 * u), y = b.y + (d.bare ? 0 : (b.h - h) / 2), pct = /^(\d{1,3})%$/.exec(big), ring = pct && Number(pct[1]) <= 100 && !d.bare && h > 620 * u, m = /^(\D*)(\d[\d,]*)(\.\d+)?(.*)$/.exec(big), n = m && !m[3] && !m[4]!.startsWith(':') ? Number(m[2]!.replaceAll(',', '')) : NaN, room = { w: b.w - pad * 2 - (ring ? 40 * u : 0), h: h * 0.5 }, px = ring ? 150 * u : fit(big, room, s.font, 380 * u, 1, s.caps), num = `<b ${Number.isFinite(n) && n >= 5 && n < 1e7 ? at(waits, 'count', ` data-to="${n}" data-pre="${esc(m![1]!)}" data-post="${esc(m![4]!)}" data-comma="${m![2]!.includes(',') ? 1 : 0}"`) : at(waits, 'pop')} style="display:inline-block;${type(s, px, 1)}color:${strong(c, cardBg)}">${esc(big)}</b>`;
      const lp = fit(label, { w: b.w - pad * 2, h: h * 0.24 }, s.font, 66 * u, 1.15, s.caps), text = `<p style="margin:0;${type(s, lp, 1.15)}">${said(label, waits + 0.25, d, 'ink', cardBg)}</p>`;
      if (ring) { const r = 190 * u, k = Number(pct[1]) / 100, a = 2 * Math.PI * r; return sheet(d, { ...b, y, h }, `<div style="height:${h - chrome}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${40 * u}px;padding:0 ${pad}px;text-align:center"><div style="position:relative;width:${r * 2 + 50 * u}px;height:${r * 2 + 50 * u}px;display:grid;place-items:center"><svg viewBox="${-r - 25 * u} ${-r - 25 * u} ${r * 2 + 50 * u} ${r * 2 + 50 * u}" style="position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)" fill="none"><circle r="${r}" stroke="currentColor" opacity=".12" stroke-width="${40 * u}"/><circle ${at(waits, 'ring', ` data-to="${k}"`)} r="${r}" stroke="${strong(c, cardBg)}" stroke-width="${40 * u}" stroke-linecap="round" stroke-dasharray="${a * k} ${a}" data-round="${a}"/></svg>${num}</div>${text}</div>`); }
      return sheet(d, { ...b, y, h }, `<div style="height:${h - chrome}px;display:flex;flex-direction:column;justify-content:center;gap:${22 * u}px;padding:0 ${pad}px">${num}<i ${at(waits + 0.2, 'wide')} style="display:block;width:${b.w * 0.42}px;height:${14 * u}px;border-radius:9px;background:${strong(c, cardBg)}"></i>${text}</div>`);
    }
    case 'list': {
      const rows = card.parts.map((p) => { const [a, ...r] = p.split('~'); return r.length ? { t: Number(a) || 0, text: r.join(' ') } : { t: NaN, text: p }; }).slice(0, 5), title = rows.some((r) => Number.isFinite(r.t)) ? '' : card.title ?? head, tp = title ? fit(title, { w: b.w, h: b.h * 0.3 }, s.font, 104 * u, 1.1, s.caps) : 0, th = title ? b.h * 0.32 : 0, gap = 20 * u, rh = Math.min(190 * u, (b.h - th - gap * (rows.length - 1)) / rows.length), top = b.y + (d.bare ? 0 : (b.h - th - rows.length * rh - gap * (rows.length - 1)) / 2), px = Math.min(...rows.map((r) => fit(r.text, { w: b.w - rh - pad * 1.2, h: rh * 0.8 }, s.font, 62 * u, 1.1, s.caps)));
      return `${title ? `<p style="position:absolute;left:${b.x}px;top:${top}px;width:${b.w}px;margin:0;color:${d.bare ? '#fff' : s.ink};${type(s, tp, 1.1)}">${said(title, 0, d, 'block', paperBg)}</p>` : ''}${rows.map((r, i) => sheet({ ...d, s: { ...s, tilt: (s.tilt ?? 0) * (i % 2 ? -0.5 : 0.5), font: s.font === 'spacemono' ? 'jetbrains' : s.font } }, { x: b.x, y: top + th + i * (rh + gap), w: b.w, h: rh }, `<div style="height:100%;display:flex;align-items:center;gap:${pad * 0.7}px;padding:0 ${pad * 0.6}px"><b style="flex:none;display:grid;place-items:center;width:${rh * 0.62}px;height:${rh * 0.62}px;border-radius:50%;background:${s.card === 'var(--c)' ? '#15130e' : c};color:${s.card === 'var(--c)' ? c : contrast(c, '#111111') > contrast(c, '#ffffff') ? '#111' : '#fff'};${type(s, rh * 0.36, 1)}">${i + 1}</b><span style="${type(s, px, 1.1)}">${esc(r.text)}</span></div>`, Number.isFinite(r.t) ? r.t : 0.4 + i * 0.5, 'left')).join('')}`;
    }
    case 'versus': {
      const was = p0, now = p1 || head, gap = 34 * u, h = Math.min(330 * u, (b.h - gap) / 2), top = b.y + (d.bare ? 0 : (b.h - h * 2 - gap) / 2), body = (t: string, sign: string, bg: string, ink: string, strike: boolean) => { const px = fit(t, { w: b.w - pad * 2 - 130 * u, h: h * 0.74 }, s.font, 100 * u, 1.08, s.caps); return `<div style="height:100%;display:flex;align-items:center;gap:${pad * 0.8}px;padding:0 ${pad}px"><svg viewBox="0 0 24 24" style="flex:none;width:${92 * u}px;height:${92 * u}px" fill="none"><circle cx="12" cy="12" r="12" fill="${bg}"/><path d="${sign}" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span style="${type(s, px, 1.08)}${strike ? `opacity:.62;text-decoration:line-through;text-decoration-thickness:${8 * u}px` : ''}">${esc(t.replaceAll('*', ''))}</span></div>`; };
      const own = { ...d, s: { ...s, font: s.font === 'spacemono' ? ('jetbrains' as const) : s.font, card: s.card === 'var(--c)' ? '#ffffff' : s.card } };
      return `${sheet(own, { x: b.x, y: top, w: b.w, h }, body(was, 'M8 8l8 8M16 8l-8 8', '#d63a2f', '#fff', true), 0, 'left')}${sheet(own, { x: b.x, y: top + h + gap, w: b.w, h }, body(now, 'M7 12.5l3.500 3.500L17 9', '#12854a', '#fff', false), 0.7, 'left')}`;
    }
    case 'quote': { const text = p0 || head, who = p1, h = d.bare ? b.h : Math.min(b.h, 1000 * u), y = b.y + (b.h - h) / 2, px = fit(text, { w: b.w - pad * 2, h: h - (who ? 380 : 300) * u - chrome }, s.font, 92 * u, 1.18, s.caps); return sheet(d, { ...b, y, h }, `<div style="height:${h - chrome}px;display:flex;flex-direction:column;justify-content:center;gap:${30 * u}px;padding:0 ${pad * 1.1}px"><svg viewBox="0 0 48 34" style="width:${130 * u}px;height:${92 * u}px" fill="${strong(c, cardBg)}"><path d="M0 34V19C0 8 6 2 18 0v7c-6 1-9 4-9 9h9v18zM27 34V19C27 8 33 2 45 0v7c-6 1-9 4-9 9h9v18z"/></svg><p style="margin:0;${type(s, px, 1.18)}">${said(text, 0.25, d, 'ink', cardBg)}</p>${who ? `<p ${at(0.9, 'rise')} style="margin:0;font:700 ${38 * u}px/1.3 Inter;opacity:.72">${esc(who)}</p>` : ''}</div>`); }
    case 'offer': {
      const text = p0 || head, small = p1 || scene.sub, h = Math.min(b.h, 620 * u), y = b.y + (b.h - h) / 2, r = 44 * u, W = b.w, px = fit(text, { w: W - pad * 3, h: h * (small ? 0.5 : 0.66) }, s.font, 170 * u, 1.05, s.caps), ink = contrast(c, '#111111') >= contrast(c, '#ffffff') ? '#111111' : '#ffffff';
      return `<div ${at(0, 'pop')} style="position:absolute;left:${b.x}px;top:${y}px;width:${W}px;height:${h}px;filter:drop-shadow(0 ${24 * u}px ${34 * u}px rgba(0,0,0,.28))"><div style="width:100%;height:100%;background:${c};color:${ink};transform:rotate(-2deg);clip-path:path('M0 ${r}A${r} ${r} 0 0 1 ${r} 0H${W - r}A${r} ${r} 0 0 1 ${W} ${r}V${h / 2 - r}A${r} ${r} 0 0 0 ${W} ${h / 2 + r}V${h - r}A${r} ${r} 0 0 1 ${W - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${h / 2 + r}A${r} ${r} 0 0 0 0 ${h / 2 - r}Z');display:flex;flex-direction:column;justify-content:center;gap:${26 * u}px;padding:0 ${pad * 1.5}px;text-align:center"><p style="margin:0;${type(s, px, 1.05)}">${text.split(/\s+/).map((w, i) => `<span ${at(0.2 + i * 0.07, 'rise')} style="display:inline-block">${esc(w.replaceAll('*', ''))}</span>`).join(' ')}</p>${small ? `<p ${at(0.8, 'rise')} style="margin:0;font:700 ${40 * u}px/1.3 Inter">${esc(small)}</p>` : ''}</div></div>`;
    }
    case 'shot': { const id = p0 || scene.assets[1] || '', h = Math.min(b.h, b.w * 0.95), y = b.y + (b.h - h) / 2, bar = 56 * u; return `<div ${at(0, 'pop')} style="position:absolute;left:${b.x}px;top:${y}px;width:${b.w}px;height:${h}px;border-radius:${26 * u}px;overflow:hidden;background:#fff;${SOFT}"><div style="height:${bar}px;background:#e9ebef;display:flex;gap:${12 * u}px;align-items:center;padding:0 ${22 * u}px">${['#ff6159', '#ffbd2e', '#28c941'].map((k) => `<i style="width:${18 * u}px;height:${18 * u}px;border-radius:50%;background:${k}"></i>`).join('')}</div><div style="height:${h - bar}px;overflow:hidden">${id ? `<img ${at(0, 'near')} src="${esc(d.src(id))}" alt="" style="display:block;width:100%;height:100%;object-fit:cover;object-position:50% 0">` : ''}</div></div>`; }
    case 'end': {
      const call = p0 || head, small = scene.sub, ink = contrast(c, '#111111') >= contrast(c, '#ffffff') ? '#111111' : '#ffffff', name = d.brand.name, bh = 190 * u, px = fit(call, { w: b.w - pad * 3, h: bh * 0.62 }, s.font === 'instrument' ? 'inter' : s.font, 76 * u, 1.05, s.caps), np = fit(name, { w: b.w, h: 260 * u }, s.font, 150 * u, 1.04, s.caps), mid = b.y + b.h * 0.5;
      return `<div style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${mid - b.y - 40 * u}px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:${40 * u}px;text-align:center;color:${s.ink}">${d.brand.logo ? `<img ${at(0, 'pop')} src="${esc(d.src(d.brand.logo))}" alt="" style="max-height:${220 * u}px;max-width:${b.w * 0.7}px;object-fit:contain">` : ''}<p style="margin:0;${type(s, np, 1.04)}">${said(name, 0.1, d, 'ink', paperBg)}</p></div>
<div ${at(0.45, 'pop')} style="position:absolute;left:${b.x + pad / 2}px;top:${mid + 30 * u}px;width:${b.w - pad}px;height:${bh}px"><div ${at(1.45, 'press')} style="height:100%;border-radius:${bh}px;background:${c};color:${ink};display:grid;place-items:center;text-align:center;${type(s.font === 'instrument' ? { ...s, font: 'inter' } : s, px, 1.05)}box-shadow:0 ${18 * u}px ${44 * u}px rgba(0,0,0,.22)">${esc(call.replaceAll('*', ''))}</div></div>
<svg ${at(0.95, 'tap')} viewBox="0 0 24 24" style="position:absolute;left:${b.x + b.w * 0.7}px;top:${mid + 30 * u + bh * 0.6}px;width:${96 * u}px;height:${96 * u}px"><path d="M5 2l14 11h-7l-3.500 8z" fill="#fff" stroke="#111" stroke-width="1.600" stroke-linejoin="round"/></svg>
<p ${at(0.8, 'rise')} style="position:absolute;left:${b.x}px;top:${mid + bh + 80 * u}px;width:${b.w}px;margin:0;text-align:center;font:700 ${fit(small, { w: b.w, h: 60 * u }, 'inter', 46 * u)}px/1.3 Inter;color:${s.ink}">${esc(small)}</p>`;
    }
  }
}

/** The paper around the picture and the card on it, ready to lie above the picture. Null for a scene without a layout. */
export function insertHtml(scene: Scene, brand: Brand, f: Pick<Format, 'w' | 'h' | 'safe'>, src: (id: string) => string) {
  const stage = stageOf(scene, f), l = layOf(scene.items), room = trickOn(scene); if (stage && !l && roomy(room)) return { ...stage, zoom: 1, html: `<div class="ins" data-since="0" style="position:absolute;inset:0">${roomHtml(room, scene, f, stage.picture, cut(f, stage.picture), brand.colors.accent)}</div>` };
  if (!stage || !l) return null;
  const s = skinOf(l.skin, brand, scene.tone), c = brand.colors.accent, card = cardOn(scene), away = scene.visual === 'words' || l.lay === 'away', u = Math.min(f.w, f.h) / 1080, hole = stage.paper && !away ? cut(f, stage.picture) : '';
  const paper = stage.paper ? `<div style="position:absolute;inset:0;background:${s.paper};${hole}"></div>${s.tex ? `<div class="paper" style="position:absolute;inset:0;background:${s.tex};${hole}"></div>` : ''}` : '';
  return { ...stage, zoom: l.zoom, html: `<div class="ins" data-since="${sinceOf(scene.items)}" style="position:absolute;inset:0;--c:${c}">${paper}${card ? inside(card, { b: stage.card, s, c, u, scene, brand, src, bare: !stage.paper, low: !!stage.low }) : ''}</div>` };
}

/** Puts every part of a card where it belongs `t` seconds into its scene. */
export function poseInserts(root: ParentNode, t: number, total: number) {
  const cl = (x: number) => Math.max(0, Math.min(1, x)), out = (x: number) => 1 - (1 - cl(x)) ** 4, back = (x: number) => { const y = cl(x) - 1; return 1 + 2.2 * y ** 3 + 1.2 * y ** 2; };
  root.querySelectorAll<HTMLElement>('.ins').forEach((c) => {
    const now = t + Number(c.dataset.since);
    c.querySelectorAll<HTMLElement | SVGElement>('[data-in]').forEach((e) => {
      const d = e.dataset, v = now - Number(d.in), st = e.style, k = out(v / 0.5);
      switch (d.how) {
        case 'rise': st.opacity = String(cl(v / 0.2)); st.transform = `translateY(${(1 - k) * 60}%)`; break;
        case 'pop': st.opacity = String(cl(v / 0.12)); st.transform = `scale(${(0.72 + 0.28 * back(v / 0.5)) * (1 + 0.02 * cl(t / total))})`; break;
        case 'left': st.opacity = String(cl(v / 0.15)); st.transform = `translateX(${(1 - k) * -40}%)`; break;
        case 'wide': st.transform = `scaleX(${out(v / 0.7)})`; st.transformOrigin = '0 50%'; break;
        case 'near': st.transform = `scale(${1 + 0.06 * cl(t / total)})`; st.transformOrigin = '50% 0'; break;
        case 'press': st.transform = `scale(${1 - 0.06 * Math.max(0, 1 - Math.abs(v - 0.1) / 0.14)})`; break;
        case 'tap': { const p = out(v / 0.5); st.opacity = String(cl(v / 0.1)); st.transform = `translate(${(1 - p) * 160}px,${(1 - p) * 220}px) scale(${1 - 0.14 * Math.max(0, 1 - Math.abs(v - 0.6) / 0.14)})`; break; }
        case 'ring': { const a = Number(d.round); st.strokeDasharray = `${a * Number(d.to) * out(v / 1.1)} ${a}`; st.opacity = v > 0 ? '1' : '0'; break; }
        case 'count': { const n = Math.round(Number(d.to) * out(v / 0.9)); e.textContent = `${d.pre}${d.comma === '1' ? n.toLocaleString('en-US') : n}${d.post}`; st.opacity = v >= 0 ? '1' : '0'; break; }
      }
    });
  });
}
