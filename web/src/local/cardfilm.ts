import { AudioBufferSource, BufferTarget, CanvasSource, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec, Mp4OutputFormat, Output, QUALITY_HIGH } from 'mediabunny';
import { type Card, SIZES, template } from '../../../src/core/cards.ts';
import { type Brand, Scene } from '../../../src/core/schema.ts';
import { CARD_CSS, cardHtml, fitCard } from '../../../src/render/card.ts';
import { MOVE, type Move, moveOf, mover } from '../../../src/render/cardmove.ts';
import { prepared } from '../picture.ts';
import { soundtrack } from './film.ts';
import { marker, needMark } from './mark.ts';
import { Painter } from './raster.ts';

const FPS = 30;
/** The picture as a six-second video with music, made in this browser. */
export async function cardFilm(card: Card, brand: Brand, how: Move, url: (id: string) => string, told: (part: number) => void, stop: AbortSignal, fine = false): Promise<Blob> {
  const { w, h } = SIZES[card.size], can = (k: number) => getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1', 'vp8'], { width: w * k, height: h * k }), big = fine ? await can(2160 / Math.min(w, h)) : null, k = big ? 2160 / Math.min(w, h) : 1, W = w * k, H = h * k, pictures = new Map(await Promise.all([card.asset, card.asset2].filter(Boolean).map(async (id) => [id, await prepared(url(id), card.photo, big ? 3840 : 1400)] as const))), n = MOVE * FPS;
  const video = big ?? (await can(1)); if (!video) throw new Error('This browser cannot make videos. Use a recent Chrome, Edge or Safari.');
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { alpha: false })!, p = new Painter(w, h), mark = import.meta.env.MODE === 'live' && (await needMark()) ? await marker(W, H, 0, template(card.template).kind === 'ad') : null;
  let out: Output<Mp4OutputFormat, BufferTarget> | null = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  try {
    const picture = new CanvasSource(c, { codec: video, bitrate: QUALITY_HIGH, keyFrameInterval: 2 }); out.addVideoTrack(picture, { frameRate: FPS });
    const codec = await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48_000 }), sound = codec && new AudioBufferSource({ codec, bitrate: 192_000 }); if (sound) out.addAudioTrack(sound);
    await out.start();
    if (sound) { const made = soundtrack('studio', [1.75, MOVE - 1.75].map((seconds, i) => Scene.parse({ id: `p${i}`, role: 'hook', visual: 'words', headline: 'Picture', seconds })), [], true), at48 = new OfflineAudioContext(2, MOVE * 48_000, 48_000), node = at48.createBufferSource(); node.buffer = made; node.connect(at48.destination); node.start(); await sound.add(await at48.startRendering()); sound.close(); }
    const move = mover(await p.show(cardHtml(card, brand, (id) => pictures.get(id) ?? ''), CARD_CSS, fitCard), moveOf(card, brand, how));
    for (let i = 0; i < n; i++) { stop.throwIfAborted(); move(i / FPS); await p.paint(x); mark?.(x); await picture.add(i / FPS, 1 / FPS); told((i + 1) / n); }
    await out.finalize(); const b = new Blob([out.target.buffer!], { type: 'video/mp4' }); out = null; return b;
  } finally { p.close(); if (out) await out.cancel().catch(() => {}); }
}
