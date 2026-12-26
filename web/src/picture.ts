import { type Photo, tune } from '../../src/core/picture.ts';

const done = new Map<string, Promise<string>>();
/** A photo turned, flipped and colored, as a data address ready to draw. The same one is used on screen and in the saved file. */
export function prepared(url: string, p: Photo, max = 1600): Promise<string> {
  const key = [url, max, p.turn, p.flip, p.bright, p.contrast, p.color, p.warmth, p.shadows, p.vignette].join('|');
  let made = done.get(key);
  if (!made) {
    made = (async () => {
      const blob = await (await fetch(url)).blob(), img = await createImageBitmap(blob), k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k), side = p.turn % 180 !== 0;
      const c = document.createElement('canvas'); c.width = side ? h : w; c.height = side ? w : h;
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.translate(c.width / 2, c.height / 2); g.rotate((p.turn * Math.PI) / 180); g.scale(p.flip ? -1 : 1, 1); g.drawImage(img, -w / 2, -h / 2, w, h); img.close();
      const d = g.getImageData(0, 0, c.width, c.height); tune(d.data, c.width, c.height, p); g.putImageData(d, 0, 0);
      // A PNG may have see-through parts, which a JPEG would turn black.
      return blob.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.92) : c.toDataURL('image/png');
    })();
    done.set(key, made); made.catch(() => done.delete(key));
    if (done.size > 12) done.delete(done.keys().next().value!);
  }
  return made;
}
