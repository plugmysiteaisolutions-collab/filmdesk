/** How long a moving picture lasts, in seconds. */
export const MOVE = 6;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export type Moving = (t: number) => void;

/**
 * Makes a drawn picture move. An ad starts close on its big line, the words land one by one, and the camera pulls back to show what they are written on.
 * Any other layout keeps still while its lines arrive in reading order. Call it after `fitCard`, with the words at their final size.
 */
export function mover(root: ParentNode, close: boolean): Moving {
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
