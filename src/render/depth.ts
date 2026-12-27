import { depthOf, landings, turns } from '../core/depth.ts';
import type { Format } from '../core/formats.ts';
import type { Brand, Scene } from '../core/schema.ts';
import { fit, strong } from './inserts.ts';
import { blend, contrast } from './look.ts';

type F = Pick<Format, 'w' | 'h' | 'safe'>;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!), bare = (t: string) => t.replaceAll('*', '').trim();
const PAPER = '#f3f1ea', INK = '#14161d';
const lively = (c: string) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), top = Math.max(...v), low = Math.min(...v); return top ? ((top - low) / top) * Math.min(1, top * 1.6) : 0; };
/** The brand's liveliest color. A business in black and white keeps its black. */
export function keyColor(b: Brand['colors']) { const best = [b.accent, b.primary].sort((x, y) => lively(y) - lively(x))[0]!; return lively(best) > 0.25 ? best : contrast(b.primary, '#ffffff') > 3 ? b.primary : INK; }
const onIt = (c: string) => (contrast(c, '#ffffff') >= 3 ? '#ffffff' : INK);
/** Capitals in these faces are wide, so a line of them is measured as capitals. */
const words = (text: string, color: string) => { let lit = false; return text.split(/\s+/).filter(Boolean).map((w) => { if (w.startsWith('*')) lit = true; const out = `<span data-w style="display:inline-block${lit ? `;color:${color}` : ''}">${esc(w.replaceAll('*', ''))}</span>`; if (/\*\W*$/.test(w)) lit = false; return out; }).join(' '); };
const ANTON = 'font-family:Anton,Inter;font-weight:400;text-transform:uppercase;letter-spacing:-.005em', BRI = "font-family:'Bricolage Grotesque',Inter;font-weight:800;letter-spacing:-.045em";
const box = (at: string, w: number, css: string, html: string, more = '') => `<div data-o="${at}" ${more} style="position:absolute;left:0;top:0;width:${Math.round(w)}px;transform-origin:0 0;${css}">${html}</div>`;
const layer = (css = '', html = '', at = '') => `<div ${at ? `data-l="${at}"` : ''} style="position:absolute;inset:0;${css}">${html}</div>`;
const TICK = '<svg viewBox="0 0 24 24" style="width:60%;height:60%" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.700 4.700L19 7.500"/></svg>', CURSOR = '<svg viewBox="0 0 24 24" style="display:block;width:100%"><path d="M5 2l14 11h-7l-3.500 8z" fill="#fff" stroke="#111" stroke-width="1.500" stroke-linejoin="round"/></svg>';

