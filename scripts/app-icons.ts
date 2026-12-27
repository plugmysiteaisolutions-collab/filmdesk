import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

/** Draws the app's icons and opening pictures from the logo, in every size the two projects ask for. Run it again only when the logo changes. */
const root = resolve(import.meta.dirname, '..'), res = join(root, 'android/app/src/main/res'), xc = join(root, 'ios/App/App/Assets.xcassets');
const INK = '#151312', ORANGE = '#e8622c', PAPER = '#f4efe8';
/** The logo is an upright film. `tall` is its height as a share of the picture. */
const art = (w: number, h: number, tall: number, back?: string, round = 0) => { const t = Math.min(w, h) * tall, b = t * 0.58; return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${back ? `<rect width="${w}" height="${h}" rx="${round}" fill="${back}"/>` : ''}<rect x="${(w - b) / 2}" y="${(h - t) / 2}" width="${b}" height="${t}" rx="${t * 0.125}" fill="${ORANGE}"/></svg>`); };
const draw = (file: string, svg: Buffer, flat = false) => { const p = sharp(svg); return (flat ? p.flatten({ background: INK }) : p).png().toFile(file); };

for (const [d, n] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]] as const) {
  const at = join(res, `mipmap-${d}`), big = Math.round(n * 2.25);
  await draw(join(at, 'ic_launcher.png'), art(n, n, 0.56, INK, n * 0.22)); await draw(join(at, 'ic_launcher_round.png'), art(n, n, 0.52, INK, n / 2)); await draw(join(at, 'ic_launcher_foreground.png'), art(big, big, 0.36));
}
writeFileSync(join(res, 'values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${INK}</color>\n</resources>\n`);
for (const d of readdirSync(res).filter((x) => /^drawable(-(land|port)-\w+)?$/.test(x))) for (const f of readdirSync(join(res, d)).filter((x) => x === 'splash.png')) { const file = join(res, d, f), { width = 480, height = 320 } = await sharp(file).metadata(); await draw(file, art(width, height, 0.22, PAPER)); }
// Apple takes one large picture with no see-through parts.
await draw(join(xc, 'AppIcon.appiconset/AppIcon-512@2x.png'), art(1024, 1024, 0.56, INK), true);
for (const f of readdirSync(join(xc, 'Splash.imageset')).filter((x) => x.endsWith('.png'))) await draw(join(xc, 'Splash.imageset', f), art(2732, 2732, 0.1, PAPER));
mkdirSync(join(root, 'docs/store'), { recursive: true }); await draw(join(root, 'docs/store/play-icon-512.png'), art(512, 512, 0.56, INK), true);
console.log(`Icons drawn. Google Play icon: ${statSync(join(root, 'docs/store/play-icon-512.png')).size} bytes`);
