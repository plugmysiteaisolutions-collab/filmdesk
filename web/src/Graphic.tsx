import { type Graphic, type GraphicId, graphicOf, GRAPHICS } from '../../src/core/graphics.ts';
import { PlayHere, Quiet } from './Filmed.tsx';
import { NEW, TRICKS, type TrickId, trickNamed } from '../../src/core/tricks.ts';
import { ADS } from '../../src/core/realads.ts';
import { templateOf, TEMPLATES } from '../../src/core/talk.ts';
import { useState } from 'react';
import './graphic.css';

/** Picks a moving graphic for one shot and writes its words. */
export function GraphicWords({ value, onChange, shot, onFocus }: { value: Graphic | null; onChange: (g: Graphic | null) => void; /** Names the shot for screen readers. */ shot: string; onFocus?: () => void }) {
  const g = value && graphicOf(value.kind), room = g ? Math.floor((150 - g.id.length - g.fields.length * 3) / Math.max(2, g.fields.length)) : 0;
  return <div className="graphic"><select aria-label={`Graphic on ${shot}`} value={value?.kind ?? ''} onFocus={onFocus} onChange={(e) => { const next = graphicOf(e.target.value); onChange(next ? { kind: next.id as GraphicId, words: next.fields.map((f, i) => value?.words[i] || (i ? '' : f)) } : null); }}><option value="">No graphic</option>{GRAPHICS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
    {value && g && g.fields.map((f, i) => <input key={f} className="small" aria-label={`${f}, ${shot}`} placeholder={f} maxLength={Math.max(room, value.words[i]?.length ?? 0)} value={value.words[i] ?? ''} onFocus={onFocus} onChange={(e) => onChange({ ...value, words: g.fields.map((_, n) => (n === i ? e.target.value.replaceAll('|', '/') : value.words[n] ?? '')) })} />)}</div>;
}

type Wall = { picked?: string; onPick: (ad: string) => void; /** Pages outside the studio play each one where it is, with this link under it. */ href?: string };
function Tiles({ ads, from, picked, onPick, href }: Wall & { ads: { id: string; name: string; note: string }[]; from: string }) {
  return <ul className="nwall">{ads.map((a) => { const file = `/films/light/${from}/${a.id.slice(a.id.indexOf('-') + 1)}`, inside = <><Quiet src={`${file}.mp4`} poster={`${file}.webp`} /><b>{a.name}</b><span>{a.note}</span></>; return <li key={a.id}>{href ? <PlayHere ad={a.id} name={a.name} note={a.note} href={`${href}/${a.id}`} onMake={() => onPick(a.id)} /> : <button type="button" aria-pressed={a.id === picked} onClick={() => onPick(a.id)}>{inside}</button>}</li>; })}</ul>;
}
export const NICHE_ADS = ADS.filter((a) => a.look), DESIGN_ADS = ADS.filter((a) => a.design), NEW_ADS = NEW.map((id) => ADS.find((a) => a.id === `way-${id}`)!), WAY_ADS = [...NEW_ADS, ...ADS.filter((a) => a.way && !NEW_ADS.includes(a))];
/** A finished example for each way to film or edit a shot. */
export const WayWall = (w: Wall) => <Tiles {...w} from="way" ads={WAY_ADS.map((a) => ({ id: a.id, name: a.name, note: a.use }))} />;
/** Picks how one shot, or every shot, is filmed or edited. */
export function TrickPick({ value, onPick, label = 'Effect', hint = false, onFocus }: { value: TrickId | null; onPick: (t: TrickId | null) => void; label?: string; hint?: boolean; onFocus?: () => void }) {
  return <div className="graphic"><select aria-label={label} value={value ?? ''} onFocus={onFocus} onChange={(e) => onPick(trickNamed(e.target.value)?.id ?? null)}><option value="">No effect</option><optgroup label="New this week">{NEW.map((id) => <option key={id} value={id}>{trickNamed(id)!.name}</option>)}</optgroup><optgroup label="All the others">{TRICKS.filter((t) => !NEW.includes(t.id as (typeof NEW)[number])).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup></select>{hint && <span className="dim">{trickNamed(value ?? '')?.use ?? 'Pick one to see it on your picture.'}</span>}</div>;
}
/** A finished example for each kind of business. They play silently while someone can see them. */
export const NicheWall = (w: Wall) => <Tiles {...w} from="niche" ads={NICHE_ADS.map((a) => ({ id: a.id, name: a.name, note: a.look!.shows }))} />;

const groupOf = (ad?: string) => templateOf(ad?.replace(/^design-/, '') ?? '')?.group;
export const GROUPS = [...new Set(TEMPLATES.map((t) => t.group))];
/** Every design, each on a finished example, sorted by the kind of business it suits. */
export function DesignWall({ start, ...w }: Wall & { start?: string | undefined }) {
  const [group, setGroup] = useState(groupOf(w.picked) ?? (GROUPS.includes(start ?? '') ? start! : GROUPS[0]!));
  return <><div className="ntabs" role="group" aria-label="Kind of business">{GROUPS.map((g) => <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)}>{g} <small>{TEMPLATES.filter((t) => t.group === g).length}</small></button>)}</div>
    <Tiles key={group} {...w} from="design" ads={DESIGN_ADS.filter((a) => templateOf(a.design!)!.group === group).map((a) => ({ id: a.id, name: a.name, note: a.use }))} /></>;
}
/** Puts any edit in any design. */
export function DesignPick({ value, onPick }: { value: string; onPick: (design: string) => void }) {
  return <label className="field"><span className="lab">Design</span><select value={value} onChange={(e) => onPick(e.target.value)}><option value="">No design, words on the picture</option>{GROUPS.map((g) => <optgroup key={g} label={g}>{TEMPLATES.filter((t) => t.group === g).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}</select><span className="dim">{templateOf(value)?.about ?? 'Pick one and every shot gets its cards, paper and lettering. Your words stay.'}</span></label>;
}
