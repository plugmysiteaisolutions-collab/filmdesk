import type { Brand } from './schema.ts';
import { GOALS, type Pitch, place } from './pitch.ts';

const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Black or white, whichever can be read on this color. */
export const inkOn = (hex: string) => { const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#111111' : '#ffffff'; };
/** Where the button goes. Only web addresses and phone numbers, never a script. */
export function target(link: string): string {
  const raw = link.trim(); if (!raw) return ''; if (/^[+\d(][\d\s().-]{5,}$/.test(raw)) return `tel:${raw.replace(/[^\d+]/g, '')}`;
  try { const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); return u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
}
/** The page behind the ad as one file. It says what the ad said, asks for one thing, and loads nothing from anywhere else. */
export function landingPage(p: Pitch, brand: Pick<Brand, 'name' | 'website' | 'colors'>): string {
  const to = target(p.ask.link || brand.website), c = brand.colors, name = safe(brand.name.replaceAll('*', '')), press = to ? `<a class="b" href="${safe(to)}">${safe(p.page.button)}</a>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(p.page.headline)} | ${name}</title><meta name="description" content="${safe(p.page.intro)}"><style>*{box-sizing:border-box}body{margin:0;font:18px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:${c.ink};background:${c.paper}}main{max-width:760px;margin:auto;padding:28px 22px 80px}.n{font-weight:700;margin:0 0 12vh}h1{font-size:clamp(40px,9vw,84px);line-height:1;letter-spacing:-.045em;margin:0 0 22px;text-wrap:balance}p{font-size:21px;max-width:36ch;margin:0 0 30px}ul{list-style:none;margin:0 0 40px;padding:0;max-width:520px}li{padding:16px 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent);font-weight:600}.b{display:inline-block;background:${c.accent};color:${inkOn(c.accent)};text-decoration:none;font-weight:700;font-size:20px;padding:18px 30px;border-radius:99px}.b:focus-visible{outline:3px solid ${c.ink};outline-offset:4px}</style></head><body><main><div class="n">${name}</div><h1>${safe(p.page.headline)}</h1><p>${safe(p.page.intro)}</p><ul>${p.page.points.filter((x) => x.trim()).map((x) => `<li>${safe(x)}</li>`).join('')}</ul>${press}</main></body></html>`;
}
const cell = (s: string | number) => { const t = String(s); return `"${(/^[=+\-@\t]/.test(t) ? `'${t}` : t).replaceAll('"', '""')}"`; };
/** Every ad on one line, for a spreadsheet or whoever sets the ads up. */
export function adSheet(p: Pitch, names: Record<string, string>, links: Record<string, string>, daily: Record<string, number | undefined>): string {
  return [['Ad', 'Headline', 'Text', 'Button', 'Link', 'Per day', 'First line', 'Picture'], ...p.ads.map((a) => [names[a.id] ?? a.id, a.headline, a.text, GOALS[p.ask.goal].button, links[a.id] ?? place(p.ask.link), daily[a.id] || '', a.lines[0]!.replaceAll('*', ''), `${a.id}.png`])].map((r) => r.map(cell).join(',')).join('\r\n');
}
