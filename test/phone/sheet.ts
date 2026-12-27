import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

/** Prints the pictures of a test run into the build's log as one small image, so the run can be looked at without downloading anything. */
const at = 'out/screens', all = existsSync(at) ? readdirSync(at).filter((f) => f.endsWith('.png')).sort() : [], n = Math.min(8, all.length), W = 270, H = 600;
const pick = Array.from({ length: n }, (_, i) => all[Math.round((i * (all.length - 1)) / Math.max(1, n - 1))]!);
const seen = (await Promise.all(pick.map((f) => sharp(join(at, f)).resize(W, H, { fit: 'inside' }).toBuffer().catch(() => null)))).filter((b) => b !== null);
if (seen.length) {
  const sheet = await sharp({ create: { width: W * seen.length, height: H, channels: 3, background: '#888' } }).composite(seen.map((input, i) => ({ input, left: i * W, top: 0 }))).jpeg({ quality: 62 }).toBuffer();
  console.log(`SHEET ${pick.join(' ')}`); for (const line of sheet.toString('base64').match(/.{1,4000}/g)!) console.log(`SHEET:${line}`);
}
