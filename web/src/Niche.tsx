import { useState } from 'react';
import { type Preset, PRESETS, presetOf } from '../../src/core/presets.ts';
import { style as styleOf, styled } from '../../src/core/styles.ts';
import type { Asset, Brand, Film, Format } from './api.ts';
import { Frame } from './Preview.tsx';
import { Pick } from './ui.tsx';

const GROUPS = [...new Set(PRESETS.map((p) => p.group))].map((g) => ({ id: g, name: g }));
/** A look for each kind of business, shown on someone's own picture and words. `near` is our guess, so its group opens first. */
export function NicheLooks({ scene, brand, format, assets, near, picked, onPick }: { scene: Film['scenes'][number]; brand: Brand; format: Format; assets?: (Asset & { id: string })[]; near: string; /** Empty when no look from here is in use. */ picked: string; onPick: (p: Preset) => void }) {
  const [group, setGroup] = useState(near === 'other' ? GROUPS[0]!.id : presetOf(near).group), on = PRESETS.find((p) => p.id === picked);
  return <div className="niches"><Pick label="A look for your business" options={GROUPS} value={group} onChange={setGroup} />
    <ul>{PRESETS.filter((p) => p.group === group).map((p) => <li key={p.id}><button type="button" aria-pressed={p.id === picked} onClick={() => onPick(p)}><Frame scene={scene} brand={styled(brand, { style: p.look, ownColors: true, accent: p.accent })} format={format} assets={assets} label={`${p.name} look`} /><b>{p.name}</b><span>{styleOf(p.look).name.replace('Captions: ', '')}</span></button></li>)}</ul>
    {on && <p className="dim" role="status">{on.why}</p>}</div>;
}
