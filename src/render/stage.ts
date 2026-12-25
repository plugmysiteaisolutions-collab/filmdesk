import type { Format } from '../core/formats.ts';
import type { Brand, Scene } from '../core/schema.ts';

/**
 * Draws a scene as plain HTML at the format's real pixel size. The app's preview, the motion renderer and the
 * textures on the 3D props all come from here, so what the owner sees is what gets rendered.
 */
export type Src = (assetId: string) => string;
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const lum = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
export const blend = (a: string, b: string, k: number) => { const y = rgb(b); return `#${rgb(a).map((v, i) => Math.round(v + (y[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`; };
const on = (bg: string, c: Brand['colors']) => (contrast(bg, '#ffffff') >= contrast(bg, c.ink) ? '#ffffff' : c.ink);

export function palette(brand: Brand, tone: Scene['tone']) {
  const c = brand.colors, bg = tone === 'light' ? c.paper : tone === 'bold' ? c.accent : lum(c.primary) < 0.18 ? blend(c.primary, '#000000', 0.35) : c.ink;
  const text = on(bg, c), mark = [c.accent, c.primary, blend(c.accent, '#ffffff', 0.45), blend(c.primary, '#000000', 0.5)].find((x) => contrast(x, bg) >= 3 && contrast(x, text) >= 1.25) ?? text;
  return { bg, text, mark, soft: text === '#ffffff' ? 'rgba(255,255,255,.82)' : blend(text, bg, 0.22) };
}

const FONT: Record<Brand['font'], string> = { outfit: "800 1em 'Outfit'", anton: "400 1em 'Anton'", montserrat: "800 1em 'Montserrat'", inter: "700 1em 'Inter'" };
export const STAGE_CSS = `.st{position:relative;overflow:hidden;font-family:'Inter',sans-serif;font-weight:500;line-height:1.35}.st *{box-sizing:border-box}.st .bg,.st .bg>*{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.st .hl{margin:0;line-height:1.02;letter-spacing:-.022em;text-wrap:balance}.st .hl .w{display:inline-block;overflow:hidden;vertical-align:top;padding:.04em .05em .16em;margin:-.04em -.05em -.16em}.st .hl .w span{display:inline-block}.st .tx{position:absolute;display:flex;flex-direction:column;gap:.35em}.st .sb{margin:0;line-height:1.25}
.st .pc{position:absolute;left:0;top:0;transform-origin:50% 50%;transform-style:preserve-3d}.st .art{position:absolute;perspective:2200px}
.p{position:relative;overflow:hidden;width:100%;height:100%;font-family:'Inter',sans-serif;font-weight:500;line-height:1.35}.p *{box-sizing:border-box}.p h1,.p h2,.p p{margin:0}.p img{width:100%;height:100%;object-fit:cover;display:block}.p .fx{display:flex;justify-content:space-between;gap:20px}.p .col{display:flex;flex-direction:column;height:100%}`;

