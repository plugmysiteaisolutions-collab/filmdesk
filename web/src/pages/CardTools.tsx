import { type ReactNode, useRef } from 'react';
import type { Card, Template } from '../../../src/core/cards.ts';
import { LOOKS, Photo } from '../../../src/core/picture.ts';
import { type Asset, type Brand, file, type Saved } from '../api.ts';
import { Button, Field } from '../ui.tsx';

type Up = (x: Partial<Card>) => void;
const Slider = ({ label, value, min, max, step = 1, set }: { label: string; value: number; min: number; max: number; step?: number; set: (n: number) => void }) =>
  <label className="slider"><span>{label}</span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} /><output>{Math.round(value * 100) / 100}</output></label>;

/** Your photos, how they sit in the layout and how they are colored. */
export function PhotoPanel({ card, template, pictures, busy, up, upload }: { card: Card; template: Template; pictures: Saved<Asset>[]; busy: boolean; up: Up; upload: (f: File, slot: 'asset' | 'asset2') => void }) {
  const p = card.photo, edit = (x: Partial<Card['photo']>) => up({ photo: { ...p, ...x } });
  const slots: Array<['asset' | 'asset2', string]> = template.pair ? [['asset', 'First photo'], ['asset2', 'Second photo']] : [['asset', template.picture ? 'Your photo' : 'Background photo (optional)']];
  return <div className="flow tight">
    {slots.map(([slot, label]) => <div className="field" key={slot}><span className="lab">{label}</span><div className="media">{card[slot] && <figure><img src={file(`/assets/${card[slot]}`)} alt="" /><button type="button" className="link" onClick={() => up({ [slot]: '' })}>Remove</button></figure>}
      <label className="btn plain">{busy ? 'Adding' : card[slot] ? 'Replace' : 'Add a photo'}<input type="file" className="hide" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f, slot); }} /></label>
      {pictures.length > 0 && <select aria-label={`${label}: one you added before`} value={card[slot]} onChange={(e) => up({ [slot]: e.target.value })}><option value="">Added before…</option>{pictures.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}</div></div>)}
    {(card.asset || card.asset2) && <>
      <details className="more" open><summary>Crop and turn</summary><div className="flow tight">
        <Slider label="Zoom" min={1} max={4} step={0.05} value={p.zoom} set={(zoom) => edit({ zoom })} />
        <Slider label="Left to right" min={0} max={100} value={p.x} set={(x) => edit({ x })} />
        <Slider label="Up and down" min={0} max={100} value={p.y} set={(y) => edit({ y })} />
        <div className="acts"><Button onClick={() => edit({ turn: ((p.turn + 90) % 360) as Card['photo']['turn'] })}>Turn</Button><Button onClick={() => edit({ flip: !p.flip })}>Flip</Button></div></div></details>
      <details className="more" open><summary>Color</summary><div className="flow tight">
        <div className="lines-pick">{LOOKS.map((l) => { const on = Object.entries(l.tune).every(([k, v]) => p[k as keyof typeof l.tune] === v); return <button key={l.id} type="button" className={`btn ${on ? 'main' : 'plain'}`} aria-pressed={on} onClick={() => edit(l.tune)}>{l.name}</button>; })}</div>
        {([['bright', 'Brightness'], ['contrast', 'Contrast'], ['color', 'Color'], ['warmth', 'Warmth'], ['shadows', 'Shadows']] as const).map(([k, name]) => <Slider key={k} label={name} min={-100} max={100} value={p[k]} set={(n) => edit({ [k]: n })} />)}
        <Slider label="Dark edges" min={0} max={100} value={p.vignette} set={(vignette) => edit({ vignette })} />
        <div className="acts"><Button kind="quiet" onClick={() => up({ photo: Photo.parse({}) })}>Reset the photo</Button></div></div></details>
    </>}
  </div>;
}

