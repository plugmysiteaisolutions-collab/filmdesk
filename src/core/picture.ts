import { z } from 'zod';

/** How someone's own photo is framed and colored. The file is never changed; these are applied each time it is drawn. */
const dial = z.number().min(-100).max(100).default(0);
export const Photo = z.object({
  zoom: z.number().min(1).max(4).default(1), x: z.number().min(0).max(100).default(50), y: z.number().min(0).max(100).default(50),
  turn: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0), flip: z.boolean().default(false),
  bright: dial, contrast: dial, color: dial, warmth: dial, shadows: dial, vignette: z.number().min(0).max(100).default(0),
});
export type Photo = z.infer<typeof Photo>;
type Tune = Pick<Photo, 'bright' | 'contrast' | 'color' | 'warmth' | 'shadows' | 'vignette'>;
const flat: Tune = { bright: 0, contrast: 0, color: 0, warmth: 0, shadows: 0, vignette: 0 };
export const LOOKS: Array<{ id: string; name: string; tune: Tune }> = ([
  ['original', 'Original', {}], ['bright', 'Bright', { bright: 14, shadows: 30, color: 8 }], ['punchy', 'Punchy', { contrast: 26, color: 28 }], ['warm', 'Warm', { warmth: 35, color: 8 }],
  ['cool', 'Cool', { warmth: -32, contrast: 8 }], ['mono', 'Black and white', { color: -100, contrast: 18 }], ['film', 'Film', { contrast: -12, color: -18, warmth: 18, shadows: 26, vignette: 35 }], ['moody', 'Moody', { bright: -16, contrast: 24, color: -12, vignette: 55 }],
] as const).map(([id, name, t]) => ({ id, name, tune: { ...flat, ...t } }));

/** Colors the pixels in place. Written out here because not every browser can filter a canvas. */
export function tune(data: Uint8ClampedArray, width: number, height: number, t: Tune) {
  if (Object.keys(flat).every((k) => !t[k as keyof Tune])) return;
  const b = t.bright * 1.1, c = 1 + t.contrast / 100, s = 1 + t.color / 100, w = t.warmth * 0.45, lift = t.shadows * 0.9, v = t.vignette / 100, cx = width / 2, cy = height / 2, far = cx * cx + cy * cy;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    let r = data[i]!, g = data[i + 1]!, bl = data[i + 2]!;
    const light = 0.299 * r + 0.587 * g + 0.114 * bl, dark = lift * (1 - light / 255) ** 2;
    r = (r - 128) * c + 128 + b + dark + w; g = (g - 128) * c + 128 + b + dark; bl = (bl - 128) * c + 128 + b + dark - w;
    const grey = 0.299 * r + 0.587 * g + 0.114 * bl; r = grey + (r - grey) * s; g = grey + (g - grey) * s; bl = grey + (bl - grey) * s;
    if (v) { const dx = (p % width) - cx, dy = Math.floor(p / width) - cy, k = 1 - v * ((dx * dx + dy * dy) / far) ** 1.4 * 0.85; r *= k; g *= k; bl *= k; }
    data[i] = r; data[i + 1] = g; data[i + 2] = bl;
  }
}