export type Piece = { name: string; w: number; h: number; html: string; bg: string };
const ICONS: Array<[RegExp, string]> = [
  [/plumb|drain|leak|water|pool/i, 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'], [/heat|cool|hvac|ac\b|air|furnace/i, 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9'], [/clean|wash|laundr/i, 'M14 3l-4 8M7 11h7l3 10H4zM9 21v-4M13 21v-4'],
  [/hair|cut|color|salon|beaut|nail|barber|style/i, 'M6 4l12 14M18 4L6 18M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'], [/food|menu|dinner|lunch|cater|restaurant|kitchen|chef|breakfast/i, 'M6 3v18M3 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4'],
  [/car|auto|tire|brake|oil|vehicle|detail/i, 'M3 16v-4l3-6h12l3 6v4M3 16h18M3 12h18M6 16v3M18 16v3'], [/garden|lawn|tree|landscap|plant|flower/i, 'M12 21v-9M12 12c0-5 3-8 8-8 0 5-3 8-8 8zM12 15c0-4-3-6-8-6 0 4 3 6 8 6z'],
  [/home|house|roof|real estate|kitchen|bath|remodel|build/i, 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6'], [/dent|teeth|smile|whiten/i, 'M12 6c-2-2-7-2-7 3 0 4 2 5 2 9s3 4 3 0 1-4 2-4 2 0 2 4 3 4 3 0 2-5 2-9c0-5-5-5-7-3z'], [/health|medical|care|clinic|therap|vet/i, 'M12 4v16M4 12h16'],
  [/book|appoint|schedul|event|plan/i, 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5'], [/pay|price|card|account|tax|invoice|loan|finance/i, 'M3 6h18v12H3zM3 10h18M7 15h4'], [/web|site|online|app|software|seo/i, 'M3 5h18v14H3zM3 9h18M6 7h.01M9 7h.01'], [/video|photo|film|camera|reel/i, 'M3 7h12v10H3zM15 11l6-3v8l-6-3'],
  [/class|train|teach|course|fit|gym|coach|lesson/i, 'M2 9l10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6'], [/shop|retail|gift|cloth|product|deliver|market/i, 'M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2'], [/repair|install|service|mainten|fix|electric/i, 'M14 6a4 4 0 0 1 5-2l-3 3 1 2 2 1 3-3a4 4 0 0 1-6 5l-8 8-3-3 8-8a4 4 0 0 1 1-3z'],
];
const svg = (d: string, size: number, w = 1.7) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const icon = (t: string, size: number) => svg(ICONS.find(([re]) => re.test(t))?.[1] ?? 'M5 13l5 5L20 7', size);
const size = (s: string, steps: Array<[number, number]>, last: number) => steps.find(([n]) => s.length <= n)?.[1] ?? last;

/** The faces of the props in a scene, in the brand's own colors. */
export function pieces(scene: Scene, brand: Brand, src: Src): Piece[] {
  const c = brand.colors, H = (px: number) => `font:${FONT[brand.font].replace('1em', `${px}px`)};letter-spacing:-.02em;line-height:1.04`, name = esc(brand.name), items = scene.items;
  const p = (n: string, w: number, h: number, bg: string, style: string, html: string): Piece => ({ name: n, w, h, bg, html: `<div class="p" style="background:${bg};${style}">${html}</div>` });
  const picture = (n: string, w: number, h: number, id: string): Piece => ({ name: n, w, h, bg: '#000000', html: `<div class="p"><img src="${esc(src(id))}" alt=""></div>` });
  const dark = lum(c.primary) < 0.18 ? blend(c.primary, '#000000', 0.55) : blend(c.ink, '#000000', 0.2), btn = `background:${c.primary};color:${on(c.primary, c)}`;
  const paper = (n: string, title: string, stamp: string, lines: string[]) => p(n, 600, 776, '#fbfaf6', 'color:#23262b;padding:46px', `<h1 style="${H(46)}">${title}</h1><div style="margin-top:44px">${lines.map((l) => `<div class="fx" style="padding:15px 4px;border-bottom:2px solid #d5d3cb;font-size:20px"><span>${esc(l)}</span><i style="width:74px;height:14px;background:#d9d6cc;margin-top:7px"></i></div>`).join('')}</div><div style="position:absolute;right:44px;bottom:96px;border:7px solid #c4271b;color:#c4271b;${H(52)};padding:10px 24px;transform:rotate(-13deg);border-radius:10px">${stamp}</div>`);
  const lock = () => p('lock', 390, 844, '#0b1512', 'color:#fff;text-align:center;padding-top:96px', `<div style="font:700 92px/1 Inter;letter-spacing:-4px">11:04</div><div style="height:150px"></div>${(scene.visual === 'desk' && items.length ? items : ['Missed call', 'New message: are you still coming?', 'Reminder: follow up']).slice(0, 3).map((t, i) => `<div style="margin:16px 14px 0;background:rgba(255,255,255,.18);border-radius:22px;padding:17px;text-align:left;font-size:18px;line-height:1.35;display:flex;gap:10px"><span style="flex:1">${esc(t)}</span><span style="opacity:.75">${['now', '9m', '1h'][i]}</span></div>`).join('')}`);
  const services = brand.what.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);

  switch (scene.visual) {
    case 'desk': return [paper('doc1', 'Invoice', 'OVERDUE', ['Job completed', 'Parts', 'Labor']), paper('doc2', 'Invoice', 'UNPAID', ['Service visit', 'Materials']), paper('doc3', 'Statement', 'OVERDUE', ['Balance', 'Late fee']), lock()];
    case 'clutter': { const n = items.length ? items : ['Call back', 'Send quote', 'Find password', 'Order parts']; return [paper('doc1', 'Invoice', 'OVERDUE', ['Job completed', 'Parts', 'Labor']), paper('doc2', 'Quote', 'EXPIRED', ['Materials', 'Labor']), p('note', 500, 700, '#f6f1e2', `background:repeating-linear-gradient(#f6f1e2 0 58px,#b9c7d6 58px 60px);color:#1c2f6b;font:700 46px/60px Caveat;padding:58px 34px`, n.slice(0, 9).map((t) => esc(t.slice(0, 24))).join('<br>')), p('signin', 300, 400, '#1b2430', 'color:#fff;padding:58px 26px', `<h2 style="${H(36)}">Signed out</h2><p style="font-size:20px;opacity:.85;margin:14px 0 26px">Enter your password</p><div style="border:2px solid #9aa7b8;border-radius:12px;padding:12px 16px;font-size:20px">Password</div><p style="color:#ffa79a;font-weight:700;font-size:18px;margin-top:14px">2 tries left</p>`), lock()]; }
    case 'search': { const q = items[0] ?? 'help near me', field = (px: number) => `<div style="display:flex;gap:${px / 2}px;align-items:center;font-weight:700;font-size:${px}px;line-height:1.15">${svg('M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l5 5', px * 1.5, 2.4)}<span>${esc(q)}</span></div>`;
      return [p('search', 390, 844, '#ffffff', 'color:#101418;padding:84px 22px 0', `<div style="border:2px solid #8b949b;border-radius:99px;padding:12px 18px">${field(17)}</div>${[1, 2, 3, 4].map(() => `<div style="margin-top:30px"><i style="display:block;width:62%;height:20px;border-radius:9px;background:#c3cbd1"></i><i style="display:block;height:13px;margin-top:12px;border-radius:9px;background:#e5e9ec"></i><i style="display:block;width:84%;height:13px;margin-top:9px;border-radius:9px;background:#e5e9ec"></i></div>`).join('')}`), p('query', 900, 230, c.accent, `color:${on(c.accent, c)};padding:20px 56px;display:grid;align-items:center`, field(size(q, [[18, 66], [28, 54]], 42)))]; }
    case 'tiles': return items.map((t, i) => { const bg = [c.primary, '#ffffff', c.accent, c.ink, '#ffffff'][i % 5]!; return p(`tile${i}`, 360, 360, bg, `color:${on(bg, c)};padding:34px`, `<div class="col" style="justify-content:space-between">${icon(t, 120)}<div style="${H(size(t, [[10, 46], [18, 40], [28, 33]], 27))};overflow-wrap:anywhere">${esc(t)}</div></div>`); });
    case 'website': return [scene.assets[0] ? picture('site', 1280, 800, scene.assets[0]) : p('site', 1280, 800, c.paper, `color:${on(c.paper, c)}`, `<div class="fx" style="padding:30px 60px;align-items:center"><b style="${H(34)}">${name}</b><span style="${btn};border-radius:12px;padding:14px 26px;font-weight:700;font-size:20px">${esc((brand.action || 'Get in touch').slice(0, 26))}</span></div><div style="display:grid;grid-template-columns:1.1fr 1fr;gap:50px;padding:50px 60px;align-items:center"><div><h1 style="${H(66)}">${esc((services[0] || brand.name).slice(0, 40))}${brand.location ? ` in ${esc(brand.location.split(',')[0]!)}` : ''}</h1><p style="font-size:25px;margin:26px 0 34px">${esc((brand.offer || brand.what).slice(0, 110))}</p><span style="${btn};border-radius:14px;padding:20px 34px;font-weight:700;font-size:24px;display:inline-block">${esc((brand.action || 'Get in touch').slice(0, 26))}</span></div><div style="height:430px;border-radius:26px;background:${c.primary};color:${on(c.primary, c)};display:grid;place-items:center">${icon(brand.what, 210)}</div></div><div style="display:flex;gap:22px;padding:0 60px">${services.slice(0, 3).map((s) => `<div style="flex:1;background:#fff;color:${on('#ffffff', c)};border-radius:18px;padding:24px;font-weight:700;font-size:24px">${esc(s.slice(0, 26))}</div>`).join('')}</div>`)];
    case 'phones': return [0, 1, 2].map((i) => { const a = scene.assets[i], bg = [c.primary, c.paper, c.accent][i]!, t = items[i] ?? services[i] ?? [brand.name, brand.offer || 'See our work', brand.action || 'Get in touch'][i]!; return a ? picture(`screen${i}`, 390, 844, a) : p(`screen${i}`, 390, 844, bg, `color:${on(bg, c)};padding:90px 30px 50px`, `<div class="col" style="justify-content:space-between"><b style="font-size:24px">${name}</b><div>${icon(t, 130)}<h1 style="${H(size(t, [[12, 62], [26, 50]], 40))};margin-top:26px;overflow-wrap:anywhere">${esc(t)}</h1></div><span style="font-weight:700;font-size:22px">${esc((brand.action || '').slice(0, 40))}</span></div>`); });
    case 'payment': return [p('paid', 300, 400, dark, 'color:#fff;text-align:center;padding-top:60px', `<div style="width:112px;height:112px;border-radius:99px;background:${c.accent};color:${on(c.accent, c)};margin:auto;display:grid;place-items:center">${svg('M5 13l5 5L20 7', 78, 2.6)}</div><h1 style="${H(42)};margin-top:22px">Paid</h1><p style="font-weight:700;font-size:30px;margin-top:6px">${esc(items[0] ?? '')}</p>`), p('tap', 300, 400, dark, 'color:#fff;text-align:center;padding-top:70px', `${svg('M8 8a6 6 0 0 1 0 8M12 5.500a10 10 0 0 1 0 13M16 3a14 14 0 0 1 0 18', 110)}<h1 style="${H(36)};margin-top:20px">Tap to pay</h1><p style="font-weight:700;font-size:30px;margin-top:6px">${esc(items[0] ?? '')}</p>`), p('bank', 600, 378, c.primary, `color:${on(c.primary, c)};padding:36px`, `<div class="col" style="justify-content:space-between"><b style="${H(38)}">${name}</b><div style="width:80px;height:60px;border-radius:10px;background:#e3bd62"></div><span style="font-size:30px;letter-spacing:.18em">••••  ••••  ••••</span></div>`)];
    case 'chat': { const m = items.length ? items : ['Hi, do you have time this week?', 'Yes. Which day suits you?']; const bub = (i: number): Piece => { const t = m[i] ?? m.at(-1)!, bg = i ? c.accent : '#ffffff'; return p(`bubble${i}`, 640, 280, bg, `color:${on(bg, c)};padding:20px 44px;display:grid;align-items:center;font-weight:700;font-size:${size(t, [[24, 54], [48, 44], [80, 36]], 28)}px;line-height:1.2`, `<span>${esc(t)}</span>`); };
      return [p('chat', 390, 844, '#ffffff', 'color:#101418', `<div style="background:${c.primary};color:${on(c.primary, c)};padding:66px 24px 20px;font-weight:700;font-size:24px">${name}</div><div style="padding:22px 18px;display:flex;flex-direction:column;gap:14px">${m.slice(0, 6).map((t, i) => `<div style="max-width:82%;align-self:${i % 2 ? 'flex-end' : 'flex-start'};background:${i % 2 ? c.primary : '#e9ecef'};color:${i % 2 ? on(c.primary, c) : '#101418'};border-radius:22px;padding:13px 18px;font-size:20px;line-height:1.3">${esc(t)}</div>`).join('')}</div>`), bub(0), bub(1)]; }
    case 'cards': return items.slice(0, 4).map((t, i) => { const [a = '', d = ''] = t.split('|').map((x) => x.trim()), bg = i % 2 ? c.accent : '#ffffff'; return p(`card${i}`, 800, 260, bg, `color:${on(bg, c)};padding:32px 40px;display:flex;gap:34px;align-items:center`, `<div style="flex:none;width:92px;height:92px;border-radius:26px;${btn};display:grid;place-items:center;${H(50)}">${i + 1}</div><div><h2 style="${H(size(a, [[18, 50], [32, 40]], 33))}">${esc(a)}</h2>${d ? `<p style="font-size:27px;line-height:1.28;margin-top:10px">${esc(d.slice(0, 95))}</p>` : ''}</div>`); });
    case 'offer': { const t = items[0] ?? brand.offer; return [p('offer', 900, 640, c.primary, `color:${on(c.primary, c)};padding:60px;display:flex;flex-direction:column;justify-content:center`, `<b style="font-size:34px">${name}</b><h1 style="${H(size(t, [[8, 190], [16, 126], [34, 88], [70, 64]], 46))};margin:22px 0;overflow-wrap:anywhere">${esc(t)}</h1>${items[1] ? `<p style="font-size:33px">${esc(items[1])}</p>` : ''}`)]; }
    case 'review': { const q = items[0] ?? ''; return [p('review', 900, 680, '#ffffff', `color:${on('#ffffff', c)};padding:64px`, `<div class="col" style="justify-content:space-between"><div style="${H(150)};color:${contrast(c.primary, '#ffffff') >= 3 ? c.primary : c.ink};height:70px">“</div><p style="font-weight:700;font-size:${size(q, [[60, 58], [110, 46]], 38)}px;line-height:1.24">${esc(q)}</p><p style="font-size:32px">${esc(items[1] ?? '')}</p></div>`)]; }
    case 'booking': return [p('calendar', 860, 860, '#ffffff', `color:${on('#ffffff', c)}`, `<div style="${btn};padding:34px 48px;${H(50)}">${esc(brand.action || 'Pick a time')}</div><div style="padding:36px 44px;display:grid;grid-template-columns:repeat(7,1fr);gap:14px;text-align:center;font-weight:700;font-size:32px">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span style="font-size:26px">${d}</span>`).join('')}${Array.from({ length: 28 }, (_, i) => `<span style="height:84px;border-radius:20px;display:grid;place-items:center;${i === 17 ? `background:${c.accent};color:${on(c.accent, c)}` : 'background:#f1f3f2'}">${i + 1}</span>`).join('')}</div>`), p('slot', 640, 190, c.accent, `color:${on(c.accent, c)};padding:20px 44px;display:flex;gap:26px;align-items:center;${H(size(items[0] ?? '', [[16, 56], [28, 42]], 32))}`, `${svg('M5 13l5 5L20 7', 76, 2.6)}<span>${esc(items[0] ?? 'Booked')}</span>`)];
    case 'logo': return [brand.logo ? { ...picture('logo', 800, 800, brand.logo), bg: '#ffffff', html: `<div class="p" style="background:#fff;padding:90px"><img src="${esc(src(brand.logo))}" alt="" style="object-fit:contain"></div>` } : p('logo', 800, 800, c.primary, `color:${on(c.primary, c)};display:grid;place-items:center;text-align:center;padding:60px`, `<h1 style="${H(size(brand.name, [[4, 260], [9, 160], [16, 118], [28, 92]], 70))};overflow-wrap:anywhere">${name}</h1>`)];
    case 'stat': { const t = items[0] ?? ''; return [p('stat', 900, 560, c.accent, `color:${on(c.accent, c)};padding:50px;display:grid;place-items:center;text-align:center`, `<h1 style="${H(size(t, [[4, 330], [7, 230], [12, 150]], 90))}">${esc(t)}</h1>`)]; }
    default: return [];
  }
}

type Place = { n: number; x: number; y: number; s: number; r?: number; ry?: number; rx?: number; at: number; from: 'up' | 'drop' | 'pop' | 'left' | 'right'; shell?: 'phone' | 'laptop' | 'terminal' | 'slab' | 'sheet' };
/** Where each prop sits in a 960 by 1000 box, and when it arrives. */
function places(scene: Scene, ps: Piece[], wide: boolean): Place[] {
  const slab = (n: number, x: number, y: number, s: number, at: number, o: Partial<Place> = {}): Place => ({ n, x, y, s, at, from: 'pop', shell: 'slab', ...o });
  switch (scene.visual) {
    case 'desk': return [{ n: 0, x: 300, y: 330, s: 0.8, r: -11, at: 0, from: 'drop', shell: 'sheet' }, { n: 1, x: 680, y: 380, s: 0.8, r: 9, at: 0.15, from: 'drop', shell: 'sheet' }, { n: 2, x: 330, y: 720, s: 0.7, r: 5, at: 0.3, from: 'drop', shell: 'sheet' }, { n: 3, x: 600, y: 590, s: 0.86, r: 7, at: 0.5, from: 'up', shell: 'phone' }];
    case 'clutter': return [{ n: 0, x: 270, y: 280, s: 0.74, r: -14, at: 0, from: 'drop', shell: 'sheet' }, { n: 1, x: 700, y: 300, s: 0.74, r: 12, at: 0.1, from: 'drop', shell: 'sheet' }, { n: 2, x: 700, y: 720, s: 0.76, r: 7, at: 0.2, from: 'drop', shell: 'sheet' }, { n: 3, x: 250, y: 700, s: 1, r: -9, at: 0.32, from: 'drop', shell: 'terminal' }, { n: 4, x: 490, y: 520, s: 0.66, r: 5, at: 0.45, from: 'drop', shell: 'phone' }];
    case 'tiles': { const k = ps.length, cols = wide ? Math.min(6, Math.ceil(Math.sqrt(k * 1.3))) : k <= 4 ? 2 : k <= 12 ? 3 : 4, rows = Math.ceil(k / cols), cell = Math.min(960 / cols, 1000 / rows, 420); return ps.map((_, n) => { const r = Math.floor(n / cols), inRow = r === rows - 1 ? k - r * cols : cols; return slab(n, 480 + ((n % cols) - (inRow - 1) / 2) * cell, 500 + (r - (rows - 1) / 2) * cell, (cell / 360) * 0.92, 0.05 * n); }); }
    case 'website': return [{ n: 0, x: 480, y: 470, s: 0.72, rx: 4, ry: -9, at: 0, from: 'up', shell: 'laptop' }];
    case 'phones': return [{ n: 0, x: 200, y: 500, s: 0.84, r: -7, ry: 14, at: 0.15, from: 'up', shell: 'phone' }, { n: 2, x: 760, y: 500, s: 0.84, r: 7, ry: -14, at: 0.3, from: 'up', shell: 'phone' }, { n: 1, x: 480, y: 500, s: 1.06, at: 0, from: 'up', shell: 'phone' }];
    case 'payment': return [{ n: 0, x: 420, y: 440, s: 1.5, r: -7, at: 0, from: 'up', shell: 'terminal' }, { n: 2, x: 640, y: 800, s: 0.84, r: 12, at: 0.35, from: 'right', shell: 'slab' }];
    case 'chat': return [{ n: 0, x: 480, y: 500, s: 1.1, r: -3, at: 0, from: 'up', shell: 'phone' }, slab(1, 270, 340, 0.72, 0.5, { r: -5 }), slab(2, 690, 720, 0.72, 1, { r: 4 })];
    case 'search': return [{ n: 0, x: 480, y: 500, s: 1.1, r: -4, at: 0, from: 'up', shell: 'phone' }, slab(1, 500, 470, 0.98, 0.55, { r: 3 })];
    case 'cards': { const k = ps.length, gap = Math.min(300, 1000 / k); return ps.map((_, n) => slab(n, 480 + (n % 2 ? 26 : -26), 500 + (n - (k - 1) / 2) * gap, Math.min(1.12, gap / 278), 0.15 + n * 0.28, { from: n % 2 ? 'right' : 'left', r: n % 2 ? 1.5 : -1.5 })); }
    case 'booking': return [slab(0, 480, 470, 0.94, 0, { from: 'up', ry: -8 }), slab(1, 540, 860, 1, 0.7, { r: -4 })];
    case 'logo': return [slab(0, 480, 480, 0.86, 0, { ry: -10 })];
    default: return ps.map((_, n) => slab(n, 480, 480, 1, 0.1, { r: -3, ry: -9 }));
  }
}
const shade = (d: number) => `0 ${d}px ${d * 2.4}px rgba(0,0,0,.28),0 ${d / 4}px ${d / 2}px rgba(0,0,0,.18)`;
function prop(p: Piece, k: Place) {
  const w = p.w, h = p.h, dark = blend(p.bg, '#000000', 0.35), face = (r: number, x = '') => `<div style="width:${w}px;height:${h}px;border-radius:${r}px;overflow:hidden;${x}">${p.html}</div>`;
  if (k.shell === 'phone') return `<div style="padding:14px;border-radius:66px;background:#0b0c0d;border:4px solid #55595c;box-shadow:${shade(38)}">${face(50)}</div>`;
  if (k.shell === 'laptop') return `<div><div style="padding:22px;border-radius:30px 30px 0 0;background:#0b0c0d;border:4px solid #8d9194">${face(6)}</div><div style="height:34px;margin:0 -70px;border-radius:4px 4px 30px 30px;background:linear-gradient(#e3e5e6,#9ea3a6);box-shadow:${shade(40)}"></div></div>`;
  if (k.shell === 'terminal') return `<div style="padding:22px 22px 120px;border-radius:46px;background:linear-gradient(160deg,#fff,#dfe3dc);box-shadow:${shade(34)};position:relative">${face(26)}<div style="position:absolute;bottom:38px;left:22px;right:22px;display:flex;justify-content:space-between">${['#d9483b', '#e8b63a', '#1b8a55'].map((x) => `<i style="width:82px;height:40px;border-radius:14px;background:${x}"></i>`).join('')}</div></div>`;
  if (k.shell === 'sheet') return face(4, `box-shadow:${shade(18)}`);
  return face(Math.min(w, h) * 0.12, `box-shadow:0 ${h * 0.045}px 0 ${dark},${shade(34)}`);
}

export function zones(f: Pick<Format, 'w' | 'h' | 'safe'>) {
  const L = f.w * f.safe.left, R = f.w * (1 - f.safe.right), T = f.h * f.safe.top, B = f.h * (1 - f.safe.bottom), wide = f.w > f.h * 1.2, tall = f.h > f.w * 1.5;
  if (wide) return { wide, text: { x: L, y: T, w: (R - L) * 0.46, h: B - T }, art: { x: L + (R - L) * 0.5, y: T, w: (R - L) * 0.5, h: B - T } };
  const th = (B - T) * (tall ? 0.3 : 0.31); return { wide, text: { x: L, y: T, w: R - L, h: th }, art: { x: L, y: T + th + f.h * 0.015, w: R - L, h: B - T - th - f.h * 0.015 } };
}

const clean = (s: string) => s.replaceAll('*', '');
/** Headline words, each wrapped so it can rise into place. */
function headline(text: string, mark: string) {
  let lit = false; return text.split(/\s+/).filter(Boolean).map((w) => { if (w.startsWith('*')) lit = true; const out = `<span class="w"><span data-word${lit ? ` style="color:${mark}"` : ''}>${esc(clean(w))}</span></span>`; if (/\*\W*$/.test(w)) lit = false; return out; }).join(' ');
}
/** `back` is a rendered 3D frame or footage. Without it, the props are drawn flat. */
export function sceneHtml(scene: Scene, brand: Brand, f: Pick<Format, 'w' | 'h' | 'safe'>, src: Src, back?: { html: string; shade: boolean; tint?: string }) {
  const pal = palette(brand, scene.tone), z = zones(f), only = scene.visual === 'words', film = back?.shade ?? scene.visual === 'footage';
  const text = film ? '#ffffff' : pal.text, mark = film ? ([brand.colors.accent, blend(brand.colors.accent, '#ffffff', 0.5)].find((x) => contrast(x, '#1a1a1a') >= 6) ?? '#ffffff') : pal.mark;
  const box = only ? { x: z.text.x, y: f.h * f.safe.top, w: f.w * (1 - f.safe.left - f.safe.right), h: f.h * (1 - f.safe.top - f.safe.bottom) } : z.text;
  let art = '';
  if (!back && !only && scene.visual !== 'footage') {
    const ps = pieces(scene, brand, src), k = Math.min(z.art.w / 960, z.art.h / 1000);
    art = `<div class="art" style="left:${z.art.x + z.art.w / 2 - 480 * k}px;top:${z.art.y + z.art.h / 2 - 500 * k}px;width:960px;height:1000px;transform:scale(${k});transform-origin:0 0">${places(scene, ps, z.wide).filter((pl) => ps[pl.n]).map((pl) => `<div class="pc" data-from="${pl.from}" data-at="${pl.at}" data-x="${pl.x}" data-y="${pl.y}" data-s="${pl.s}" data-r="${pl.r ?? 0}" data-rx="${pl.rx ?? 0}" data-ry="${pl.ry ?? 0}">${prop(ps[pl.n]!, pl)}</div>`).join('')}</div>`;
  }
  const own = !back && scene.visual === 'footage' ? (scene.assets[0] ? `<img src="${esc(src(scene.assets[0]))}" alt="">` : `<div style="background:#33383c;color:#fff;display:grid;place-items:center;font-size:40px">Add your photo or video</div>`) : '';
  const veil = film ? `<div style="background:${z.wide ? 'linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.5) 42%,transparent 66%)' : 'linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,.5) 34%,transparent 52%)'}"></div>` : '';
  const tint = back?.tint ? `<div style="background:${z.wide ? `linear-gradient(90deg,${back.tint}f2 26%,${back.tint}99 42%,${back.tint}00 50%)` : `linear-gradient(${back.tint}f2 ${(z.text.y + z.text.h * 0.6) / f.h * 100}%,${back.tint}00 ${(z.text.y + z.text.h * 1.35) / f.h * 100}%)`}"></div>` : '';
  const base = Math.min(f.w, f.h) / 1080;
  return `<div class="st" style="width:${f.w}px;height:${f.h}px;background:${pal.bg}"><div class="bg" data-push>${back?.html ?? own}</div>${veil || tint ? `<div class="bg">${veil}${tint}</div>` : ''}${art}
<div class="tx" data-fit style="left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;justify-content:${z.wide || only ? 'center' : 'flex-start'};color:${text}"><h2 class="hl" data-size="${(only ? 150 : z.wide ? 104 : 112) * base}" style="font:${FONT[brand.font]};font-size:${(only ? 150 : 104) * base}px;line-height:1.02">${headline(scene.headline, mark)}</h2>${scene.sub ? `<p class="sb" data-sub style="font-size:${44 * base}px;color:${film ? '#fff' : pal.soft}">${esc(scene.sub)}</p>` : ''}</div></div>`;
}

/** Shrinks the words until they fit the safe area. Runs in the page after the fonts load. */
export function fitText(root: ParentNode) {
  for (const box of root.querySelectorAll<HTMLElement>('[data-fit]')) {
    const h = box.querySelector<HTMLElement>('.hl'), sub = box.querySelector<HTMLElement>('.sb'); if (!h) continue;
    let px = Number(h.dataset.size); const least = px * 0.42;
    const over = () => h.offsetHeight + (sub ? sub.offsetHeight + px * 0.35 : 0) > box.clientHeight || h.scrollWidth > box.clientWidth + 1;
    h.style.fontSize = `${px}px`; while (px > least && over()) h.style.fontSize = `${(px *= 0.95)}px`;
  }
}
/** Puts every moving part where it belongs `t` seconds into a scene that lasts `total` seconds. */
export function pose(root: ParentNode, t: number, total: number) {
  const cl = (x: number) => Math.max(0, Math.min(1, x)), out = (x: number) => 1 - (1 - cl(x)) ** 4, back = (x: number) => { const y = cl(x) - 1; return 1 + 2.2 * y ** 3 + 1.2 * y ** 2; };
  root.querySelectorAll<HTMLElement>('[data-word]').forEach((w, i) => { w.style.transform = `translateY(${(1 - out((t - 0.04 - i * 0.07) / 0.5)) * 118}%)`; });
  root.querySelectorAll<HTMLElement>('[data-sub]').forEach((s) => { s.style.opacity = String(out((t - 0.55) / 0.5)); });
  root.querySelectorAll<HTMLElement>('[data-push]').forEach((b) => { b.style.transform = `scale(${1 + 0.05 * cl(t / total)})`; });
  root.querySelectorAll<HTMLElement>('.pc').forEach((el) => {
    const d = el.dataset, n = (k: string) => Number(d[k]), u = (t - n('at')) / 0.6, k = d.from === 'pop' ? back(u) : out(u), j = 1 - k, drift = cl(t / total);
    const dx = d.from === 'left' ? -900 * j : d.from === 'right' ? 900 * j : 0, dy = d.from === 'up' ? 900 * j : d.from === 'drop' ? -900 * j : 0, s = n('s') * (d.from === 'pop' ? Math.max(0.001, k) : 1) * (1 + 0.03 * drift);
    el.style.transform = `translate(${n('x') + dx}px,${n('y') + dy}px) translate(-50%,-50%) rotate(${n('r') + j * (d.from === 'drop' ? 18 : 0)}deg) rotateX(${n('rx')}deg) rotateY(${n('ry') * (1 - 0.7 * drift)}deg) scale(${s})`; el.style.opacity = u <= 0 ? '0' : '1';
  });
}
