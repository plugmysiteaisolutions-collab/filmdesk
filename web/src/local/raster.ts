import instrument from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?url';
import instrumentExt from '@fontsource/instrument-serif/files/instrument-serif-latin-ext-400-normal.woff2?url';
import instrumentItalic from '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2?url';
import jetbrains from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2?url';
import jetbrainsExt from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-700-normal.woff2?url';
import space from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2?url';
import spaceExt from '@fontsource/space-grotesk/files/space-grotesk-latin-ext-700-normal.woff2?url';
import sora from '@fontsource/sora/files/sora-latin-800-normal.woff2?url';
import soraExt from '@fontsource/sora/files/sora-latin-ext-800-normal.woff2?url';
import bricolage from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2?url';
import bricolageExt from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-ext-800-normal.woff2?url';
import spacemono from '@fontsource/space-mono/files/space-mono-latin-700-normal.woff2?url';
import spacemonoExt from '@fontsource/space-mono/files/space-mono-latin-ext-700-normal.woff2?url';
import anton from '@fontsource/anton/files/anton-latin-400-normal.woff2?url';
import antonExt from '@fontsource/anton/files/anton-latin-ext-400-normal.woff2?url';
import caveat from '@fontsource/caveat/files/caveat-latin-700-normal.woff2?url';
import inter5 from '@fontsource/inter/files/inter-latin-500-normal.woff2?url';
import inter5Ext from '@fontsource/inter/files/inter-latin-ext-500-normal.woff2?url';
import inter7 from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
import inter7Ext from '@fontsource/inter/files/inter-latin-ext-700-normal.woff2?url';
import montserrat from '@fontsource/montserrat/files/montserrat-latin-800-normal.woff2?url';
import montserratExt from '@fontsource/montserrat/files/montserrat-latin-ext-800-normal.woff2?url';
import outfit from '@fontsource/outfit/files/outfit-latin-800-normal.woff2?url';
import outfitExt from '@fontsource/outfit/files/outfit-latin-ext-800-normal.woff2?url';

const FACES: Array<[family: string, weight: number, latin: string, more?: string, slant?: string]> = [['Outfit', 800, outfit, outfitExt], ['Montserrat', 800, montserrat, montserratExt], ['Anton', 400, anton, antonExt], ['Inter', 500, inter5, inter5Ext], ['Inter', 700, inter7, inter7Ext], ['Caveat', 700, caveat], ['Instrument Serif', 400, instrument, instrumentExt, instrumentItalic], ['JetBrains Mono', 700, jetbrains, jetbrainsExt], ['Space Grotesk', 700, space, spaceExt], ['Sora', 800, sora, soraExt], ['Bricolage Grotesque', 800, bricolage, bricolageExt], ['Space Mono', 700, spacemono, spacemonoExt]];
export const dataUrl = (b: Blob) => new Promise<string>((ok, fail) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => fail(r.error); r.readAsDataURL(b); });
const loaded = new Map<string, Promise<string>>();
const load = (url: string) => { let p = loaded.get(url); if (!p) loaded.set(url, (p = fetch(url).then((r) => { if (!r.ok) throw new Error('A font did not load.'); return r.blob(); }).then(dataUrl))); p.catch(() => loaded.delete(url)); return p; };
/** The fonts a page uses, written into its styles. A picture made from a page cannot load anything itself. */
async function fonts(html: string) {
  const accents = /[\u0100-\u024f\u1e00-\u1eff]/.test(html), out: string[] = [];
  for (const [family, weight, latin, more, slant] of FACES) if (family === 'Inter' || html.includes(family)) { if (slant) out.push(`@font-face{font-family:'${family}';font-style:italic;font-weight:${weight};src:url(${await load(slant)})}`); out.push(`@font-face{font-family:'${family}';font-weight:${weight};src:url(${await load(latin)})}`); if (accents && more) out.push(`@font-face{font-family:'${family}';font-weight:${weight};src:url(${await load(more)});unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+2C60-2C7F}`); }
  return out.join('');
}

/** Safari does not enlarge a page through the drawing's viewBox: the page stayed small in one corner. There, and in every browser on an iPhone, the page itself is zoomed. */
const SAFARI = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium/.test(navigator.userAgent);

/** Draws a page of plain HTML onto a canvas, frame by frame. The same page is on screen in the preview, so the picture matches it. */
export class Painter {
  private host = document.createElement('div'); private start = ''; private img = new Image(); private first = true;
  constructor(readonly w: number, readonly h: number) { this.host.style.cssText = `position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;pointer-events:none`; this.host.setAttribute('aria-hidden', 'true'); document.body.append(this.host); }
  async show(html: string, css: string, fit: (root: ParentNode) => void) {
    this.host.innerHTML = html; this.start = encodeURIComponent(`<style>${await fonts(html)}${css}</style>`); this.first = true;
    await document.fonts.ready; await Promise.all([...this.host.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); fit(this.host); return this.host;
  }
  async paint(c: CanvasRenderingContext2D) {
    const { w, h } = this, { width, height } = c.canvas, page = [...this.host.childNodes].map((n) => new XMLSerializer().serializeToString(n)).join('');
    const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"${SAFARI ? '' : ` viewBox="0 0 ${w} ${h}"`}><foreignObject width="${SAFARI ? width : w}" height="${SAFARI ? height : h}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;height:${h}px${SAFARI ? `;zoom:${width / w}` : ''}">`)}${this.start}${encodeURIComponent(`${page}</div></foreignObject></svg>`)}`;
    this.img.src = src; await this.img.decode(); 
    // Safari paints a new page before its fonts and pictures are ready, so the first one is drawn again.
    if (this.first) { this.first = false; const t = document.createElement('canvas'); t.width = t.height = 8; t.getContext('2d')!.drawImage(this.img, 0, 0, 8, 8); await new Promise((r) => setTimeout(r, 80)); }
    c.drawImage(this.img, 0, 0, width, height);
  }
  close() { this.host.remove(); this.img.src = ''; }
}

/** A picture small enough to be written into every frame. */
export async function inline(b: Blob, max: number) {
  const img = await createImageBitmap(b), k = Math.min(1, max / Math.max(img.width, img.height)); if (k === 1 && b.size < 300_000) return dataUrl(b);
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); img.close(); return b.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/webp', 0.92);
}
export const toBlob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error('The picture could not be saved.'))), type, q));
