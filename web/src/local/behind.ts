import type { ImageSegmenter } from '@mediapipe/tasks-vision';

/**
 * Big words that stand behind the person. The words are drawn over the picture, and the person is cut out of the same
 * picture and drawn on top again. Everything runs in the visitor's browser: the cutter is served from this site.
 */
type Ctx = CanvasRenderingContext2D;
export type Spot = { lines: string[]; px: number; x: number; y: number; ink: string };
export type Behind = {
  /** Finds room for the words. Null when there is nobody, or when too much of the words would be hidden. */ spot: (c: Ctx, words: string, safe: { top: number; left: number; right: number }) => Spot | null;
  /** `since` is the time from when the words are said, in seconds. */ draw: (c: Ctx, s: Spot, since: number) => void;
  /** Forgets the last picture, for a new cut. */ cut: () => void;
};
const LONG = 512, FACE = '400 100px Anton', LEAD = 1.06;
let engine: Promise<ImageSegmenter> | undefined;
const load = () => (engine ??= import('@mediapipe/tasks-vision').then((m) => m.ImageSegmenter.createFromOptions({ wasmLoaderPath: '/cut/vision_wasm_internal.js', wasmBinaryPath: '/cut/vision_wasm_internal.wasm' }, { baseOptions: { modelAssetPath: '/cut/person.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false })).catch((e: unknown) => { engine = undefined; throw e; }));

export async function behind(): Promise<Behind> {
  const seg = await load(); await document.fonts.load(FACE); const canvas = () => { const x = document.createElement('canvas'); return { x, c: x.getContext('2d', { willReadFrequently: true })! }; }, small = canvas(), mask = canvas(), person = canvas(); let last: Float32Array | null = null;
  const look = (c: Ctx) => {
    const k = LONG / Math.max(c.canvas.width, c.canvas.height), w = Math.round(c.canvas.width * k), h = Math.round(c.canvas.height * k); if (small.x.width !== w || small.x.height !== h) { small.x.width = mask.x.width = w; small.x.height = mask.x.height = h; last = null; }
    small.c.drawImage(c.canvas, 0, 0, w, h); const r = seg.segment(small.x), now = r.confidenceMasks![0]!.getAsFloat32Array().slice(); r.close();
    // A little of the last picture is kept, so the edge does not flicker.
    if (last) for (let i = 0; i < now.length; i++) now[i] = now[i]! * 0.65 + last[i]! * 0.35; last = now; return { now, w, h };
  };
  const sure = (v: number) => Math.max(0, Math.min(1, (v - 0.35) / 0.4));
  return {
    cut: () => { last = null; },
    spot(c, words, safe) {
      const W = c.canvas.width, H = c.canvas.height, { now, w, h } = look(c), room = 1 - 2 * Math.max(safe.left, safe.right), all = words.split(' '), lines = words.length > 9 && all.length > 1 ? [all.slice(0, Math.ceil(all.length / 2)).join(' '), all.slice(Math.ceil(all.length / 2)).join(' ')] : [words];
      c.font = FACE; const widest = Math.max(...lines.map((l) => c.measureText(l).width)) / 100, px = Math.min((W * room) / widest, (H * 0.3) / lines.length), tall = (px * LEAD * lines.length) / H, wide = (widest * px) / W, from = Math.floor((0.5 - wide / 2) * w), to = Math.ceil((0.5 + wide / 2) * w);
      const row = (y: number) => { let n = 0; for (let x = from; x < to; x++) n += sure(now[y * w + x]!); return n / (to - from); }, rows = Array.from({ length: h }, (_, y) => row(y)), head = rows.findIndex((n) => n > 0.06); if (head < 0 || rows.reduce((a, b) => a + b, 0) / h < 0.05) return null;
      // The head covers the lower part of the words. That is what makes them stand behind it.
      const top = Math.max(safe.top, head / h - tall * 0.62), a = Math.round(top * h), b = Math.min(h, Math.round((top + tall) * h)), hidden = rows.slice(a, b).reduce((x, y) => x + y, 0) / Math.max(1, b - a); if (head / h > 0.4 || hidden > 0.42 || hidden < 0.01) return null;
      // Either end of the words has to stay clear, or they can't be guessed.
      const third = Math.round((to - from) / 3), end = (x0: number) => { let n = 0; for (let y = a; y < b; y++) for (let x = x0; x < x0 + third; x++) n += sure(now[y * w + x]!); return n / (third * Math.max(1, b - a)); }; if (Math.max(end(from), end(to - third)) > 0.3) return null;
      const px4 = small.c.getImageData(0, a, w, Math.max(1, b - a)).data; let light = 0, n = 0; for (let i = 0; i < px4.length; i += 16) { const v = 1 - sure(now[a * w + i / 4]!); light += v * (0.2126 * px4[i]! + 0.7152 * px4[i + 1]! + 0.0722 * px4[i + 2]!); n += v; }
      return { lines, px, x: W / 2, y: top * H, ink: n && light / n > 135 ? '#14161d' : '#ffffff' };
    },
    draw(c, s, since) {
      if (since < 0) return; const { now, w, h } = look(c), W = c.canvas.width, H = c.canvas.height, u = Math.min(1, since / 0.24), k = 1 - (1 - u) ** 4;
      if (person.x.width !== W || person.x.height !== H) { person.x.width = W; person.x.height = H; } const d = mask.c.createImageData(w, h); for (let i = 0; i < now.length; i++) d.data[i * 4 + 3] = sure(now[i]!) * 255; mask.c.putImageData(d, 0, 0);
      person.c.globalCompositeOperation = 'copy'; person.c.drawImage(c.canvas, 0, 0); person.c.globalCompositeOperation = 'destination-in'; person.c.imageSmoothingQuality = 'high'; person.c.drawImage(mask.x, 0, 0, W, H);
      c.save(); c.globalAlpha = Math.min(1, u * 2); c.fillStyle = s.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FACE.replace('100px', `${s.px}px`); const mid = s.y + (s.px * LEAD * s.lines.length) / 2; c.translate(s.x, mid + (1 - k) * s.px * 0.35); c.scale(1.12 - 0.12 * k, 1.12 - 0.12 * k);
      s.lines.forEach((l, i) => c.fillText(l, 0, (i - (s.lines.length - 1) / 2) * s.px * LEAD)); c.restore(); c.drawImage(person.x, 0, 0);
    },
  };
}
