import { crowd, drawn, innerOf, lies, nthOf, roomy, saidOf, trickNamed, trickOn, writes, yearOf } from '../core/tricks.ts';
import { poseTricks } from './tricks.ts';
import { beatOf, behindOf, momentOf, struck, zoomAt } from '../core/dna.ts';
import { faceOf, insertOf, placeOf } from '../core/inserts.ts';
import { BEAT_CSS, BEAT_SIZE, poseBeats } from './beats.ts';
import { DEPTH_CSS, depthHtml, fitDepth, poseDepth } from './depth.ts';
import { readCard } from '../core/graphics.ts';
import { GRAPHIC_CSS, graphicHtml, poseGraphics } from './graphics.ts';
import { DRIFT, HOLD, MARK, SAID, WHOLE } from '../core/cuts.ts';
import { type Format, seat } from '../core/formats.ts';
import type { Brand, Scene } from '../core/schema.ts';
import { style as styleOf } from '../core/styles.ts';
import { cropOf, insertHtml, poseInserts } from './inserts.ts';
import { blend, contrast, FONT, lum, on, palette, rgb, WIDTH } from './look.ts';

export { blend, contrast, palette } from './look.ts';

/**
 * Draws a scene as plain HTML at the format's real pixel size. The app's preview, the motion renderer and the
 * textures on the 3D props all come from here, so what the owner sees is what gets rendered.
 */
export type Src = (assetId: string) => string;
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);


const lines = (color: string, gap: number) => `repeating-linear-gradient(0deg,${color} 0 2px,transparent 2px ${gap}px),repeating-linear-gradient(90deg,${color} 0 2px,transparent 2px ${gap}px)`;
const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")`;
/** Texture and type treatment for each style. Sizes are in format pixels. */
const STYLE_CSS = `
.st .fx-l{position:absolute;inset:0;pointer-events:none}
.s-editorial .fx-l{background:${grain};opacity:.16;mix-blend-mode:multiply}.s-editorial .hl{letter-spacing:-.01em;line-height:1.06!important}.s-editorial .hl [data-hl]{font-style:italic}.s-editorial .sb{border-top:3px solid currentColor;padding-top:22px}
.s-terminal .fx-l{background:repeating-linear-gradient(0deg,rgba(76,240,138,.07) 0 2px,transparent 2px 7px)}.s-terminal .hl{letter-spacing:-.04em;font-size:.82em}.s-terminal .hl::before{content:'> ';opacity:.55}.s-terminal .sb{font-family:'JetBrains Mono',monospace}
.s-bigtype .hl{text-transform:uppercase;letter-spacing:0;line-height:.98!important}.s-bigtype .sb{text-transform:uppercase;letter-spacing:.06em;font-weight:700}
.s-grid .fx-l{background:${lines('rgba(127,140,165,.2)', 108)}}.s-grid .sb{border-left:8px solid #2f6bff;padding-left:22px}
.s-glow .fx-l{background:radial-gradient(60% 40% at 80% 12%,rgba(167,139,250,.5),transparent 70%),radial-gradient(70% 45% at 10% 92%,rgba(56,189,248,.34),transparent 70%);mix-blend-mode:screen}.s-glow .hl{letter-spacing:-.035em}
.s-collage .fx-l{background:${grain};opacity:.2;mix-blend-mode:multiply}.s-collage .hl [data-hl]{color:#22201c!important;background:linear-gradient(transparent 52%,#ffd23f 52% 92%,transparent 92%)}.s-collage .sb{font-family:'Caveat',cursive;font-weight:700;font-size:1.3em;transform:rotate(-2deg)}
.s-retro .fx-l{transform:none!important;border:14px solid #14213d;border-top-width:76px;background:radial-gradient(circle at 48px -38px,#ff8fab 0 17px,transparent 18px),radial-gradient(circle at 100px -38px,#ffd166 0 17px,transparent 18px),radial-gradient(circle at 152px -38px,#8ee3c8 0 17px,transparent 18px);background-origin:padding-box;background-clip:border-box}.s-retro .hl{letter-spacing:-.04em;font-size:.86em}
.s-captions .hl{font-weight:900}.s-captions .hl .w span,.s-captions .sb{background:#101010;color:#fff;padding:4px 18px;border-radius:14px}.s-captions .hl [data-hl]{color:#ffd400!important}.s-captions .hl{line-height:1.3!important}.s-captions .sb{align-self:flex-start;font-weight:700}
.on-clip .hl .w{overflow:visible}.on-clip .sb{margin-top:.55em}.on-clip .hl:empty{display:none}.on-color .tx{align-items:center;text-align:center;padding-top:9%;justify-content:flex-start!important}.on-clip .hl [data-hl]{color:var(--a)!important}
.on-clip.s-captions-bold .tx,.on-clip.s-captions-marker .tx,.on-clip.s-captions-box .tx,.on-clip.s-captions-glow .tx{align-items:center;text-align:center}
.s-captions-bold .hl{text-transform:uppercase;letter-spacing:.005em;line-height:1.08!important}.on-clip.s-captions-bold .hl{-webkit-text-stroke:.13em #0b0b0b;paint-order:stroke fill;filter:drop-shadow(0 .05em .08em rgba(0,0,0,.5))}
.on-clip.s-captions-marker .hl{line-height:1.22!important;text-shadow:0 .03em .16em rgba(0,0,0,.75)}.on-clip.s-captions-marker .hl [data-hl]{color:#14120e!important;background:var(--a);border-radius:.12em;padding:0 .14em;text-shadow:none}
.on-clip.s-captions-box .hl{line-height:1.32!important}.on-clip.s-captions-box .hl .w span{background:rgba(14,14,16,.92);padding:.03em .3em;border-radius:.16em}
.on-clip.s-captions-clean .hl{letter-spacing:-.015em;line-height:1.2!important;text-shadow:0 .03em .5em rgba(0,0,0,.6)}
.on-clip.s-captions-serif .hl{letter-spacing:-.01em;line-height:1.04!important;text-shadow:0 .03em .4em rgba(0,0,0,.55)}.s-captions-serif .hl [data-hl]{font-style:italic}
.on-clip.s-captions-code .hl{letter-spacing:-.04em;line-height:1.36!important;background:rgba(7,10,9,.9);border:2px solid rgba(255,255,255,.16);border-radius:.4em;padding:.6em .75em;align-self:stretch}.on-clip.s-captions-code .hl::before{content:'> ';color:var(--a)}
.on-clip.s-captions-glow .hl{letter-spacing:-.03em;line-height:1.12!important;text-shadow:0 0 .55em rgba(0,0,0,.7),0 0 .3em rgba(0,0,0,.5)}.on-clip.s-captions-glow .hl [data-hl]{text-shadow:0 0 .5em var(--a),0 0 .14em rgba(0,0,0,.35)}
.on-clip.s-captions-sing .tx,.on-clip.s-captions-chase .tx{align-items:center;text-align:center}.on-clip.s-captions-sing .hl,.on-clip.s-captions-chase .hl{font-weight:800;letter-spacing:-.02em;line-height:1.24!important;text-shadow:0 .03em .12em rgba(0,0,0,.85),0 0 .5em rgba(0,0,0,.45)}
.on-clip.s-captions-sing .hl .w span{color:rgba(255,255,255,.5)!important}.on-clip.s-captions-sing .hl .w span[data-past]{color:#fff!important}.on-clip.s-captions-sing .hl .w span[data-past][data-hl],.on-clip.s-captions-sing .hl .w span[data-now]{color:var(--a)!important}
.on-clip.s-captions-chase .hl{position:relative;z-index:0}.chase{position:absolute;left:0;top:0;z-index:-1;border-radius:.2em;background:var(--a);display:block}.on-clip.s-captions-chase .hl .w span[data-now]{color:#14120e!important;text-shadow:none}
.on-clip.s-captions-tag .hl{letter-spacing:-.05em;word-spacing:-.34em;line-height:1.38!important}.on-clip.s-captions-tag .hl .w span{background:#f6f2e8;color:#17150f!important;padding:.05em .22em;box-shadow:0 .06em .14em rgba(0,0,0,.4)}.on-clip.s-captions-tag .hl [data-hl]{background:var(--a)!important}
.s-receipt .fx-l{background:repeating-linear-gradient(0deg,transparent 0 62px,rgba(18,161,80,.18) 62px 64px)}.s-receipt .hl{letter-spacing:-.05em;font-size:.86em}.s-receipt .sb{border-top:4px dashed currentColor;padding-top:20px}
.s-editorial .tx,.s-glow .tx{align-items:center;text-align:center}.s-editorial .sb{align-self:center}
.s-bigtype .tx{justify-content:center!important}.s-bigtype .hl{text-wrap:initial}
.s-receipt .tx{justify-content:flex-end!important;padding-bottom:40px}.s-receipt .fx-l::after{content:'';position:absolute;left:9%;top:0;bottom:0;width:4px;background:rgba(200,45,45,.4)}
.s-grid .tx{border-top:6px solid currentColor;padding-top:36px}
.s-collage .tx{transform:rotate(-2deg)}.s-collage .fx-l::after{content:'';position:absolute;right:-60px;top:6%;width:380px;height:70px;background:rgba(255,210,63,.85);transform:rotate(32deg)}
.s-typed .tx,.s-assemble .tx{justify-content:center!important;align-items:center;text-align:center}.s-typed .sb,.s-assemble .sb{align-self:center}
.s-typed .hl [data-hl]{position:relative;color:inherit!important}.s-typed .hl [data-hl]::after{content:'';position:absolute;left:0;bottom:-.1em;height:.18em;width:var(--u,100%);background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 10' preserveAspectRatio='none'%3E%3Cpath d='M0 7Q5 0 10 5T20 5' fill='none' stroke='%23e8321f' stroke-width='2.6'/%3E%3C/svg%3E") repeat-x;background-size:.5em 100%}
.s-typed.t-bold .hl [data-hl]::after{display:none}.s-typed.t-bold .fx-l{background:repeating-radial-gradient(circle at 30% -8%,rgba(17,17,17,.85) 0 7px,transparent 8px 24px) top/100% 24% no-repeat,repeating-radial-gradient(circle at 72% 108%,rgba(17,17,17,.85) 0 7px,transparent 8px 24px) bottom/100% 24% no-repeat}
.s-loop .fx-l{background:radial-gradient(55% 34% at 50% 60%,rgba(255,255,255,.14),transparent 70%),${lines('rgba(255,255,255,.05)', 180)}}.s-loop .tx{align-items:center;text-align:center}.s-loop .sb{align-self:center}
.s-loop-chapters .hl [data-hl]{color:#170b12!important;background:#ff8a5c;border-radius:.16em;padding:0 .1em}.s-loop-chapters .hl{line-height:1.2!important}
.s-film .tx{gap:.5em}.s-film .sb{order:-1;letter-spacing:.14em;font-weight:700;text-shadow:0 2px 18px rgba(0,0,0,.45)}.s-film .hl{text-shadow:0 3px 30px rgba(0,0,0,.4)}.s-film.v-words .tx{align-items:center;text-align:center}.s-film.v-words .sb{order:0;margin-top:1em;letter-spacing:0;font-weight:500;text-shadow:none}.s-film.v-words .hl,.s-film.v-demo .hl{text-shadow:none}
.s-card .tx{align-items:center;text-align:center}.s-card .sb{align-self:center;margin-top:1em}.s-film .mk,.s-card .mk{align-self:center;height:150px;max-width:60%;object-fit:contain;border-radius:30px;margin-bottom:.6em}
.s-cinema .hl{letter-spacing:-.015em;line-height:1!important}.s-cinema-clean .hl{letter-spacing:-.025em;line-height:1.12!important}.s-cinema-wide .hl{letter-spacing:0;line-height:1.16!important;font-style:italic!important}.s-cinema-wide .tx{text-align:center;align-items:center}.s-cinema-wide .bar{position:absolute;left:0;right:0;background:#000}.s-cinema-poster .hl{text-transform:uppercase;letter-spacing:0;line-height:1.02!important}
.st .demo{position:absolute;border-radius:26px;overflow:hidden;background:#eef0f3;box-shadow:0 30px 80px rgba(0,0,0,.35);border:2px solid rgba(127,127,127,.35)}.st .demo .chrome{display:flex;gap:14px;align-items:center;padding:0 24px;background:#e2e5ea}.st .demo .chrome i{width:16px;height:16px;border-radius:99px;background:#b9bec7}
.st .demo .view{position:relative;overflow:hidden}.st .demo .shot{position:absolute;left:0;top:0;width:100%;height:100%}.st .demo .shot>*{display:block;width:100%;height:100%;object-fit:contain}
.st .demo .cursor{position:absolute;left:0;top:0;width:74px;height:74px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}.st .demo .ripple{position:absolute;left:0;top:0;width:120px;height:120px;margin:-60px;border-radius:99px;opacity:0}
.st .demo .chip{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);background:#101216;color:#fff;font-size:38px;font-weight:700;padding:14px 30px;border-radius:99px;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis;opacity:0}
.st[data-anim=build] .hl .w,.st[data-anim=assemble] .hl .w,.st[data-anim=punch] .hl .w,.st[data-anim=pop] .hl .w,.st[data-anim=blur] .hl .w{overflow:visible}
`;
export const STAGE_CSS = `
.trick{position:absolute;inset:0;width:100%;height:100%;display:block}${DEPTH_CSS}${BEAT_CSS}.st{position:relative;overflow:hidden;font-family:'Inter',sans-serif;font-weight:500;line-height:1.35}.st *{box-sizing:border-box}.st .bg,.st .bg>*{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.st .bg.face>*{object-position:50% var(--face)}
.st .hl{margin:0;line-height:1.02;letter-spacing:-.022em;text-wrap:balance}.st .hl .w{display:inline-block;overflow:hidden;vertical-align:top;padding:.04em .05em .16em;margin:-.04em -.05em -.16em}.st .hl .w span{display:inline-block}.st .tx{position:absolute;display:flex;flex-direction:column;gap:.35em}.st .sb{margin:0;line-height:1.25}
.st .pc{position:absolute;left:0;top:0;transform-origin:50% 50%;transform-style:preserve-3d}.st .art{position:absolute;perspective:2200px}
.p{position:relative;overflow:hidden;width:100%;height:100%;font-family:'Inter',sans-serif;font-weight:500;line-height:1.35}.p *{box-sizing:border-box}.p h1,.p h2,.p p{margin:0}.p img{width:100%;height:100%;object-fit:cover;display:block}.p .fx{display:flex;justify-content:space-between;gap:20px}.p .col{display:flex;flex-direction:column;height:100%}${STYLE_CSS}${GRAPHIC_CSS}`;

