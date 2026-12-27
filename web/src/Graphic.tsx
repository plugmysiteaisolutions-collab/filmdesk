import { type Graphic, type GraphicId, graphicOf, GRAPHICS } from '../../src/core/graphics.ts';
import { Quiet } from './Filmed.tsx';
import { ADS } from '../../src/core/realads.ts';
import './graphic.css';

/** Picks a moving graphic for one shot and writes its words. */
export function GraphicWords({ value, onChange, shot, onFocus }: { value: Graphic | null; onChange: (g: Graphic | null) => void; /** Names the shot for screen readers. */ shot: string; onFocus?: () => void }) {
  const g = value && graphicOf(value.kind), room = g ? Math.floor((150 - g.id.length - g.fields.length * 3) / Math.max(2, g.fields.length)) : 0;
  return <div className="graphic"><select aria-label={`Graphic on ${shot}`} value={value?.kind ?? ''} onFocus={onFocus} onChange={(e) => { const next = graphicOf(e.target.value); onChange(next ? { kind: next.id as GraphicId, words: next.fields.map((f, i) => value?.words[i] || (i ? '' : f)) } : null); }}><option value="">No graphic</option>{GRAPHICS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
    {value && g && g.fields.map((f, i) => <input key={f} className="small" aria-label={`${f}, ${shot}`} placeholder={f} maxLength={Math.max(room, value.words[i]?.length ?? 0)} value={value.words[i] ?? ''} onFocus={onFocus} onChange={(e) => onChange({ ...value, words: g.fields.map((_, n) => (n === i ? e.target.value.replaceAll('|', '/') : value.words[n] ?? '')) })} />)}</div>;
}

export const NICHE_ADS = ADS.filter((a) => a.look);
/** A finished example for each kind of business. They play silently while someone can see them. */
export function NicheWall({ picked, onPick, href }: { picked?: string; onPick: (ad: string) => void; /** Makes each one a link, for pages outside the studio. */ href?: string }) {
  return <ul className="nwall">{NICHE_ADS.map((a) => { const inside = <><Quiet src={`/films/niche/${a.id.slice(4)}.mp4`} poster={`/films/niche/${a.id.slice(4)}.jpg`} /><b>{a.name}</b><span>{a.look!.shows}</span></>; return <li key={a.id}>{href ? <a href={href} onClick={() => onPick(a.id)}>{inside}</a> : <button type="button" aria-pressed={a.id === picked} onClick={() => onPick(a.id)}>{inside}</button>}</li>; })}</ul>;
}
