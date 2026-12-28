import type { Film } from '../api.ts';
import { access } from '../trial.ts';
import { isOwner } from '../ticket.ts';

const WORDS = 'Made with GetFilmdesk';
/** Whether what is made now carries our mark: on the free trial it does. A plan, a bought website ad and our own team make clean files. */
export async function needMark(film?: Pick<Film, 'site'>) { const a = access(); return !(a.paid || a.ad || film?.site || (await isOwner())); }

/** The mark, drawn once and laid over every frame. `top` is the first line kept for the film's own words, so the mark sits above it and never covers them. `low` puts it at the bottom, for pictures that begin with a title at the very top. */
export async function marker(W: number, H: number, top: number, low = false) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, size = Math.round(Math.min(Math.min(W, H) * 0.027, top ? top / 2.7 : W)), font = `600 ${size}px "Geist Variable", system-ui, sans-serif`;
  await document.fonts.load(font, WORDS).catch(() => {});
  x.font = font; const h = Math.round(size * 2.1), w = Math.ceil(x.measureText(WORDS).width + size * 1.8); c.width = w; c.height = h;
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(18,18,18,.62)'; x.beginPath(); x.roundRect(0, 0, w, h, h / 2); x.fill(); x.fillStyle = '#fff'; x.fillText(WORDS, w / 2, h * 0.53);
  const y = low ? H - h - size * 0.6 : top ? Math.max(0, top - h - size * 0.4) : size * 0.6;
  return (to: CanvasRenderingContext2D) => to.drawImage(c, Math.round((W - w) / 2), Math.round(y));
}