export type Piece = { name: string; w: number; h: number; html: string; bg: string };
const ICONS: Array<[RegExp, string]> = [
  [/legal|law|consult|contract/i, 'M12 3v18M7 21h10M4 7h16M4 7l-2.500 7h5zM20 7l-2.500 7h5z'], [/construct|excavat|site work/i, 'M3 18h18M5 18v-3a7 7 0 0 1 14 0v3M10 8V5h4v3'],
  [/automat|workflow|connect|integrat|api\b|custom\b|enterprise|system/i, 'M5 5h5v5H5zM14 14h5v5h-5zM10 7.500h4a2.500 2.500 0 0 1 2.500 2.500v4M7.500 10v4a2.500 2.500 0 0 0 2.500 2.500h4'], [/dashboard|report|number|analy|kpi|growth|sales|revenue|market/i, 'M4 20V10M10 20V4M16 20v-7M21 20H3'], [/ai\b|assistant|chat|answer|support|message|sms/i, 'M4 5h16v11H11l-5 4v-4H4z'], [/crm|lead|customer|team|people|hr\b|staff|member/i, 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 7M18 14c2.500 1 4 3 4 7'], [/email|newsletter/i, 'M3 6h18v12H3zM3 7l9 7 9-7'], [/stock|inventory|warehouse/i, 'M4 8l8-5 8 5v9l-8 5-8-5zM4 8l8 5 8-5M12 13v9'],
  [/plumb|drain|leak|water|pool/i, 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'], [/heat|cool|hvac|\bac\b|\bair\b|furnace/i, 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9'], [/clean|wash|laundr/i, 'M14 3l-4 8M7 11h7l3 10H4zM9 21v-4M13 21v-4'],
  [/hair|cut|color|salon|beaut|nail|barber|style/i, 'M6 4l12 14M18 4L6 18M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'], [/food|menu|dinner|lunch|cater|restaurant|kitchen|chef|breakfast/i, 'M6 3v18M3 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4'],
  [/\bcars?\b|\bauto\b|\btires?\b|brake|oil|vehicle|detail/i, 'M3 16v-4l3-6h12l3 6v4M3 16h18M3 12h18M6 16v3M18 16v3'], [/garden|lawn|tree|landscap|plant|flower/i, 'M12 21v-9M12 12c0-5 3-8 8-8 0 5-3 8-8 8zM12 15c0-4-3-6-8-6 0 4 3 6 8 6z'],
  [/home|house|roof|real estate|kitchen|bath|remodel|build/i, 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6'], [/dent|teeth|smile|whiten/i, 'M12 6c-2-2-7-2-7 3 0 4 2 5 2 9s3 4 3 0 1-4 2-4 2 0 2 4 3 4 3 0 2-5 2-9c0-5-5-5-7-3z'], [/health|medical|care|clinic|therap|vet/i, 'M12 4v16M4 12h16'],
  [/book|appoint|schedul|event|plan/i, 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5'], [/pay|price|card|account|tax|invoice|loan|finance/i, 'M3 6h18v12H3zM3 10h18M7 15h4'], [/web|site|online|app|software|seo/i, 'M3 5h18v14H3zM3 9h18M6 7h.01M9 7h.01'], [/video|photo|film|camera|reel/i, 'M3 7h12v10H3zM15 11l6-3v8l-6-3'],
  [/class|train|teach|course|fit|gym|coach|lesson/i, 'M2 9l10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6'], [/shop|retail|gift|cloth|product|deliver|market/i, 'M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2'], [/repair|install|service|mainten|fix|electric/i, 'M14 6a4 4 0 0 1 5-2l-3 3 1 2 2 1 3-3a4 4 0 0 1-6 5l-8 8-3-3 8-8a4 4 0 0 1 1-3z'],
];
const svg = (d: string, size: number, w = 1.7) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const icon = (t: string, size: number) => svg(ICONS.find(([re]) => re.test(t))?.[1] ?? 'M5 13l5 5L20 7', size);
const size = (s: string, steps: Array<[number, number]>, last: number) => steps.find(([n]) => s.length <= n)?.[1] ?? last;
/** The largest size, up to `px`, at which the longest word of a name stays on one line. */
export const oneLine = (name: string, font: Brand['font'], room: number, px: number) => Math.min(px, Math.floor(room / Math.max(1, ...name.split(/\s+/).map((w) => [...w].reduce((n, x) => n + WIDTH[font] * (/[WMmw@]/.test(x) ? 1.65 : /[A-Z&]/.test(x) ? 1.2 : 1), 0)))));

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
    case 'dashboard': return [scene.assets[0] ? picture('panel', 1280, 800, scene.assets[0]) : p('panel', 1280, 800, '#f3f5f1', `color:${c.ink};display:flex`, `<div style="width:120px;background:${dark};padding:30px 0;display:grid;gap:34px;justify-items:center;align-content:start;color:#fff">${['home', 'schedule', 'pay', 'shop', 'health'].map((t, i) => `<span style="opacity:${i ? 0.65 : 1}">${icon(t, 46)}</span>`).join('')}</div><div style="flex:1;padding:44px 48px"><div class="fx" style="align-items:center"><h1 style="${H(48)}">${name}</h1><span style="font-size:20px">Sample data</span></div><div style="display:flex;gap:22px;margin:34px 0">${(services.length ? services : ['Today', 'This week', 'This month']).slice(0, 3).map((t, i) => `<div style="flex:1;background:#fff;border-radius:20px;padding:26px"><b style="font-size:23px">${esc(t.slice(0, 22))}</b><i style="display:block;margin-top:26px;height:14px;border-radius:9px;background:#e3e8e3"><i style="display:block;height:14px;border-radius:9px;width:${[72, 54, 86][i]}%;background:${c.primary}"></i></i></div>`).join('')}</div><div style="background:#fff;border-radius:20px;padding:30px;height:390px;display:flex;align-items:end;gap:22px">${[34, 42, 40, 55, 61, 70, 78, 92].map((v, i) => `<i style="flex:1;height:${v}%;border-radius:10px 10px 0 0;background:${i === 7 ? c.accent : c.primary}"></i>`).join('')}</div></div>`), ...items.slice(0, 3).map((t, i) => { const [a = '', d = ''] = t.split('|').map((x) => x.trim()), bg = i === 1 ? c.accent : '#ffffff'; return p(`kpi${i}`, 620, 270, bg, `color:${on(bg, c)};padding:30px 38px;display:flex;gap:28px;align-items:center`, `<span style="flex:none;color:${i === 1 ? on(bg, c) : c.primary}">${icon(a, 104)}</span><div><h2 style="${H(size(a, [[10, 58], [18, 46]], 36))}">${esc(a)}</h2>${d ? `<p style="font-size:29px;margin-top:8px;line-height:1.2">${esc(d.slice(0, 44))}</p>` : ''}</div>`); })];
    case 'hub': case 'network': case 'growth': { const center = scene.visual === 'hub' ? (brand.logo ? { ...picture('center', 500, 500, brand.logo), bg: '#ffffff', html: `<div class="p" style="background:#fff;padding:36px"><img src="${esc(src(brand.logo))}" alt="" style="object-fit:contain;object-position:center"></div>` } : p('center', 500, 500, c.primary, `color:${on(c.primary, c)};display:grid;place-items:center;text-align:center;padding:36px`, `<h1 style="${H(oneLine(brand.name, brand.font, 428, size(brand.name, [[4, 170], [9, 104], [16, 76]], 58)))};overflow-wrap:anywhere">${name}</h1>`)) : p('facade', 300, 600, blend(c.ink, '#ffffff', 0.08), 'padding:12px;display:grid;grid-template:repeat(8,1fr)/repeat(4,1fr);gap:22px 18px', Array.from({ length: 32 }, (_, i) => `<i style="border-radius:5px;background:${(i * 7 + (i >> 2) * 5) % 11 < 7 ? '#ffe9b8' : blend(c.ink, '#ffffff', 0.25)}"></i>`).join(''));
      return [center, ...items.slice(0, scene.visual === 'hub' ? 8 : scene.visual === 'growth' ? 4 : 6).map((t, i) => { const small = scene.visual !== 'hub', bg = small ? '#ffffff' : ['#ffffff', c.accent, '#ffffff', c.primary][i % 4]!; return small ? p(`label${i}`, 460, 170, bg, `color:${on(bg, c)};padding:14px 22px;display:grid;place-items:center;text-align:center`, `<h2 style="${H(size(t, [[8, 78], [13, 60], [20, 50]], 40))}">${esc(t)}</h2>`) : p(`spoke${i}`, 400, 400, bg, `color:${on(bg, c)};padding:34px`, `<div class="col" style="justify-content:space-between">${icon(t, 140)}<div style="${H(size(t, [[9, 62], [14, 50], [22, 42]], 34))};overflow-wrap:anywhere">${esc(t)}</div></div>`); })]; }
    case 'website': return [scene.assets[0] ? picture('site', 1280, 800, scene.assets[0]) : p('site', 1280, 800, c.paper, `color:${on(c.paper, c)}`, `<div class="fx" style="padding:30px 60px;align-items:center"><b style="${H(34)}">${name}</b><span style="${btn};border-radius:12px;padding:14px 26px;font-weight:700;font-size:20px">${esc((brand.action || 'Get in touch').slice(0, 26))}</span></div><div style="display:grid;grid-template-columns:1.1fr 1fr;gap:50px;padding:50px 60px;align-items:center"><div><h1 style="${H(66)}">${esc((services[0] || brand.name).slice(0, 40))}${brand.location ? ` in ${esc(brand.location.split(',')[0]!)}` : ''}</h1><p style="font-size:25px;margin:26px 0 34px">${esc((brand.offer || brand.what).slice(0, 110))}</p><span style="${btn};border-radius:14px;padding:20px 34px;font-weight:700;font-size:24px;display:inline-block">${esc((brand.action || 'Get in touch').slice(0, 26))}</span></div><div style="height:430px;border-radius:26px;background:${c.primary};color:${on(c.primary, c)};display:grid;place-items:center">${icon(brand.what, 210)}</div></div><div style="display:flex;gap:22px;padding:0 60px">${services.slice(0, 3).map((s) => `<div style="flex:1;background:#fff;color:${on('#ffffff', c)};border-radius:18px;padding:24px;font-weight:700;font-size:24px">${esc(s.slice(0, 26))}</div>`).join('')}</div>`)];
    case 'phones': return [0, 1, 2].map((i) => { const a = scene.assets[i], bg = [c.primary, c.paper, c.accent][i]!, t = items[i] ?? services[i] ?? [brand.name, brand.offer || 'See our work', brand.action || 'Get in touch'][i]!; return a ? picture(`screen${i}`, 390, 844, a) : p(`screen${i}`, 390, 844, bg, `color:${on(bg, c)};padding:90px 30px 50px`, `<div class="col" style="justify-content:space-between"><b style="font-size:24px">${name}</b><div>${icon(t, 130)}<h1 style="${H(size(t, [[12, 62], [26, 50]], 40))};margin-top:26px;overflow-wrap:anywhere">${esc(t)}</h1></div><span style="font-weight:700;font-size:22px">${esc((brand.action || '').slice(0, 40))}</span></div>`); });
    case 'payment': return [p('paid', 300, 400, dark, 'color:#fff;text-align:center;padding-top:60px', `<div style="width:112px;height:112px;border-radius:99px;background:${c.accent};color:${on(c.accent, c)};margin:auto;display:grid;place-items:center">${svg('M5 13l5 5L20 7', 78, 2.6)}</div><h1 style="${H(42)};margin-top:22px">Paid</h1><p style="font-weight:700;font-size:30px;margin-top:6px">${esc(items[0] ?? '')}</p>`), p('tap', 300, 400, dark, 'color:#fff;text-align:center;padding-top:70px', `${svg('M8 8a6 6 0 0 1 0 8M12 5.500a10 10 0 0 1 0 13M16 3a14 14 0 0 1 0 18', 110)}<h1 style="${H(36)};margin-top:20px">Tap to pay</h1><p style="font-weight:700;font-size:30px;margin-top:6px">${esc(items[0] ?? '')}</p>`), p('bank', 600, 378, c.primary, `color:${on(c.primary, c)};padding:36px`, `<div class="col" style="justify-content:space-between"><b style="${H(38)}">${name}</b><div style="width:80px;height:60px;border-radius:10px;background:#e3bd62"></div><span style="font-size:30px;letter-spacing:.18em">••••  ••••  ••••</span></div>`)];
    case 'chat': { const m = items.length ? items : ['Hi, do you have time this week?', 'Yes. Which day suits you?']; const bub = (i: number): Piece => { const t = m[i] ?? m.at(-1)!, bg = i ? c.accent : '#ffffff'; return p(`bubble${i}`, 640, 280, bg, `color:${on(bg, c)};padding:20px 44px;display:grid;align-items:center;font-weight:700;font-size:${size(t, [[24, 54], [48, 44], [80, 36]], 28)}px;line-height:1.2`, `<span>${esc(t)}</span>`); };
      return [p('chat', 390, 844, '#ffffff', 'color:#101418', `<div style="background:${c.primary};color:${on(c.primary, c)};padding:66px 24px 20px;font-weight:700;font-size:24px">${name}</div><div style="padding:22px 18px;display:flex;flex-direction:column;gap:14px">${m.slice(0, 6).map((t, i) => `<div style="max-width:82%;align-self:${i % 2 ? 'flex-end' : 'flex-start'};background:${i % 2 ? c.primary : '#e9ecef'};color:${i % 2 ? on(c.primary, c) : '#101418'};border-radius:22px;padding:13px 18px;font-size:20px;line-height:1.3">${esc(t)}</div>`).join('')}</div>`), bub(0), bub(1)]; }
    case 'cards': return items.slice(0, 4).map((t, i) => { const [a = '', d = ''] = t.split('|').map((x) => x.trim()), bg = i % 2 ? c.accent : '#ffffff'; return p(`card${i}`, 800, 260, bg, `color:${on(bg, c)};padding:32px 40px;display:flex;gap:34px;align-items:center`, `<div style="flex:none;width:92px;height:92px;border-radius:26px;${btn};display:grid;place-items:center;${H(50)}">${i + 1}</div><div><h2 style="${H(size(a, [[18, 50], [32, 40]], 33))}">${esc(a)}</h2>${d ? `<p style="font-size:27px;line-height:1.28;margin-top:10px">${esc(d.slice(0, 95))}</p>` : ''}</div>`); });
    case 'offer': { const t = items[0] ?? brand.offer; return [p('offer', 900, 640, c.primary, `color:${on(c.primary, c)};padding:60px;display:flex;flex-direction:column;justify-content:center`, `<b style="font-size:34px">${items[2] ? esc(items[2]) : name}</b><h1 style="${H(size(t, [[8, 190], [16, 126], [34, 88], [70, 64]], 46))};margin:22px 0;overflow-wrap:anywhere">${esc(t)}</h1>${items[1] ? `<p style="font-size:33px">${esc(items[1])}</p>` : ''}`)]; }
    case 'review': { const q = items[0] ?? ''; return [p('review', 900, 680, '#ffffff', `color:${on('#ffffff', c)};padding:64px`, `<div class="col" style="justify-content:space-between"><div style="${H(150)};color:${contrast(c.primary, '#ffffff') >= 3 ? c.primary : c.ink};height:70px">“</div><p style="font-weight:700;font-size:${size(q, [[60, 58], [110, 46]], 38)}px;line-height:1.24">${esc(q)}</p><p style="font-size:32px">${esc(items[1] ?? '')}</p></div>`)]; }
    case 'booking': return [p('calendar', 860, 860, '#ffffff', `color:${on('#ffffff', c)}`, `<div style="${btn};padding:34px 48px;${H(50)}">${esc(items[1] || brand.action || 'Pick a time')}</div><div style="padding:36px 44px;display:grid;grid-template-columns:repeat(7,1fr);gap:14px;text-align:center;font-weight:700;font-size:32px">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span style="font-size:26px">${d}</span>`).join('')}${Array.from({ length: 28 }, (_, i) => `<span style="height:84px;border-radius:20px;display:grid;place-items:center;${i === 17 ? `background:${c.accent};color:${on(c.accent, c)}` : 'background:#f1f3f2'}">${i + 1}</span>`).join('')}</div>`), p('slot', 640, 190, c.accent, `color:${on(c.accent, c)};padding:20px 44px;display:flex;gap:26px;align-items:center;${H(size(items[0] ?? '', [[16, 56], [28, 42]], 32))}`, `${svg('M5 13l5 5L20 7', 76, 2.6)}<span>${esc(items[0] ?? 'Booked')}</span>`)];
    case 'logo': return [brand.logo ? { ...picture('logo', 800, 800, brand.logo), bg: '#ffffff', html: `<div class="p" style="background:#fff;padding:90px"><img src="${esc(src(brand.logo))}" alt="" style="object-fit:contain;object-position:center"></div>` } : p('logo', 800, 800, c.primary, `color:${on(c.primary, c)};display:grid;place-items:center;text-align:center;padding:60px`, `<h1 style="${H(oneLine(brand.name, brand.font, 680, size(brand.name, [[4, 260], [9, 160], [16, 118], [28, 92]], 70)))};overflow-wrap:anywhere">${name}</h1>`)];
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
    case 'dashboard': return [slab(0, 480, 480, 0.72, 0, { from: 'up', ry: -10, rx: 4 }), slab(1, 230, 760, 0.66, 0.5, { r: -3 }), slab(2, 740, 600, 0.66, 0.7, { r: 2 }), slab(3, 300, 210, 0.66, 0.9, { r: -2 })];
    case 'hub': { const k = ps.length - 1; return [...ps.slice(1).map((_, i) => { const a = (2 * Math.PI * i) / k - Math.PI / 2; return slab(i + 1, 480 + 350 * Math.cos(a), 500 + 360 * Math.sin(a), k > 6 ? 0.5 : 0.6, 0.3 + i * 0.1); }), slab(0, 480, 500, 0.6, 0)]; }
    case 'growth': { const k = ps.length - 1; return ps.slice(1).flatMap((_, i) => { const x = 480 + (i - (k - 1) / 2) * (900 / k), s = (0.3 + (i / Math.max(1, k - 1)) * 0.5) * (4 / Math.max(k, 3)); return [{ n: 0, x, y: 880 - 300 * s, s, at: 0.15 + i * 0.25, from: 'up' as const, shell: 'slab' as const }, slab(i + 1, x, 910, (900 / k / 460) * 0.94, 0.3 + i * 0.25)]; }); }
    case 'network': { const k = ps.length - 1; return [slab(0, 480, 470, 0.62, 0, { from: 'up' }), ...ps.slice(1).map((_, i) => { const a = (2 * Math.PI * i) / k - Math.PI / 2 + Math.PI / k; return slab(i + 1, 480 + 330 * Math.cos(a), 500 + 380 * Math.sin(a), 0.62, 0.4 + i * 0.14); })]; }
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

/** The window that the immersive look plays in. The words sit on the flat frame above it, or beside it on wide screens. */
export function windowBox(f: Pick<Format, 'w' | 'h' | 'safe'>) {
  const z = zones(f), edge = Math.min(f.w, f.h) * 0.045; if (z.wide) return { x: z.art.x, y: edge, w: f.w - z.art.x - edge, h: f.h - edge * 2 };
  const y = z.art.y; return { x: edge, y, w: f.w - edge * 2, h: Math.min(f.h - edge, f.h * (1 - f.safe.bottom) + f.h * 0.06) - y };
}
export function zones(f: Pick<Format, 'w' | 'h' | 'safe'>) {
  const L = f.w * f.safe.left, R = f.w * (1 - f.safe.right), T = f.h * f.safe.top, B = f.h * (1 - f.safe.bottom), wide = f.w > f.h * 1.2, tall = f.h > f.w * 1.5;
  if (wide) return { wide, text: { x: L, y: T, w: (R - L) * 0.46, h: B - T }, art: { x: L + (R - L) * 0.5, y: T, w: (R - L) * 0.5, h: B - T } };
  const th = (B - T) * (tall ? 0.3 : 0.31); return { wide, text: { x: L, y: T, w: R - L, h: th }, art: { x: L, y: T + th + f.h * 0.015, w: R - L, h: B - T - th - f.h * 0.015 } };
}

const clean = (s: string) => s.replaceAll('*', '');
/** Headline words, each wrapped so it can rise into place. */
function headline(text: string, mark: string, said: string[] = [], no: [number, number] | null = null) {
  let lit = false; return text.split(/\s+/).filter(Boolean).map((w, i) => { if (w.startsWith('*')) lit = true; const out = `<span class="w"${no && i >= no[0] && i < no[1] ? ' data-no' : ''}><span data-word${said[i] ? ` data-t="${Number(said[i])}"` : ''}${lit ? ' data-hl' : ''}${lit ? ` style="color:${mark}"` : ''}>${esc(clean(w))}</span></span>`; if (/\*\W*$/.test(w)) lit = false; return out; }).join(' ');
}
/** How large each caption look is. The words change every second or two, so they stay smaller than a headline. */
const CLIP_SIZE: Record<string, number> = { 'captions-bold': 1.12, 'captions-marker': 0.86, 'captions-box': 0.8, 'captions-clean': 0.66, 'captions-serif': 1.02, 'captions-code': 0.56, 'captions-glow': 0.82, 'captions-tag': 0.72, 'captions-sing': 0.8, 'captions-chase': 0.8 };
/** `back` is a rendered 3D frame or footage. Without it, the props are drawn flat. */
export function sceneHtml(scene: Scene, brand: Brand, f: Pick<Format, 'w' | 'h' | 'safe'>, src: Src, back?: { html: string; shade: boolean; tint?: string }) {
  const deep = depthHtml(scene, brand, f, src); if (deep) return deep;
  const pal = palette(brand, scene.tone), z = zones(f), only = scene.visual === 'words', media = scene.visual === 'footage' || scene.visual === 'demo', photo = !back && !media ? scene.photo : '', film = !!photo || (back?.shade ?? scene.visual === 'footage');
  const cards = scene.visual === 'footage' || scene.visual === 'words' ? insertHtml(scene, brand, f, src) : null;
  const x = styleOf(brand.style), cinema = x.id.startsWith('cinema'), caps = x.id.startsWith('captions-'), low = film && (cinema || caps || x.id === 'captions');
  const wide = x.id === 'cinema-wide' && film, text = wide ? '#ffe27a' : film ? '#ffffff' : pal.text, mark = wide ? text : film ? ([brand.colors.accent, blend(brand.colors.accent, '#ffffff', 0.5)].find((x) => contrast(x, '#1a1a1a') >= 6) ?? '#ffffff') : pal.mark;
  const trick = trickOn(scene), inner = lies(trick) && scene.assets[0] ? innerOf(scene.items) : null, prints = inner ? [{ id: scene.assets[0]!, face: faceOf(scene.items) ?? 0.38 }, ...inner.before] : crowd(trick) ? innerOf(scene.items).before : [], nth = trick === 'count' || trick === 'signal' ? nthOf(scene.items) : null, counts = trick === 'year' ? yearOf(scene) : null, spoken = writes(trick) ? saidOf(scene, mark) : null, inked = counts ?? spoken;
  // A photo in a photo stands still, also when it comes from a clip, so that it fits the print it turns into.
  const over = drawn(trick) && (!back || back.html) ? `${prints.map((p) => `<img class="print" data-pic="${esc(p.id)}" src="${src(p.id)}" alt="">`).join('')}<canvas class="trick" data-trick="${trick}" data-n="${nth?.n ?? inner?.n ?? 0}"${nth ? ` data-of="${nth.of}"` : ''}${counts ? ` data-year="${esc(JSON.stringify(counts))}"` : ''}${spoken ? ` data-said="${esc(JSON.stringify(spoken))}"` : ''} data-still="${!!inner?.still}" data-face="${(inner ? prints.map((p) => p.face) : [faceOf(scene.items) ?? 0.38, ...prints.map((p) => p.face)]).join(',')}"></canvas>${inked || trick === 'count' ? '<i style="position:absolute;opacity:0;font:400 10px Anton">0</i><i style="position:absolute;opacity:0;font:800 10px Inter">0</i><i style="position:absolute;opacity:0;font:400 10px Instrument Serif">0</i><i style="position:absolute;opacity:0;font:700 10px JetBrains Mono">0</i>' : ''}` : '';
  const set = low && scene.visual === 'footage' && !insertOf(scene.items) && (!cards || roomy(trick)) ? placeOf(scene.items) ?? (z.wide ? null : (trickNamed(trick ?? '') as { place?: number } | undefined)?.place ?? null) : low && scene.visual === 'footage' && !insertOf(scene.items) ? placeOf(scene.items) : null, under = Math.min(1 - f.safe.bottom, (set ?? 0) + 0.12);
  const box = set !== null ? { x: f.w * f.safe.left, y: f.h * (set - 0.12), w: f.w * (1 - f.safe.left - f.safe.right), h: f.h * (under - set + 0.12) } : low ? { x: f.w * f.safe.left, y: f.h * 0.56, w: f.w * (1 - f.safe.left - f.safe.right), h: f.h * (1 - f.safe.bottom - 0.56) } : only ? { x: z.text.x, y: f.h * f.safe.top, w: f.w * (1 - f.safe.left - f.safe.right), h: f.h * (1 - f.safe.top - f.safe.bottom) } : z.text;
  let art = ''; const carded = only && scene.items.includes(MARK);
  const demo = scene.visual === 'demo';
  if (demo) {
    const steps = scene.items.flatMap((i) => { const m = /^\s*([\d.]+)\s+([\d.]+)\s*(?:\|(.*))?$/.exec(i); return m ? [[Math.min(100, Number(m[1])) / 100, Math.min(100, Number(m[2])) / 100, (m[3] ?? '').trim()]] : []; });
    const w = z.wide ? z.art.w : f.w * 0.92, x0 = z.wide ? z.art.x : f.w * 0.04, bar = Math.round(Math.min(f.w, f.h) * 0.05), id = scene.assets[0];
    const shot = back?.html ?? (id ? `<img src="${esc(src(id))}" alt="">` : `<div style="display:grid;place-items:center;font-size:40px;color:#59606b">Add your screen recording</div>`);
    art = `<div class="demo" data-demo data-steps="${esc(JSON.stringify(steps))}" data-max="${z.art.h - bar}" style="left:${x0}px;top:${z.art.y}px;width:${w}px"><div class="chrome" style="height:${bar}px"><i></i><i></i><i></i></div><div class="view" style="width:${w}px;height:${Math.min(z.art.h - bar, w * 1.1)}px"><div class="shot">${shot}</div><b class="ripple" style="background:${brand.colors.accent}"></b><svg class="cursor" viewBox="0 0 24 24"><path d="M5 2l14 11h-7l-3.5 8z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="chip"></span></div></div>`;
  }
  if (!back && !only && !demo && scene.visual !== 'footage') {
    const ps = pieces(scene, brand, src), k = Math.min(z.art.w / 960, z.art.h / 1000);
    art = `<div class="art" style="left:${z.art.x + z.art.w / 2 - 480 * k}px;top:${z.art.y + z.art.h / 2 - 500 * k}px;width:960px;height:1000px;transform:scale(${k});transform-origin:0 0">${places(scene, ps, z.wide).filter((pl) => ps[pl.n]).map((pl) => `<div class="pc" data-from="${pl.from}" data-at="${pl.at}" data-x="${pl.x}" data-y="${pl.y}" data-s="${pl.s}" data-r="${pl.r ?? 0}" data-rx="${pl.rx ?? 0}" data-ry="${pl.ry ?? 0}">${prop(ps[pl.n]!, pl)}</div>`).join('')}</div>`;
  }
  const own = !back && scene.visual === 'footage' ? (scene.assets[0] ? `${scene.items.includes(WHOLE) ? `<img src="${esc(src(scene.assets[0]))}" alt="" style="filter:blur(${f.w / 30}px);transform:scale(1.15)"><div style="background:rgba(0,0,0,.35)"></div>` : ''}<img src="${esc(src(scene.assets[0]))}" alt=""${scene.items.includes(WHOLE) ? ' style="object-fit:contain;object-position:center"' : ''}>` : `<div style="background:#33383c;color:#fff;display:grid;place-items:center;font-size:40px">Add your photo or video</div>`) : '';
  const behind = photo ? `<img src="${esc(src(photo))}" alt="" style="object-position:${scene.focus ?? 'center'}">` : '';
  // Props sit on top of a photo, so it is dimmed all over. Words alone only need the top kept dark.
  const veil = spoken ? '' : photo && !only ? '<div style="background:rgba(0,0,0,.55)"></div>' : photo && only ? '<div style="background:rgba(0,0,0,.5)"></div>' : low && (cinema || x.id === 'captions-clean' || x.id === 'captions-serif' || x.id === 'captions-glow') ? ((scene.headline || scene.sub) && !(scene.items.includes(WHOLE) && cards && !cards.words) ? '<div style="background:linear-gradient(transparent 42%,rgba(0,0,0,.34) 62%,rgba(0,0,0,.58))"></div>' : '') : film && !low ? `<div style="background:${z.wide ? 'linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.5) 42%,transparent 66%)' : 'linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,.5) 34%,transparent 52%)'}"></div>` : '';
  const tint = back?.tint && !demo ? `<div style="background:${z.wide ? `linear-gradient(90deg,${back.tint}f2 26%,${back.tint}99 42%,${back.tint}00 50%)` : `linear-gradient(${back.tint}f2 ${(z.text.y + z.text.h * 0.6) / f.h * 100}%,${back.tint}00 ${(z.text.y + z.text.h * 1.35) / f.h * 100}%)`}"></div>` : '';
  // With the key words standing behind the person, the caption itself stays quiet.
  const stands = scene.visual === 'footage' && back && !cards?.paper ? behindOf(scene.items) : '', beat = low && scene.visual === 'footage' && scene.headline && !insertOf(scene.items) && !stands ? beatOf(scene.items) : null;
  const base = Math.min(f.w, f.h) / 1080, card = scene.visual === 'footage' && !cards ? readCard(scene.items) : null;
  if (card) { const top = f.h * Math.max(f.safe.top, 0.1); art += graphicHtml(card, { esc, font: FONT[brand.font], accent: mark, frame: contrast(brand.colors.primary, '#ffffff') >= 7 ? brand.colors.primary : blend(brand.colors.primary, '#000000', 0.6), pic: src, pics: scene.assets.slice(1), f, base, zone: z.wide ? { x: f.w * 0.52, y: top, w: f.w * 0.42, h: f.h * 0.8 } : { x: f.w * 0.06, y: scene.headline ? top : f.h * 0.34, w: f.w * 0.88, h: scene.headline ? f.h * 0.54 - top : f.h * (0.66 - Math.max(0, f.safe.bottom - 0.2)) } }); }
  const drift = scene.items.find((i) => i.startsWith(DRIFT))?.slice(DRIFT.length), moment = !drift && scene.visual === 'footage' && scene.items[0] === HOLD && !cards?.paper && !insertOf(scene.items) ? momentOf(scene) : null;
  return `<div class="st s-${x.id}${x.id.startsWith('loop-') ? ' s-loop' : ''}${cinema ? ` s-film v-${scene.visual}` : ''}${caps && low ? ' on-clip' : ''}${carded ? ' s-card' : ''}${beat ? ` bt bt-${beat.role}` : ''}${card?.kind === 'window' && !z.wide ? ' on-color' : ''} t-${scene.tone}" data-anim="${x.anim}"${scene.visual === 'footage' && !cards?.paper ? ' data-clip' : ''} style="width:${f.w}px;height:${f.h}px;background:${pal.bg}${caps || beat ? `;--a:${mark}` : ''}"><div class="bg${cards ? ' face' : ''}"${cards ? ` style="--face:${(cropOf(scene.items, cards.picture) * 100).toFixed(1)}%;inset:auto;left:${cards.picture.x}px;top:${cards.picture.y}px;width:${cards.picture.w}px;height:${cards.picture.h}px${cards.zoom > 1 ? `;scale:${cards.zoom}` : ''}"` : ''}${moment ? ` data-near="${moment.at},${moment.nearer}"` : drawn(trick) ? '' : drift ? ` data-push="${esc(drift)}"` : scene.items[0] === HOLD && media ? '' : ' data-push'}>${demo ? '' : back?.html ?? (behind || own)}${over}${stands ? `<canvas class="bh" data-words="${esc(stands)}" data-at="${momentOf(scene)?.at ?? 0.1}"></canvas>` : ''}</div>${veil || tint ? `<div class="bg">${veil}${tint}</div>` : ''}${x.id !== 'studio' && !film ? '<div class="fx-l"></div>' : ''}${wide ? `<div class="bar" style="top:0;height:${f.h * (z.wide ? 0.09 : 0.14)}px"></div><div class="bar" style="bottom:0;height:${f.h * (z.wide ? 0.09 : Math.max(0.14, f.safe.bottom - 0.03))}px"></div>` : ''}${cards?.html ?? ''}${art}
<div class="tx" data-fit style="${(cards && !cards.words) || inked ? 'display:none;' : ''}left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;justify-content:${set !== null ? 'center' : low ? 'flex-end' : z.wide || only ? 'center' : 'flex-start'};color:${text}">${(cinema || carded) && only && brand.logo ? `<img class="mk" style="height:${150 * base}px" src="${esc(src(brand.logo))}" alt="">` : ''}${beat?.role === 'steps' && beat.n ? `<b class="bn" style="font-size:${64 * base}px">${beat.n}</b>` : ''}<h2 class="hl" data-size="${(only ? 150 : z.wide ? 104 : 112) * base * (x.id === 'bigtype' ? 1.5 : x.id === 'editorial' ? 1.16 : x.id === 'typed' || x.id === 'assemble' ? 1.3 : x.id === 'cinema' ? 1.3 : x.id === 'cinema-clean' ? 0.75 : x.id === 'cinema-poster' ? 1.45 : x.id === 'cinema-wide' ? (only ? 1.1 : 0.62) : caps && low ? (CLIP_SIZE[x.id] ?? 1) * (card?.kind === 'window' ? 1.25 : 1) * (beat ? BEAT_SIZE[beat.role] : 1) : beat ? BEAT_SIZE[beat.role] : 1)}" style="font:${FONT[brand.font]};font-size:${(only ? 150 : 104) * base}px;line-height:1.02">${headline(scene.headline, mark, scene.items.find((i) => i.startsWith(SAID))?.slice(SAID.length).split(' '), beat?.role === 'contrast' ? struck(scene.headline) : null)}</h2>${scene.sub ? `<p class="sb" data-sub style="font-size:${(cinema && film ? 36 : 44) * base}px;${only && scene.role === 'Review' ? `margin-top:${44 * base}px;` : ''}color:${film ? '#fff' : pal.soft}">${esc(clean(scene.sub))}</p>` : ''}</div></div>`;
}

/** Shows a tall picture whole in a wide frame, over a soft copy of itself, and keeps the words beside it. `data-clip="w,h"` is a clip whose frames are already placed. */
function place(st: HTMLElement) {
  const m = st.querySelector<HTMLImageElement & HTMLVideoElement>('.bg>img:not([data-soft]),.bg>video:not([data-soft])'), placed = st.dataset.clip, [w, h] = placed ? placed.split(',').map(Number) : [m?.naturalWidth || m?.videoWidth || 0, m?.naturalHeight || m?.videoHeight || 0];
  const W = st.offsetWidth, H = st.offsetHeight, at = seat(W, H, w!, h!); if (!at) return;
  if (!placed && m && !st.querySelector('[data-soft]')) {
    const soft = m.cloneNode() as HTMLElement; soft.dataset.soft = ''; soft.style.cssText = 'filter:blur(40px) brightness(.55);transform:scale(1.12)'; m.before(soft);
    m.style.cssText = `inset:auto;left:${at.x}px;top:0;width:${at.width}px;height:${H}px`;
  }
  const tx = st.querySelector<HTMLElement>('.tx'); if (!tx || W <= H * 1.2) return;
  const left = parseFloat(tx.style.left), room = at.x - left - W * 0.04; if (parseFloat(tx.style.width) <= room) return;
  Object.assign(tx.style, { width: `${room}px`, top: `${H * 0.1}px`, height: `${H * 0.8}px`, justifyContent: 'center' });
}
/** Shrinks the words until they fit the safe area. Runs in the page after the fonts load. */
export function fitText(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-clip]').forEach(place); fitDepth(root);
  for (const box of root.querySelectorAll<HTMLElement>('[data-fit]')) {
    const h = box.querySelector<HTMLElement>('.hl'), sub = box.querySelector<HTMLElement>('.sb'), logo = box.querySelector<HTMLElement>('.mk'), count = box.querySelector<HTMLElement>('.bn'); if (!h) continue;
    let px = Number(h.dataset.size); const least = px * 0.42;
    const over = () => h.offsetHeight + (sub ? sub.offsetHeight + px * 0.35 : 0) + (logo ? logo.offsetHeight * 1.5 : 0) + (count ? count.offsetHeight * 1.3 : 0) > box.clientHeight || h.scrollWidth > box.clientWidth + 1;
    h.style.fontSize = `${px}px`; while (px > least && over()) h.style.fontSize = `${(px *= 0.95)}px`;
  }
}
/** The whole line stays, and the voice moves through it. Words nobody said, on a silent clip, go at reading pace. */
function poseVoice(root: ParentNode, t: number, total: number, box: boolean) {
  const words = [...root.querySelectorAll<HTMLElement>('.hl [data-word]')]; if (!words.length) return; const n = words.length, each = Math.min(0.42, (total * 0.85) / n), at = (i: number) => (words[i]!.dataset.t === undefined ? i * each : Number(words[i]!.dataset.t) - 0.05);
  let now = -1; words.forEach((w, i) => { if (at(i) <= t) now = i; }); words.forEach((w, i) => { w.toggleAttribute('data-past', i <= now); w.toggleAttribute('data-now', i === now); });
  const h = words[0]!.closest<HTMLElement>('.hl')!; h.style.opacity = String(Math.min(1, 0.2 + t / 0.12)); if (!box) return;
  let b = h.querySelector<HTMLElement>('.chase'); if (!b) { b = document.createElement('i'); b.className = 'chase'; h.prepend(b); }
  b.style.opacity = now < 0 ? '0' : '1'; if (now < 0) return;
  // The word before is where the box comes from. On a new line it does not cross the whole picture.
  const place = (i: number) => { const w = words[i]!.parentElement!; return { x: w.offsetLeft, y: w.offsetTop, w: w.offsetWidth, h: w.offsetHeight }; }, c = place(now), from = now ? place(now - 1) : c, p = Math.abs(from.y - c.y) > c.h * 0.5 ? { ...c, w: c.w * 0.7, x: c.x + c.w * 0.15 } : from, k = 1 - (1 - Math.max(0, Math.min(1, (t - at(now)) / 0.12))) ** 3, mix = (a: number, z: number) => a + (z - a) * k, side = c.h * 0.13;
  // A word turns dark only once the box is behind it.
  words[now]!.toggleAttribute('data-now', k > 0.85);
  b.style.width = `${mix(p.w, c.w) + side * 2}px`; b.style.height = `${mix(p.h, c.h)}px`; b.style.transform = `translate(${mix(p.x, c.x) - side}px,${mix(p.y, c.y)}px) scale(${1 + 0.06 * Math.sin(Math.PI * k)})`;
}
/** Puts every moving part where it belongs `t` seconds into a scene that lasts `total` seconds. */
export function pose(root: ParentNode, t: number, total: number) {
  const cl = (x: number) => Math.max(0, Math.min(1, x)), out = (x: number) => 1 - (1 - cl(x)) ** 4, back = (x: number) => { const y = cl(x) - 1; return 1 + 2.2 * y ** 3 + 1.2 * y ** 2; };
  if (root.querySelector('[data-depth]')) return poseDepth(root, t, total);
  const anim = root.querySelector<HTMLElement>('.st')?.dataset.anim ?? 'rise';
  if (anim !== 'sing' && anim !== 'chase') root.querySelectorAll<HTMLElement>('[data-word]').forEach((w, i) => {
    // A word that was really said comes up as it is said, a blink early.
    const said = w.dataset.t === undefined ? undefined : t - Number(w.dataset.t) + 0.05, u = said === undefined ? (t - 0.04 - i * 0.07) / 0.5 : said / 0.24, k = out(u), st = w.style;
    if (said !== undefined && (anim === 'type' || anim === 'fade')) { st.opacity = anim === 'type' ? (said >= 0 ? '1' : '0') : String(k); st.transform = ''; }
    else if (anim === 'type') st.opacity = t >= 0.05 + i * 0.16 ? '1' : '0';
    else if (anim === 'fade') { st.opacity = String(out((t - 0.05 - i * 0.1) / 0.8)); st.transform = `translateY(${(1 - out((t - 0.05 - i * 0.1) / 0.8)) * 22}%)`; }
    else if (anim === 'punch') { st.opacity = u > 0 ? '1' : '0'; st.transform = `scale(${1 + (1 - k) * 0.9})`; }
    else if (anim === 'pop') { st.opacity = u > 0 ? '1' : '0'; st.transform = `scale(${Math.max(0.001, back(u))}) rotate(${(1 - k) * (i % 2 ? 7 : -7)}deg)`; }
    else if (anim === 'blur') { st.opacity = String(k); st.filter = k < 1 ? `blur(${(1 - k) * 18}px)` : ''; }
    else if (anim === 'build') { const v = out((t - i * 0.2) / 0.18); st.opacity = String(i === 0 ? 1 : v); st.transform = `translateY(${(1 - v) * (i === 0 ? 0 : 18)}%)`; }
    else if (anim === 'assemble') { const v = out((t - i * 0.05) / 0.6), j = 1 - v; st.opacity = String(0.35 + 0.65 * v); st.transform = `translate(${(((i * 37) % 11) - 5) * 70 * j}px,${(((i * 53 + 3) % 9) - 4) * 150 * j}px)`; }
    else if (anim === 'slide') { st.transform = `translateX(${(1 - k) * -105}%)`; st.opacity = String(cl(u * 2)); }
    else st.transform = `translateY(${(1 - k) * 118}%)`;
  });
  if (anim === 'sing' || anim === 'chase') poseVoice(root, t, total, anim === 'chase');
  root.querySelectorAll<HTMLElement>('[data-sub]').forEach((s) => { s.style.opacity = String(s.closest('.s-film:not(.v-words)') ? out((t - 0.02) / 0.3) : out((t - 0.55) / 0.5)); });
  // Product demo: the camera moves to each marked spot, the cursor follows and clicks.
  root.querySelectorAll<HTMLElement>('[data-demo]').forEach((d) => {
    const view = d.querySelector<HTMLElement>('.view')!, shot = d.querySelector<HTMLElement>('.shot')!, m = shot.firstElementChild as HTMLImageElement & HTMLVideoElement;
    const iw = m?.naturalWidth || m?.videoWidth || 1600, ih = m?.naturalHeight || m?.videoHeight || 1000, W = view.clientWidth || 1000, max = Number(d.dataset.max);
    const H = Math.min(max, Math.max((W * ih) / iw, W * 0.95)); view.style.height = `${H}px`;
    const fit = Math.min(W / iw, H / ih), close = fit * Math.min(2.6, Math.max(1.7, Math.max(W / iw, H / ih) / fit)), steps = JSON.parse(d.dataset.steps ?? '[]') as Array<[number, number, string]>;
    const ease = (x: number) => { const y = cl(x); return y < 0.5 ? 4 * y ** 3 : 1 - (-2 * y + 2) ** 3 / 2; };
    const at = (k: number) => { const step = steps[k]; const z = step ? close : fit, px = step ? step[0] : 0.5, py = step ? step[1] : 0.5; const place = (size: number, room: number, p: number) => (size <= room ? (room - size) / 2 : Math.min(0, Math.max(room - size, room / 2 - p * size))); const x = place(iw * z, W, px), y = place(ih * z, H, py); return { z, x, y, cx: step ? x + px * iw * z : W * 0.82, cy: step ? y + py * ih * z : H * 0.9 }; };
    const lead = 0.35, slot = steps.length ? Math.max(0.6, (total - lead) / steps.length) : total, k = steps.length && t >= lead ? Math.min(steps.length - 1, Math.floor((t - lead) / slot)) : -1, since = t - lead - k * slot;
    const a = at(k - 1), b = at(k), e = k < 0 ? 0 : ease(since / Math.min(0.55, slot * 0.6)), mix = (p: number, q: number) => p + (q - p) * e;
    const drift = steps.length ? 1 : 1 + 0.12 * cl(t / total), z = mix(a.z, b.z) * drift, x = mix(a.x, b.x) - (iw * mix(a.z, b.z) * (drift - 1)) / 2, y = mix(a.y, b.y) - (ih * mix(a.z, b.z) * (drift - 1)) / 2;
    shot.style.width = `${iw * z}px`; shot.style.height = `${ih * z}px`; shot.style.transform = `translate(${x}px,${y}px)`;
    const cursor = d.querySelector<SVGElement>('.cursor')!, ripple = d.querySelector<HTMLElement>('.ripple')!, chip = d.querySelector<HTMLElement>('.chip')!, click = k < 0 ? 0 : (since - Math.min(0.6, slot * 0.65)) / 0.4, cx = mix(a.cx, b.cx), cy = mix(a.cy, b.cy);
    cursor.style.display = steps.length ? '' : 'none'; cursor.style.transform = `translate(${cx - 14}px,${cy - 6}px) scale(${click > 0 && click < 0.5 ? 0.85 : 1})`;
    ripple.style.opacity = click > 0 && click < 1 ? String(0.55 * (1 - click)) : '0'; ripple.style.transform = `translate(${cx}px,${cy}px) scale(${0.3 + cl(click) * 1.2})`;
    const label = steps[k]?.[2] ?? ''; chip.textContent = label; chip.style.opacity = label ? String(cl(since / 0.3)) : '0';
  });
  // The underline draws once the whole sentence is in.
  if (anim === 'build') { const marks = root.querySelectorAll<HTMLElement>('[data-hl]'), start = root.querySelectorAll('[data-word]').length * 0.2; marks.forEach((m, i) => m.style.setProperty('--u', `${out((t - start - i * 0.22) / 0.25) * 100}%`)); }
  // Big type: one giant word at a time, then the whole line.
  if (anim === 'punch') {
    const boxes = [...root.querySelectorAll<HTMLElement>('.hl .w')], tx = root.querySelector<HTMLElement>('.tx');
    if (tx && boxes.length > 1 && boxes.length <= 8 && !root.querySelector('.pc') && !root.querySelector('[data-push] img,[data-push] video')) {
      const said = boxes.map((b) => (b.firstElementChild as HTMLElement).dataset.t), heard = said.every((x) => x !== undefined), each = Math.min(0.42, (total * 0.6) / boxes.length), n = heard ? Math.max(0, said.findLastIndex((x) => Number(x) <= t + 0.05)) : Math.floor(t / each), since = heard ? t + 0.05 - Number(said[n]) : t - n * each, solo = heard || n < boxes.length;
      tx.style.alignItems = solo ? 'center' : ''; if (solo) tx.querySelectorAll<HTMLElement>('[data-sub]').forEach((s) => { s.style.opacity = '0'; });
      boxes.forEach((b, i) => {
        b.style.display = !solo || i === n ? '' : 'none'; const word = b.firstElementChild as HTMLElement;
        if (solo && i === n) { const fit = Math.min(2.4, (tx.clientWidth * 0.96) / Math.max(1, b.offsetWidth)), k = out(since / 0.16); word.style.opacity = '1'; word.style.transform = `scale(${fit * (1.35 - 0.35 * k)}) rotate(${i % 2 ? 2 : -2}deg)`; }
        else if (!solo) { const k = out((t - boxes.length * each) / 0.25); word.style.opacity = '1'; word.style.transform = `scale(${1 + (1 - k) * 0.25})`; }
      });
    }
  }
  poseGraphics(root, t, total);
  poseInserts(root, t, total);
  poseTricks(root, t, total);
  poseBeats(root, t);
  root.querySelectorAll<HTMLElement>('[data-near]').forEach((b) => { const [at, nearer] = b.dataset.near!.split(',').map(Number); b.style.transformOrigin = '50% 36%'; b.style.transform = `scale(${zoomAt({ at: at!, nearer: nearer! }, t)})`; });
  // Nothing sits still: the line keeps growing and the texture keeps drifting.
  const along = cl(t / total);
  root.querySelectorAll<HTMLElement>('.hl').forEach((h) => { const mid = getComputedStyle(h).textAlign === 'center'; h.style.transform = `scale(${1 + (mid ? 0.07 : 0.03) * along})`; h.style.transformOrigin = mid ? '50% 50%' : '0 50%'; });
  root.querySelectorAll<HTMLElement>('.fx-l').forEach((l) => { l.style.transform = `translateY(${-60 * along}px) scale(1.12)`; });
  root.querySelectorAll<HTMLElement>('[data-push]').forEach((b) => { const [a, z] = (b.dataset.push || '0 0.5').split(' ').map(Number) as [number, number]; b.style.transform = `scale(${1 + 0.1 * (a + (z - a) * cl(t / total))})`; });
  root.querySelectorAll<HTMLElement>('.pc').forEach((el) => {
    const d = el.dataset, n = (k: string) => Number(d[k]), u = (t - n('at')) / 0.6, k = d.from === 'pop' ? back(u) : out(u), j = 1 - k, drift = cl(t / total);
    const dx = d.from === 'left' ? -900 * j : d.from === 'right' ? 900 * j : 0, dy = d.from === 'up' ? 900 * j : d.from === 'drop' ? -900 * j : 0, s = n('s') * (d.from === 'pop' ? Math.max(0.001, k) : 1) * (1 + 0.03 * drift);
    el.style.transform = `translate(${n('x') + dx}px,${n('y') + dy}px) translate(-50%,-50%) rotate(${n('r') + j * (d.from === 'drop' ? 18 : 0)}deg) rotateX(${n('rx')}deg) rotateY(${n('ry') * (1 - 0.7 * drift)}deg) scale(${s})`; el.style.opacity = u <= 0 ? '0' : '1';
  });
}