/** The look of the words, and extra words that can be put anywhere. */
export function TextPanel({ card, brand, up }: { card: Card; brand: Brand; up: Up }) {
  const t = card.type, type = (x: Partial<Card['type']>) => up({ type: { ...t, ...x } }), extra = (i: number, x: Partial<Card['extras'][number]>) => up({ extras: card.extras.map((e, n) => (n === i ? { ...e, ...x } : e)) });
  const colors = [['', 'Auto'], ['#ffffff', 'White'], ['#111111', 'Black'], [brand.colors.accent, 'Accent'], [brand.colors.primary, 'Brand']] as const;
  return <details className="more"><summary>Text style and extra words</summary><div className="flow tight">
    <Slider label="Text size" min={0.6} max={1.6} step={0.05} value={t.scale} set={(scale) => type({ scale })} />
    <div className="lines-pick" role="group" aria-label="Alignment">{([['', 'Auto'], ['left', 'Left'], ['center', 'Center'], ['right', 'Right']] as const).map(([id, name]) => <button key={name} type="button" className={`btn ${t.align === id ? 'main' : 'plain'}`} aria-pressed={t.align === id} onClick={() => type({ align: id })}>{name}</button>)}</div>
    <div className="lines-pick" role="group" aria-label="Text color">{colors.map(([hex, name]) => <button key={name} type="button" className={`btn ${t.color === hex ? 'main' : 'plain'}`} aria-pressed={t.color === hex} onClick={() => type({ color: hex })}>{name}</button>)}</div>
    {card.extras.map((e, i) => <fieldset key={i} className="extra"><legend>Extra words {i + 1}</legend>
      <Field label="Words"><input data-suggest="line" maxLength={120} value={e.text} onChange={(x) => extra(i, { text: x.target.value })} /></Field>
      <Slider label="Size" min={20} max={260} value={e.size} set={(size) => extra(i, { size })} />
      <Slider label="Left to right" min={0} max={100} value={e.x} set={(x) => extra(i, { x })} /><Slider label="Up and down" min={0} max={100} value={e.y} set={(y) => extra(i, { y })} />
      <div className="acts"><input type="color" aria-label="Color of these words" value={e.color} onChange={(x) => extra(i, { color: x.target.value })} /><Button kind="danger" onClick={() => up({ extras: card.extras.filter((_, n) => n !== i) })}>Remove</Button></div></fieldset>)}
    <div className="acts"><Button disabled={card.extras.length >= 6} onClick={() => up({ extras: [...card.extras, { text: 'New words', x: 50, y: 40 + card.extras.length * 8, size: 80, color: '#ffffff' }] })}>Add words</Button></div>
    {card.extras.length > 0 && <p className="dim">Drag the handles on the picture to move them.</p>}
  </div></details>;
}

/** Handles over the picture for moving extra words with a mouse or finger. */
export function DragWords({ card, up, children }: { card: Card; up: Up; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const move = (i: number, x: number, y: number) => { const r = box.current!.getBoundingClientRect(), pc = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10; up({ extras: card.extras.map((e, n) => (n === i ? { ...e, x: pc(((x - r.left) / r.width) * 100), y: pc(((y - r.top) / r.height) * 100) } : e)) }); };
  return <div ref={box} className="drag">{children}{card.extras.map((e, i) => <button key={i} type="button" className="handle" style={{ left: `${e.x}%`, top: `${e.y}%` }} aria-label={`Move “${e.text}”. Use the arrow keys or drag.`}
    onPointerDown={(x) => x.currentTarget.setPointerCapture(x.pointerId)} onPointerMove={(x) => { if (x.currentTarget.hasPointerCapture(x.pointerId)) move(i, x.clientX, x.clientY); }}
    onKeyDown={(k) => { const d = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] } as Record<string, [number, number]>)[k.key]; if (!d) return; k.preventDefault(); up({ extras: card.extras.map((w, n) => (n === i ? { ...w, x: Math.min(100, Math.max(0, w.x + d[0])), y: Math.min(100, Math.max(0, w.y + d[1])) } : w)) }); }}>✥</button>)}</div>;
}