/** One scene with depth, drawn at rest. `poseDepth` then moves everything. Null for any other scene. */
export function depthHtml(scene: Scene, brand: Brand, f: F, src: (id: string) => string): string | null {
  const d = depthOf(scene.items); if (!d) return null;
  const W = f.w, H = f.h, u = Math.min(W / 1080, H / 1080), wide = W > H * 1.2, key = keyColor(brand.colors), on = onIt(key), dark = blend('#0b0d14', brand.colors.primary, 0.1), glow = strong(key, dark), pics = scene.assets.slice(0, 6), head = scene.headline, name = brand.name;
  const pic = (i: number) => `<img src="${esc(src(pics[i % pics.length]!))}" alt="" style="display:block;width:100%;height:auto">`;
  const photo = (at: string, i: number, w: number, tall: number, edge = 8) => box(at, w, `max-height:${Math.round(tall)}px;overflow:hidden;border-radius:${26 * u}px;background:#fff;border:${edge * u}px solid #fff;box-shadow:0 ${36 * u}px ${80 * u}px rgba(0,0,0,.45)`, pic(i));
  const type = (at: string, text: string, w: number, h: number, most: number, color: string, mark: string, css = '') => { const px = fit(text, { w: w * 0.96, h }, 'anton', most * u, 1.06, true); return box(at, w, `${ANTON};font-size:${px}px;line-height:1.06;color:${color};${css}`, words(text, mark)); };
  let bg = dark, html = '';
  if (d.kind === 'pile') {
    html = `${pics.length ? layer('opacity:.32;overflow:hidden', `<img src="${esc(src(pics[0]!))}" alt="" style="width:100%;height:100%;object-fit:cover">`, 'back') : ''}${layer(`background:linear-gradient(${dark}e6,${dark}99 60%,${dark}cc)`, '', 'shade')}
${type('head', head, W * (wide ? 0.5 : 0.88), H * (wide ? 0.7 : 0.4), 330, '#ffffff', glow)}${pics.map((_, i) => photo(`p${i}`, i, (wide ? W * 0.3 : W * 0.56), H * 0.36)).join('')}`;
  } else if (d.kind === 'search') {
    bg = PAPER; const site = d.parts[0] || name, wBar = Math.min(W * 0.88, 1100 * u), px = Math.min(58 * u, (wBar * 0.62) / Math.max(8, site.length) / 0.56), wPage = Math.min(W * 0.84, 1040 * u), hp = fit(head || name, { w: wPage - 100 * u, h: 250 * u }, 'bricolage', 92 * u, 1.05);
    html = `${box('floor', 4200 * u, `height:${4200 * u}px;background:repeating-linear-gradient(0deg,#d9d5ca 0 ${3 * u}px,transparent ${3 * u}px ${130 * u}px),repeating-linear-gradient(90deg,#d9d5ca 0 ${3 * u}px,transparent ${3 * u}px ${130 * u}px)`, '')}
${box('page', wPage, `height:${(wide ? 560 : 860) * u}px;overflow:hidden;border-radius:${40 * u}px;background:${dark};color:#fff;box-shadow:0 ${60 * u}px ${120 * u}px rgba(40,34,20,.4)`, `<div style="padding:${46 * u}px ${50 * u}px ${36 * u}px"><p style="margin:0;font:700 ${30 * u}px/1.3 Inter;color:${glow}">${esc(head ? name : site)}</p><p style="margin:${8 * u}px 0 0;${BRI};font-size:${hp}px;line-height:1.05">${words(head || name, glow)}</p></div>${pics.length ? `<div style="margin:0 ${50 * u}px;border-radius:${24 * u}px;overflow:hidden">${pic(0)}</div>` : ''}`)}
${box('bar', wBar, `height:${160 * u}px;border-radius:${80 * u}px;background:#fff;color:${INK};box-shadow:0 ${50 * u}px ${100 * u}px rgba(40,34,20,.28);display:flex;align-items:center;gap:${28 * u}px;padding:0 ${28 * u}px 0 ${48 * u}px;box-sizing:border-box`, `<svg viewBox="0 0 24 24" style="flex:none;width:${56 * u}px" fill="none" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg><span data-type="${esc(site)}" style="flex:1;white-space:nowrap;font:700 ${px}px/1.2 Inter;letter-spacing:-.03em"></span><b data-go style="flex:none;width:${104 * u}px;height:${104 * u}px;border-radius:50%;background:${key};color:${on};display:grid;place-items:center"><svg viewBox="0 0 24 24" style="width:48%" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4M5 11l7-7 7 7"/></svg></b>`)}
${d.parts.slice(1, 4).map((p, i) => box(`c${i}`, Math.min(W * 0.8, (bare(p).length * 20 + 80) * u), `border-radius:${46 * u}px;background:#fff;color:${INK};box-shadow:0 ${24 * u}px ${50 * u}px rgba(0,0,0,.3);font:700 ${33 * u}px/${84 * u}px Inter;text-align:center;white-space:nowrap;letter-spacing:-.01em`, esc(bare(p)))).join('')}`;
  } else if (d.kind === 'card') {
    const bold = scene.tone !== 'dark', row0 = bold ? on : '#ffffff'; bg = bold ? key : dark; const said = (/\*([^*]+)\*/.exec(head)?.[1] ?? (bare(head) || name)).slice(0, 28), row = `${esc(said)} `.repeat(Math.max(3, Math.ceil(70 / said.length))), rows = Math.ceil(H / (330 * u)) + 1, wCard = Math.min(W * 0.86, 940 * u), hp = fit(head, { w: wCard - 250 * u, h: 230 * u }, 'bricolage', 84 * u, 1.05);
    html = `${Array.from({ length: rows }, (_, i) => `<div data-row="${i}" style="position:absolute;left:0;top:${(i * 330 - 40) * u}px;white-space:nowrap;${ANTON};font-size:${360 * u}px;line-height:1;${i % 2 ? `color:transparent;-webkit-text-stroke:${4 * u}px ${bold ? row0 : key}` : `color:${bold ? blend(key, row0, row0 === INK ? 0.9 : 0.24) : blend(dark, key, 0.45)}`}">${row}</div>`).join('')}
${pics.length ? photo('pic', 0, wide ? W * 0.5 : W * 0.84, H * (wide ? 0.66 : 0.58), 16) : ''}${head ? box('label', wCard, `border-radius:${44 * u}px;background:${INK};color:#fff;padding:${42 * u}px ${48 * u}px;box-sizing:border-box;display:flex;align-items:center;gap:${34 * u}px;box-shadow:0 ${50 * u}px ${100 * u}px rgba(0,0,0,.45)`, `<p style="flex:1;margin:0;${BRI};font-size:${hp}px;line-height:1.06">${words(head, strong(key, INK))}</p><b data-tick style="flex:none;width:${120 * u}px;height:${120 * u}px;border-radius:50%;background:${key};color:${on};display:grid;place-items:center">${TICK}</b>`) : ''}`;
  } else if (d.kind === 'ring') {
    const list = [...(head ? [head] : []), ...d.parts].slice(0, 6);
    html = `${layer(`background:radial-gradient(90% 60% at 50% 45%,${blend(dark, '#5a6a9a', 0.28)},${dark})`)}${pics.length ? Array.from({ length: 12 }, (_, i) => photo(`r${i}`, i, 430 * u, 330 * u, 6)).join('') : ''}${layer(`z-index:7000;background:radial-gradient(${wide ? '48% 46%' : '78% 27%'} at 50% 50%,${dark}f0 30%,${dark}00)`)}
${list.map((x, i) => type(`t${i}`, bare(x), W * 0.92, H * (wide ? 0.5 : 0.34), 330, i === list.length - 1 ? glow : '#ffffff', glow, 'text-align:center')).join('')}`;
  } else if (d.kind === 'say') {
    const [how = '', big = '', who = ''] = d.parts, light = scene.tone === 'light'; bg = light ? PAPER : scene.tone === 'bold' ? key : dark; const ink = light ? INK : scene.tone === 'bold' ? on : '#ffffff', mark = scene.tone === 'bold' ? on : strong(key, bg), w = W * (wide ? 0.6 : 0.8);
    html = `${pics.length ? [0, 1, 2, 3].map((i) => photo(`f${i}`, i, 560 * u, 420 * u, 6)).join('') : ''}${pics.length ? layer(`background:${bg};opacity:${scene.tone === 'bold' ? 0.62 : 0.45};z-index:7000`) : ''}
${big ? box('big', w, `${ANTON};font-size:${fit(big, { w: w * 0.96, h: H * 0.3 }, 'anton', (how === 'versus' ? 190 : 520) * u, 1.04, true)}px;line-height:1.04;color:${how === 'versus' ? ink : mark}`, how === 'versus' ? `<span data-line style="position:relative;display:inline-block;opacity:.55">${esc(big)}<i data-strike style="position:absolute;left:-2%;top:46%;width:104%;height:.11em;background:${mark};transform-origin:0 50%"></i></span>` : `<span data-line style="display:inline-block">${esc(big)}</span>`) : ''}${how === 'quote' ? box('big', w, `${ANTON};font-size:${420 * u}px;line-height:.7;height:${190 * u}px;color:${mark}`, '“') : ''}
${type('head', head, w, H * (big || how === 'quote' ? 0.36 : 0.56), how === 'quote' ? 170 : big ? 190 : 300, ink, mark, how === 'quote' ? `${BRI};text-transform:none` : '')}${who ? box('who', w, `font:700 ${44 * u}px/1.3 Inter;color:${ink}`, esc(who)) : ''}`;
  } else {
    bg = key; const site = scene.sub, np = fit(name, { w: W * 0.88, h: 330 * u }, 'bricolage', 190 * u, 1.02), call = bare(head) || site || name, bp = fit(call, { w: Math.min(W * 0.72, 760 * u), h: 70 * u }, 'inter', 56 * u, 1.1), tile = 190 * u;
    html = `${brand.logo ? '' : Array.from({ length: 6 }, (_, i) => box(`g${i}`, tile, `height:${tile}px;overflow:hidden;border-radius:${50 * u}px;background:${i === 3 ? INK : blend('#ffffff', key, i * 0.05)};box-shadow:0 ${26 * u}px ${50 * u}px rgba(0,0,0,.25)`, i === 3 ? `<div style="display:grid;place-items:center;height:100%;${BRI};font-size:${130 * u}px;line-height:1;color:${strong(key, INK)}">${esc([...name][0]!.toUpperCase())}</div>` : pics.length ? `<img src="${esc(src(pics[(i > 3 ? i - 1 : i) % pics.length]!))}" alt="" style="width:100%;height:100%;object-fit:cover">` : '')).join('')}
${brand.logo ? `${pics.slice(0, 6).map((_, i) => photo(`g${i}`, i, 300 * u, 260 * u, 6)).join('')}${box('logo', 560 * u, `height:${300 * u}px;border-radius:${60 * u}px;background:${scene.tone === 'light' ? '#ffffff' : INK};display:grid;place-items:center;box-shadow:0 ${40 * u}px ${80 * u}px rgba(0,0,0,.35)`, `<img src="${esc(src(brand.logo))}" alt="" style="max-width:${440 * u}px;max-height:${190 * u}px;object-fit:contain">`)}` : ''}
${box('name', W * 0.92, `${BRI};font-size:${np}px;line-height:1.02;color:${on};text-align:center`, name.split(/\s+/).map((w) => `<span data-line style="display:inline-block;white-space:nowrap">${[...w].map((c) => `<span data-c style="display:inline-block">${esc(c)}</span>`).join('')}</span>`).join(' '))}
${call !== name ? box('btn', Math.min(W * 0.84, 860 * u), `height:${150 * u}px;border-radius:${75 * u}px;background:${on === INK ? INK : '#ffffff'};color:${on === INK ? '#fff' : INK};display:grid;place-items:center;font:700 ${bp}px/1.1 Inter;letter-spacing:-.02em;text-align:center;box-shadow:0 ${26 * u}px ${54 * u}px rgba(0,0,0,.25)`, esc(call)) + box('cur', 100 * u, '', CURSOR) : ''}${site && site !== call ? box('site', W * 0.9, `font:700 ${42 * u}px/1.3 Inter;color:${on};text-align:center`, esc(site)) : ''}`;
  }
  return `<div class="st dp" data-depth="${d.kind}" data-how="${esc(d.parts[0] ?? '')}" data-tone="${scene.tone}" data-u="${u}" style="width:${W}px;height:${H}px;background:${bg}">${html}${layer('background:radial-gradient(75% 60% at 50% 48%,transparent 62%,rgba(0,0,0,.15));z-index:9000')}${layer('background:#fff;opacity:0;z-index:9001', '', 'flash')}</div>`;
}
/** Everything in these scenes is placed by hand, so the usual boxes must not clip or wrap it. */
export const DEPTH_CSS = '.dp [data-o]{backface-visibility:visible;margin:0;box-sizing:border-box}.dp p{margin:0}';

/** The size was chosen from average letter widths. A % or an M is wider, so words that still stick out are made smaller. */
export function fitDepth(root: ParentNode) {
  for (const e of root.querySelectorAll<HTMLElement>('[data-depth] [data-o]')) {
    const parts = e.querySelectorAll<HTMLElement>('[data-w],[data-line]'); if (!parts.length || !e.style.fontSize) continue;
    e.dataset.px ??= e.style.fontSize; e.style.fontSize = e.dataset.px;
    const widest = Math.max(...[...parts].map((x) => x.offsetWidth)); if (widest > e.offsetWidth) e.style.fontSize = `${Math.floor((parseFloat(e.dataset.px) * e.offsetWidth * 0.98) / widest)}px`;
  }
}
/** Moves the camera and everything in front of it. */
export function poseDepth(root: ParentNode, at: number, total: number) {
  const st = root.querySelector<HTMLElement>('[data-depth]'); if (!st) return;
  // Asked for the whole scene as one picture, it shows the moment before it leaves.
  const T = total, t = at >= T - 0.001 ? Math.max(0, T - 0.62) : at, kind = st.dataset.depth!, W = st.offsetWidth, H = st.offsetHeight, u = Number(st.dataset.u), wide = W > H * 1.2, y = H / 1920;
  const cl = (x: number) => Math.max(0, Math.min(1, x)), p = (a: number, b: number) => cl((t - a) / (b - a)), o4 = (x: number) => 1 - (1 - x) ** 4, i3 = (x: number) => x ** 3, io = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), bk = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2, mix = (a: number, b: number, k: number) => a + (b - a) * k, shake = (a: number, n: number) => (t < a ? 0 : Math.sin((t - a) * 70) * n * Math.exp(-(t - a) * 11));
  const get = (n: string) => st.querySelector<HTMLElement>(`[data-o="${n}"]`), all = (n: string) => [...st.querySelectorAll<HTMLElement>(`[data-o^="${n}"]`)].filter((e) => /^\D+\d+$/.test(e.dataset.o!)), lay = (n: string) => st.querySelector<HTMLElement>(`[data-l="${n}"]`);
  type Pose = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number; o?: number; dim?: number };
  let cam = new DOMMatrix(); const eye = 1500 * u;
  /** Puts the middle of something at a point in space, measured from the middle of the frame. */
  const put = (e: HTMLElement | null, q: Pose, py = 0.5) => {
    if (!e) return; const w = e.offsetWidth, h = e.offsetHeight, m = new DOMMatrix(); m.m34 = -1 / eye;
    const world = cam.multiply(new DOMMatrix().translate(q.x ?? 0, q.y ?? 0, q.z ?? 0).rotate(q.rx ?? 0, q.ry ?? 0, q.rz ?? 0).scale(Math.max(0.001, q.s ?? 1))), z = world.transformPoint(new DOMPoint(0, 0, 0)).z;
    e.style.transform = new DOMMatrix().translate(W / 2, H / 2).multiply(m).multiply(world).translate(-w / 2, -h * py).toString(); e.style.zIndex = String(Math.round(4000 + z)); e.style.opacity = String(z > eye * 0.92 ? 0 : (q.o ?? 1)); e.style.filter = q.dim !== undefined ? `brightness(${q.dim.toFixed(2)})` : '';
  };
  const slam = (e: HTMLElement | null, from: number, gap: number) => e?.querySelectorAll<HTMLElement>('[data-w]').forEach((w, i) => { const v = o4(cl((t - from - i * gap) / 0.3)); w.style.opacity = String(cl((t - from - i * gap) / 0.06)); w.style.transform = `translateY(${(1 - v) * 40}%) scale(${mix(1.7, 1, v)}) rotate(${(1 - v) * (i % 2 ? 7 : -7)}deg)`; });
  const count = (e: HTMLElement | null) => Math.max(1, e?.querySelectorAll('[data-w]').length ?? 1);
  let flash = 0;
  if (kind === 'pile') {
    const cards = all('p'), land = landings(cards.length, T), out = i3(p(T - 0.5, T - 0.02)), hit = land.reduce((n, a) => n + shake(a, 9 * u), 0), head = get('head');
    lay('back')?.style.setProperty('transform', `translate(${hit}px,0) scale(${1.08 + 0.12 * cl(t / T) + out * 0.3})`); if (lay('shade')) lay('shade')!.style.opacity = String(mix(1, 1.3, out));
    slam(head, 0.04, Math.min(0.12, 0.7 / count(head)));
    put(head, { x: (wide ? -W * 0.21 : 0) + hit * 1.4, y: mix(wide ? 0 : -H * 0.255, 0, out), z: mix(-60, 20, t / T) * u, s: 1 - out * 0.98, rz: out * -40 });
    /** A shorter frame leaves less room under the headline. */ const room = wide ? 1 : cl((H / W - 1) / 0.7);
    const big = (e: HTMLElement) => { const m = e.querySelector('img'), wideOne = (m?.naturalWidth ?? 1) / (m?.naturalHeight || 1) > 1.3; return wide ? 0.95 : (wideOne ? 1.35 : 1) * (cards.length < 3 ? 1.15 : 1) * mix(0.62, 1, room); };
    const spots: [number, number, number, number, number][] = wide ? [[0.19, -0.2, -16, 7, 40], [0.38, 0.16, -22, -8, 120], [0.12, 0.27, 14, -5, 210], [0.36, -0.29, -12, 9, 60], [0.26, 0.05, 10, 4, 280], [0.05, -0.33, 12, -8, 30]] : cards.length < 3 ? [[0.08, 0.07, -16, 6, -40], [-0.07, 0.3, 16, -7, 130]] : [[0.2, 0.06, -20, 8, -90], [-0.23, 0.17, 20, -8, 40], [0.2, 0.31, -16, 6, 150], [-0.2, 0.39, 14, -9, 230], [0.05, 0.22, -8, 5, 300], [0.27, 0.42, -18, 10, 320]];
    /** Pictures start below the last line of the headline, never on it. */ const under = wide ? -1 : -0.255 + (head?.offsetHeight ?? 0) / 2 / H + 0.025;
    cards.forEach((e, i) => { const [sx, sy, ry, rz, z] = spots[i]!, x = sx + (wide ? 0.07 : 0), yy = Math.max(sy + mix(0.15, 0, room) * (sy < 0.3 ? 1 : 0.3), under + (e.offsetHeight * big(e)) / 2 / H), v = t - land[i]!, k = o4(cl(v / 0.42)); put(e, { x: mix(mix((x > 0 ? 1.3 : -1.3) * W, x * W + Math.sin(t * 1.3 + i) * 9 * u, k), 0, out), y: mix(mix((yy + 0.2) * H, yy * H + Math.cos(t * 1.1 + i * 2) * 10 * u, k), 0, out), z: mix(mix(1000, z, k) * u, -200 * u, out), ry: ry * mix(4, 1, k) + out * 240, rz: rz * mix(3, 1, k) + out * 200, s: big(e) * (1 - out * 0.97), o: v < 0 ? 0 : cl(v / 0.08) }); });
    flash = p(T - 0.12, T);
  } else if (kind === 'search') {
    const typed = st.querySelector<HTMLElement>('[data-type]')!, q = typed.dataset.type!, go = Math.min(1.75, 0.45 + q.length * 0.06), n = Math.floor(p(0.4, go) * q.length), enter = go + 0.15, open = p(enter, enter + 0.55), dolly = io(p(enter + 0.5, T - 0.4)), whip = i3(p(T - 0.32, T)); flash = 1 - p(0, 0.22);
    typed.innerHTML = ''; typed.append(q.slice(0, n)); if (t < enter && (n < q.length || Math.floor(t * 4) % 2)) { const c = document.createElement('i'); c.style.cssText = `display:inline-block;width:${5 * u}px;height:1em;margin-left:${6 * u}px;vertical-align:-.12em;background:currentColor`; typed.append(c); }
    const up = o4(p(enter, enter + 0.6)), turn = io(p(0, enter + 0.6));
    cam = new DOMMatrix().translate(-whip * W * 2.4, mix(40, 0, up) * u, mix(mix(-60, 90, o4(p(0, 1.5))), 170, dolly) * u).rotate(mix(mix(34, 14, o4(p(0, 2))), 5, dolly), 0, 0).rotate(0, mix(mix(-34, 12, turn), -5, dolly), 0).rotate(0, 0, mix(mix(7, -3, turn), 0, dolly));
    put(get('floor'), { z: -420 * u }); if (get('floor')) get('floor')!.style.zIndex = '1';
    const top = wide ? -0.31 * H : -0.29 * H; put(get('bar'), { y: mix(0, top, up), z: (90 + shake(enter, 30)) * u, s: bk(p(0, 0.45)) });
    const b = st.querySelector<HTMLElement>('[data-go]')!; b.style.transform = `scale(${1 - 0.22 * Math.max(0, 1 - Math.abs(t - enter) / 0.12)})`;
    put(get('page'), { y: top + 120 * u, z: 30 * u, rx: (1 - bk(open)) * -96, o: t < enter + 0.02 ? 0 : 1 }, 0);
    const chips: [number, number, number, number][] = [[-0.14, 0.3, -4, 150], [0.12, 0.37, 3, 210], [-0.05, 0.44, -2, 180]]; all('c').forEach((e, i) => { const [x, yy, r, z] = chips[i]!, a = enter + 0.55 + i * 0.25, v = o4(p(a, a + 0.45)); put(e, { x: x * W, y: mix(yy + 0.35, yy, v) * H, z: mix(800, z, v) * u, rz: mix(24, r, v), o: cl(v * 3) }); });
  } else if (kind === 'card') {
    const into = 1 - o4(p(0, 0.38)), pop = Math.min(0.75, T * 0.35), out = i3(p(T - 0.32, T)), done = p(pop, pop + 0.35), dir = st.dataset.tone === 'dark' ? 1 : -1;
    st.querySelectorAll<HTMLElement>('[data-row]').forEach((e, i) => { e.style.transform = `translateX(${((i % 2 ? -900 : -160) + (i % 2 ? 1 : -1) * t * 110 + into * (i % 2 ? -1 : 1) * 1600) * u}px)`; });
    const label = get('label'), pi = get('pic')?.querySelector('img'), wideOne = !wide && (pi?.naturalWidth ?? 1) / (pi?.naturalHeight || 1) > 1.25;
    put(get('pic'), { x: -dir * into * W * 1.2 + shake(pop, 10 * u) + (wide ? -W * 0.14 : 0), y: (wide ? -0.02 : label ? -0.13 : 0) * H + out * H * 1.1, z: mix(0, 90, t / T) * u, ry: mix(-dir * 20, dir * 7, o4(p(0, 0.9))) + Math.sin(t * 1.2) * 2, rz: into * 12 - 2.5 * o4(done), s: (wideOne ? 1.22 : 1) + 0.03 * bk(done) });
    const v = bk(p(pop + 0.15, pop + 0.6)); put(label, { x: wide ? W * 0.17 : 0, y: (wide ? 0.27 : 0.29) * H + (1 - v) * H * 0.4 + out * H * 0.6, z: 170 * u, rx: (1 - v) * 60, ry: mix(-14, 7, p(pop, T)), rz: -3, o: cl((t - pop - 0.15) / 0.06) });
    const tick = st.querySelector<HTMLElement>('[data-tick]'); if (tick) tick.style.transform = `scale(${bk(p(pop + 0.45, pop + 0.75)) * (t < pop + 0.45 ? 0 : 1)})`; flash = t >= pop ? 0.55 * (1 - p(pop, pop + 0.12)) : 0;
  } else if (kind === 'ring') {
    const into = o4(p(0, 0.6)), out = i3(p(T - 0.45, T)), R = mix(1900, wide ? 1050 : 720, into) * (1 - out) * u; cam = new DOMMatrix().translate(0, 0, mix(-900, wide ? -420 : -420, into) * u).rotate(mix(26, -7, into), 0, 0).rotate(0, 0, mix(-14, 5, t / T));
    all('r').forEach((e, i) => { const l = i % 3, a = (Math.floor(i / 3) * 90 + l * 40 + t * (l === 1 ? -70 : 70) - out * 260) * (Math.PI / 180), f = (Math.cos(a) + 1) / 2; put(e, { x: Math.sin(a) * R, y: (l - 1) * (wide ? 0.42 : 0.36) * H * (1 - out), z: Math.cos(a) * R, ry: (a * 180) / Math.PI, s: 1.15 * (1 - out * 0.9), dim: mix(0.32, 0.85, f) }); });
    cam = new DOMMatrix(); const list = all('t'), when = turns(list.length, T); list.forEach((e, i) => { const a = when[i]!, last = i === list.length - 1, live = t >= a && (last || t < when[i + 1]!), v = o4(p(a, a + 0.22)); put(e, { z: 40 * u, s: mix(1.55, 1, v) * (1 + 0.04 * (t - a)) * (1 - out), rz: last ? -4 : 0, o: live ? cl((t - a) / 0.05 + 0.2) : 0 }); e.style.zIndex = '8000'; });
    flash = Math.max(0.45 * (1 - p(0, 0.15)), p(T - 0.1, T));
  } else if (kind === 'say') {
    const how = st.dataset.how, out = i3(p(T - 0.3, T)), head = get('head'), big = get('big'), who = get('who'), hh = head?.offsetHeight ?? 0, hb = big?.offsetHeight ?? 0, hw = who ? who.offsetHeight + 40 * u : 0, gap = big ? 40 * u : 0, all3 = hb + gap + hh + hw, top = -all3 / 2, lead = big ? (how === 'versus' ? 0.75 : 0.3) : 0.04;
    cam = new DOMMatrix().translate(0, 0, mix(-160, 60, o4(p(0, 0.7))) * u + out * 1300 * u).rotate(0, mix(-9, 5, io(cl(t / T))), 0).rotate(mix(5, -2, cl(t / T)), 0, 0);
    const sides: [number, number, number][] = [[-0.42, -0.36, -500], [0.44, -0.24, -330], [-0.4, 0.33, -260], [0.4, 0.4, -420]]; all('f').forEach((e, i) => { const [x, yy, z] = sides[i]!, v = o4(p(i * 0.08, 0.6 + i * 0.08)); put(e, { x: x * W * mix(2, 1.2, v), y: yy * H * 1.15 - t * 26 * u, z: z * u, ry: x > 0 ? -24 : 24, rz: x * 14, o: v }); });
    if (big) { const v = o4(p(0, 0.3)); put(big, { y: top + hb / 2, z: 40 * u, s: mix(1.8, 1, v), o: cl(t / 0.06) }); } const strike = st.querySelector<HTMLElement>('[data-strike]'); if (strike) strike.style.transform = `scaleX(${o4(p(0.4, 0.7))})`;
    slam(head, lead, Math.min(0.13, Math.max(0.05, (T - 1.5) / count(head)))); put(head, { y: top + hb + gap + hh / 2, z: 80 * u }); if (who) put(who, { y: top + hb + gap + hh + hw / 2, z: 60 * u, o: p(T * 0.4, T * 0.4 + 0.3) });
    [big, head, who].forEach((e) => { if (e) e.style.zIndex = '8000'; }); flash = 0.35 * (1 - p(0, 0.12));
  } else {
    flash = 1 - p(0, 0.2); const logo = get('logo'), name = get('name'), btn = get('btn'), site = get('site'), hl = logo ? logo.offsetHeight : (wide ? 190 : 420) * u, hn = name!.offsetHeight, gap = 70 * u, hb = btn ? btn.offsetHeight + gap : 0, hs = site ? site.offsetHeight + 44 * u : 0, sum = hl + gap + hn + hb + hs, k = Math.min(1, (H * 0.86) / sum); let top = (-sum / 2) * k;
    cam = new DOMMatrix().scale(k * (1 + 0.025 * cl(t / T))); top /= k;
    all('g').forEach((e, i) => { const v = bk(p(i * 0.05, 0.6 + i * 0.05)), c = i % 3, r = i > 2 ? 1 : 0; if (logo) { const g = i3(p(0.2 + i * 0.04, 0.62 + i * 0.04)), a = i * 60 * (Math.PI / 180); put(e, { x: Math.sin(a) * W * 0.6 * (1 - g), y: top + hl / 2 + Math.cos(a) * H * 0.42 * (1 - g), z: mix(500, 0, g) * u, rz: (1 - g) * (i % 2 ? 50 : -50), s: 1 - g * 0.96, o: 1 - p(0.6 + i * 0.04, 0.66 + i * 0.04) }); } else put(e, { x: (wide ? i - 2.5 : c - 1) * 215 * u * mix(3, 1, v), y: mix(0, top + (wide ? hl / 2 : 95 * u + r * 215 * u), v), z: mix(900, 0, o4(p(0, 0.6))) * u, rz: (1 - v) * (i % 2 ? 200 : -200), ry: (1 - v) * 180, s: 1 + 0.05 * Math.max(0, 1 - Math.abs(t - 1.5) / 0.15) }); });
    if (logo) { const v = bk(p(0.55, 0.95)); put(logo, { y: top + hl / 2, z: 40 * u, s: v, rz: (1 - v) * -20, o: cl((t - 0.55) / 0.05) }); }
    top += hl + gap; put(name, { y: top + hn / 2, z: 20 * u }); name!.querySelectorAll<HTMLElement>('[data-c]').forEach((c, i) => { const g = Math.min(0.035, 0.6 / name!.querySelectorAll('[data-c]').length), v = bk(p(0.5 + i * g, 0.95 + i * g)); c.style.opacity = String(cl((t - 0.5 - i * g) / 0.08)); c.style.transform = `translateY(${(1 - v) * 90}%) rotate(${(1 - v) * 18}deg)`; });
    top += hn; if (btn) { const v = bk(p(1.05, 1.45)), press = Math.max(0, 1 - Math.abs(t - 2) / 0.13), m = io(p(1.4, 1.95)), by = top + gap + btn.offsetHeight / 2; put(btn, { y: by + (1 - v) * 160 * u, z: 20 * u, s: 1 - 0.09 * press, o: cl((t - 1.05) / 0.08) }); const cur = get('cur'); put(cur, { x: btn.offsetWidth * 0.36 + (1 - m) * 330 * u, y: by + 50 * u + (1 - m) * 520 * u, z: 60 * u, s: 1 - 0.16 * press, o: cl((t - 1.4) / 0.1) }); top += hb; }
    if (site) put(site, { y: top + 44 * u + site.offsetHeight / 2, z: 20 * u, o: p(1.3, 1.7) });
  }
  const white = lay('flash'); if (white) white.style.opacity = String(flash);
}
