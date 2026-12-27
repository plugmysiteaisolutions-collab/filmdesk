import type { Brand, Scene } from '../core/schema.ts';

/** Colors and letters shared by everything that draws a scene. */
export const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
export const lum = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
export const blend = (a: string, b: string, k: number) => { const y = rgb(b); return `#${rgb(a).map((v, i) => Math.round(v + (y[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`; };
export const on = (bg: string, c: Brand['colors']) => (contrast(bg, '#ffffff') >= contrast(bg, c.ink) ? '#ffffff' : c.ink);

export function palette(brand: Brand, tone: Scene['tone']) {
  // Typed line and assemble are light, apart from their color title cards.
  if (tone === 'dark' && (brand.style === 'typed' || brand.style === 'assemble')) tone = 'light';
  // Terminal and glow stay dark, even on their color scenes.
  if (tone === 'bold' && (brand.style === 'terminal' || brand.style === 'glow')) tone = 'dark';
  if (brand.style?.startsWith('loop')) tone = 'dark';
  const c = brand.colors, bg = tone === 'light' ? c.paper : tone === 'bold' ? c.accent : lum(c.primary) < 0.18 ? blend(c.primary, '#000000', 0.35) : c.ink;
  const text = on(bg, c), mark = [c.accent, c.primary, blend(c.accent, '#ffffff', 0.45), blend(c.primary, '#000000', 0.5)].find((x) => contrast(x, bg) >= 3 && contrast(x, text) >= 1.25) ?? text;
  return { bg, text, mark, dark: contrast(bg, '#ffffff') > 4.5, soft: text === '#ffffff' ? 'rgba(255,255,255,.82)' : blend(text, bg, 0.22) };
}

export const FONT: Record<Brand['font'], string> = { outfit: "800 1em 'Outfit'", anton: "400 1em 'Anton'", montserrat: "800 1em 'Montserrat'", inter: "700 1em 'Inter'", instrument: "400 1em 'Instrument Serif'", jetbrains: "700 1em 'JetBrains Mono'", space: "700 1em 'Space Grotesk'", sora: "800 1em 'Sora'", bricolage: "800 1em 'Bricolage Grotesque'", spacemono: "700 1em 'Space Mono'" };
/** Roughly how wide one letter is in each font, as a share of its size. */
export const WIDTH: Record<Brand['font'], number> = { outfit: 0.64, anton: 0.5, montserrat: 0.73, inter: 0.66, instrument: 0.5, jetbrains: 0.68, space: 0.68, sora: 0.76, bricolage: 0.68, spacemono: 0.7 };
