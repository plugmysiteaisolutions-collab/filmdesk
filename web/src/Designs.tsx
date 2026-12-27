import { useState } from 'react';
import { cutFilm } from '../../src/core/cuts.ts';
import { AUTO } from '../../src/core/direct.ts';
import type { Fit } from '../../src/core/dna.ts';
import { format } from '../../src/core/formats.ts';
import type { Brand } from '../../src/core/schema.ts';
import { styled } from '../../src/core/styles.ts';
import { type Template, templateOf, TEMPLATES } from '../../src/core/talk.ts';
import { scenesOf } from './agent.ts';
import { clipUrl } from './Filmed.tsx';
import { Frame, Pictures } from './Preview.tsx';
import { Pick } from './ui.tsx';

const PARTS = [...new Set(TEMPLATES.map((t) => t.group))].map((id) => ({ id, name: id })), reel = format('reel');
const SAMPLE = [{ from: 0, to: 3, text: 'Reply time went from two days to 9 minutes.' }], CARD = [{ first: 0, last: 0, show: 'stat', words: ['9', 'minutes'] }];
const sample = (t: Template, brand: Brand) => { const { pieces, items } = scenesOf(SAMPLE, { template: t.id, cards: CARD.map((c) => ({ ...c, layout: t.lays[0] })), shape: false, stand: false }); return cutFilm({ clip: 'look', pieces, items, style: t.look, accent: t.accent, title: '', voice: '', end: null }, brand); };

/** Whole designs: cards, layouts and captions that go together, each shown on a picture. */
export function Designs({ value, onPick, brand, still }: { value: string; /** Null means captions only. */ onPick: (t: Template | null) => void; brand: Brand; still?: string | undefined }) {
  const [group, setGroup] = useState(templateOf(value)?.group ?? PARTS[0]!.id);
  return <div className="niches"><Pick label="Designed scenes" options={PARTS} value={group} onChange={setGroup} />
    <ul><li><button type="button" aria-pressed={!value} onClick={() => onPick(null)}><span className="plain-look">Captions only</span><b>Captions only</b><span>No cards</span></button></li>
      {TEMPLATES.filter((t) => t.group === group).map((t) => { const film = sample(t, brand); return <li key={t.id}><button type="button" aria-pressed={value === t.id} onClick={() => onPick(t)}><Pictures.Provider value={() => still ?? clipUrl('solo').replace(/mp4$/, 'jpg')}><Frame scene={film.scenes[0]!} brand={styled(brand, film)} format={reel} label={`${t.name} design`} /></Pictures.Provider><b>{t.name}</b><span>{t.about}</span></button></li>; })}</ul></div>;
}

/** The designs that suit the words, and the agent for people whose plan has AI. */
export function Fits({ fits, value, onPick, onAgent, busy }: { fits: Fit[]; value: string; onPick: (t: Template) => void; onAgent?: (() => void) | undefined; busy?: boolean }) {
  if (!fits.length && !onAgent) return null;
  return <div className="fits"><b>Designs that suit what you say</b><div className="acts">
    {onAgent && <button type="button" aria-pressed={value === AUTO} disabled={busy} onClick={onAgent}><b>{busy ? 'The agent is working' : 'Let the agent choose'}</b><span>It picks one of {TEMPLATES.length} designs, then checks and improves the scenes. Only the words are sent.</span></button>}
    {fits.map((f) => { const t = templateOf(f.id)!; return <button type="button" key={f.id} aria-pressed={value === f.id} onClick={() => onPick(t)}><b>{t.name}</b><span>{f.why}</span></button>; })}</div></div>;
}
