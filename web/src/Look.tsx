import { useEffect, useMemo, useRef, useState } from 'react';
import { cutFilm, type Piece } from '../../src/core/cuts.ts';
import { AUTO } from '../../src/core/direct.ts';
import { type Fit, suits } from '../../src/core/dna.ts';
import { format } from '../../src/core/formats.ts';
import type { LengthId } from '../../src/core/moments.ts';
import { lit, LOOKS, MOODS, type MoodId, PRESETS, type Preset, presetOf } from '../../src/core/presets.ts';
import { LETTERING } from '../../src/core/realads.ts';
import { styled, type StyleId } from '../../src/core/styles.ts';
import { type Seen, sentencesOf, type Template, templateOf, TEMPLATES } from '../../src/core/talk.ts';
import { agent, fitting, type Plan, scenesOf, thoughts } from './agent.ts';
import type { Brand } from './api.ts';
import { clipUrl } from './Filmed.tsx';
import { Frame, Pictures } from './Preview.tsx';
import type { Chosen } from './Rhythm.tsx';
import { useAi } from './Suggest.tsx';
import { Field, Pick } from './ui.tsx';

const reel = format('reel');
/** Every way to letter a caption, for any video or picture. */
export const LETTERS: { id: StyleId; name: string }[] = [...LOOKS, ...LETTERING.map((l) => (l.id === 'cinema-clean' ? { ...l, name: 'Film clean' } : l))];
/** What someone chose for all their clips. A preset fills it in, and each part can be changed. */
export type Look = { preset: string; /** A designed template, or empty for captions only. */ template: string; look: StyleId; accent: string; music: MoodId; length: LengthId; end: string; /** Captions change with what each sentence does. */ shape: boolean; /** Key words stand behind the person. */ stand: boolean; /** The rhythm the agent works towards, or none. */ rhythm?: Chosen | undefined; /** The agent picks the design too. */ free: boolean };
export const from = (p: Preset): Look => ({ preset: p.id, template: '', look: p.look, accent: p.accent, music: p.music, length: p.length, end: p.end, shape: true, stand: true, free: true });
export const wear = (k: Look, t: Template): Look => ({ ...k, free: false, template: t.id, look: t.look, accent: t.accent, music: t.music, end: t.end });
export const filmOf = (k: Look, brand: Brand, x: { clip: string; pieces: Piece[]; title: string; voice: string; made?: boolean; /** The small line on the last card. */ small?: string; /** The agent's own cards. */ cards?: unknown[] | undefined; faces?: Seen[] | undefined; /** What the rhythm agent already placed on each piece. */ items?: string[][] | undefined }) => {
  const { cards, faces, items, small, ...film } = x, worn = scenesOf(x.pieces, { ...k, cards, faces, items });
  return cutFilm({ ...film, ...worn, pieces: k.shape ? worn.pieces : worn.pieces.map((p) => ({ ...p, text: lit(p.text) })), style: k.look, accent: k.accent, mood: k.music, end: k.end.trim() ? { text: k.end, small: small ?? (brand.website || brand.name) } : null }, brand);
};

const PARTS = [...new Set(TEMPLATES.map((t) => t.group))].map((id) => ({ id, name: id }));
const SAMPLE: Piece[] = [{ from: 0, to: 3, text: 'Reply time went from two days to 9 minutes.' }];
/** Whole designs: cards, layouts and captions that go together, each shown on a person talking. */
export function Designs({ k, setK, brand, still }: { k: Look; setK: (k: Look) => void; brand: Brand; still?: string | undefined }) {
  const [group, setGroup] = useState(templateOf(k.template)?.group ?? PARTS[0]!.id), on = templateOf(k.template);
  return <div className="niches"><Pick label="Designed scenes" options={PARTS} value={group} onChange={setGroup} />
    <ul><li><button type="button" aria-pressed={!on} onClick={() => setK({ ...from(presetOf(k.preset)), rhythm: k.rhythm })}><span className="plain-look">Captions only</span><b>Captions only</b><span>No cards</span></button></li>
      {TEMPLATES.filter((t) => t.group === group).map((t) => { const film = filmOf({ ...wear(k, t), shape: false }, brand, { clip: 'look', pieces: SAMPLE, title: '', voice: '', cards: [{ first: 0, last: 0, show: 'stat', words: ['9', 'minutes'], layout: t.lays[0] }] }); return <li key={t.id}><button type="button" aria-pressed={k.template === t.id} onClick={() => setK(wear(k, t))}><Pictures.Provider value={() => still ?? clipUrl('solo').replace(/mp4$/, 'jpg')}><Frame scene={film.scenes[0]!} brand={styled(brand, film)} format={reel} label={`${t.name} design`} /></Pictures.Provider><b>{t.name}</b><span>{t.about}</span></button></li>; })}</ul></div>;
}
export function Looks({ k, setK, brand, still, line = 'We shipped it in *14 days*', ending = true, music = !ending }: { /** Music is switched off on the next page, so only the kinds of music are listed. */ music?: boolean; /** The page has its own fields for the last card. */ ending?: boolean; k: Look; setK: (k: Look) => void; brand: Brand; still?: string; line?: string }) {
  const film = useMemo(() => cutFilm({ clip: 'look', pieces: [{ from: 0, to: 2, text: line }], style: k.look, accent: k.accent, title: '', voice: '', end: k.end.trim() ? { text: k.end, small: brand.website || brand.name } : null }, brand), [k.look, k.accent, k.end, line, brand]), worn = styled(brand, film), groups = [...new Set(PRESETS.map((p) => p.group))];
  return <div className="lookpick"><div className="pairs2" aria-hidden="true"><Pictures.Provider value={() => still ?? clipUrl('solo').replace(/mp4$/, 'jpg')}>{film.scenes.map((s) => <Frame key={s.id} scene={s} brand={worn} format={reel} />)}</Pictures.Provider></div>
    <div className="flow tight"><Field label="Made for" hint={presetOf(k.preset).why}><select value={k.preset} onChange={(e) => setK({ ...from(presetOf(e.target.value)), rhythm: k.rhythm })}>{groups.map((g) => <optgroup key={g} label={g}>{PRESETS.filter((p) => p.group === g).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select></Field>
      <details><summary>Change the look</summary><div className="flow tight"><Pick label="Captions" options={LETTERS} value={k.look} onChange={(look) => setK({ ...k, look })} />
        <Pick label="Music" options={MOODS.filter((m) => !music || m.id)} value={k.music} onChange={(music) => setK({ ...k, music })} />
        <div className="grid"><Field label="Key words"><input type="color" value={k.accent} onChange={(e) => setK({ ...k, accent: e.target.value })} /></Field>{ending && <Field label="Last card" hint="Leave it empty for no last card."><input maxLength={80} value={k.end} onChange={(e) => setK({ ...k, end: e.target.value })} /></Field>}</div></div></details></div></div>;
}

/** The designs that suit the words, and the agent for people whose plan has AI. */
export function Fits({ fits, value, onPick, onAgent, busy }: { fits: Fit[]; value: string; onPick: (t: Template) => void; onAgent?: (() => void) | undefined; busy?: boolean }) {
  if (!fits.length && !onAgent) return null;
  return <div className="fits"><b>Designs that suit what you say</b><div className="acts">
    {onAgent && <button type="button" aria-pressed={value === AUTO} disabled={busy} onClick={onAgent}><b>{busy ? 'The agent is working' : 'Let the agent choose'}</b><span>It picks one of {TEMPLATES.length} designs, then checks and improves the scenes. Only the words are sent.</span></button>}
    {fits.map((f) => { const t = templateOf(f.id)!; return <button type="button" key={f.id} aria-pressed={value === f.id} onClick={() => onPick(t)}><b>{t.name}</b><span>{f.why}</span></button>; })}</div></div>;
}

/** Suggested designs and the agent, for words on any video or picture. The agent's cards only count for the design it chose. */
export function useAgent(pieces: Piece[], brand: Brand, k: Look, setK: (k: Look) => void) {
  const [plan, setPlan] = useState<Plan | null>(null), [busy, setBusy] = useState(false), [note, setNote] = useState(''), ai = useAi(), stop = useRef<AbortController>(null), now = useRef(k); now.current = k;
  useEffect(() => () => stop.current?.abort(), []);
  const spoken = pieces.some((p) => p.text.trim()), fits = useMemo(() => (spoken ? suits(sentencesOf(thoughts(pieces)), `${brand.what} ${brand.industry}`) : []), [pieces, spoken, brand]);
  const ask = async () => {
    if (!spoken) return setNote('Write some words first, so the agent has something to work with.'); const mine = (stop.current = new AbortController()); setBusy(true); setNote('The agent is reading your words.');
    try { const p = await agent(pieces, AUTO, brand, (x) => setNote(`The agent: ${x}.`), mine.signal), next = templateOf(p?.template ?? fitting(pieces, brand))!; setK(wear(now.current, next)); setPlan(p); setNote(!p ? `The agent did not answer, so we picked ${next.name} by the words.` : p.done ? `The agent chose ${next.name}, and its scenes passed the check.` : `The agent chose ${next.name} and improved the scenes as far as it could. Look through them once.`); }
    catch (e) { if (!mine.signal.aborted) throw e; } finally { setBusy(false); }
  };
  const panel = <><Fits fits={fits} value={k.template} onPick={(t) => { stop.current?.abort(); setPlan(null); setNote(''); setK(wear(k, t)); }} busy={busy} onAgent={ai.paid ? () => void ask() : undefined} />{note && <p role="status" className="dim">{note}</p>}</>;
  return { cards: plan?.template === k.template ? plan.cards : undefined, panel };
}
