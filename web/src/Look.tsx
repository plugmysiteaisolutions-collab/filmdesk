import { useMemo, useState } from 'react';
import { cutFilm, type Piece } from '../../src/core/cuts.ts';
import { beats, lettered, type Roles, rolesOf } from '../../src/core/dna.ts';
import { format } from '../../src/core/formats.ts';
import type { LengthId } from '../../src/core/moments.ts';
import { lit, LOOKS, MOODS, type MoodId, PRESETS, type Preset, presetOf } from '../../src/core/presets.ts';
import { LETTERING } from '../../src/core/realads.ts';
import { styled, type StyleId } from '../../src/core/styles.ts';
import { closing, type Cue, cuesFrom, dress, type Seen, sentencesOf, type Template, templateOf, TEMPLATES } from '../../src/core/talk.ts';
import type { Brand } from './api.ts';
import { clipUrl } from './Filmed.tsx';
import { Frame, Pictures } from './Preview.tsx';
import type { Chosen } from './Rhythm.tsx';
import { Field, Pick } from './ui.tsx';

const reel = format('reel');
/** Every way to letter a caption, for any video or picture. */
export const LETTERS: { id: StyleId; name: string }[] = [...LOOKS, ...LETTERING.map((l) => (l.id === 'cinema-clean' ? { ...l, name: 'Film clean' } : l))];
/** What someone chose for all their clips. A preset fills it in, and each part can be changed. */
export type Look = { preset: string; /** A designed template, or empty for captions only. */ template: string; look: StyleId; accent: string; music: MoodId; length: LengthId; end: string; /** Captions change with what each sentence does. */ shape: boolean; /** The rhythm the agent works towards, or none. */ rhythm?: Chosen | undefined; /** The agent picks the design too. */ free: boolean };
export const from = (p: Preset): Look => ({ preset: p.id, template: '', look: p.look, accent: p.accent, music: p.music, length: p.length, end: p.end, shape: true, free: true });
export const wear = (k: Look, t: Template): Look => ({ ...k, free: false, template: t.id, look: t.look, accent: t.accent, music: t.music, end: t.end });
export const filmOf = (k: Look, brand: Brand, x: { clip: string; pieces: Piece[]; title: string; voice: string; made?: boolean; /** The small line on the last card. */ small?: string; cues?: Cue[] | undefined; faces?: Seen[] | undefined; roles?: Roles | undefined; /** What the agent already placed on each piece. */ items?: string[][] | undefined }) => { const t = templateOf(k.template), dressed = x.items ?? (t ? dress(x.pieces, t, x.cues ?? cuesFrom(x.pieces), x.faces) : undefined), items = k.shape ? beats(x.pieces, rolesOf(sentencesOf(x.pieces).map((s) => s.text), x.roles), dressed) : dressed; return cutFilm({ ...x, ...(items ? { items } : {}), ...(t ? { endItems: closing(t) } : {}), pieces: k.shape ? lettered(x.pieces, items!) : x.pieces.map((p) => ({ ...p, text: lit(p.text) })), style: k.look, accent: k.accent, mood: k.music, end: k.end.trim() ? { text: k.end, small: x.small ?? (brand.website || brand.name) } : null }, brand); };

const PARTS = [...new Set(TEMPLATES.map((t) => t.group))].map((id) => ({ id, name: id }));
const SAMPLE: Piece[] = [{ from: 0, to: 3, text: 'Reply time went from two days to 9 minutes.' }];
/** Whole designs: cards, layouts and captions that go together, each shown on a person talking. */
export function Designs({ k, setK, brand, still }: { k: Look; setK: (k: Look) => void; brand: Brand; still?: string | undefined }) {
  const [group, setGroup] = useState(templateOf(k.template)?.group ?? PARTS[0]!.id), on = templateOf(k.template);
  return <div className="niches"><Pick label="Designed scenes" options={PARTS} value={group} onChange={setGroup} />
    <ul><li><button type="button" aria-pressed={!on} onClick={() => setK({ ...from(presetOf(k.preset)), rhythm: k.rhythm })}><span className="plain-look">Captions only</span><b>Captions only</b><span>No cards</span></button></li>
      {TEMPLATES.filter((t) => t.group === group).map((t) => { const film = filmOf(wear(k, t), brand, { clip: 'look', pieces: SAMPLE, title: '', voice: '', cues: [{ first: 0, last: 0, gfx: { kind: 'stat', parts: ['9', 'minutes to reply', '0'] }, lay: t.lays[0] }] }); return <li key={t.id}><button type="button" aria-pressed={k.template === t.id} onClick={() => setK(wear(k, t))}><Pictures.Provider value={() => still ?? clipUrl('solo').replace(/mp4$/, 'jpg')}><Frame scene={film.scenes[0]!} brand={styled(brand, film)} format={reel} label={`${t.name} design`} /></Pictures.Provider><b>{t.name}</b><span>{t.about}</span></button></li>; })}</ul></div>;
}
export function Looks({ k, setK, brand, still, line = 'We shipped it in *14 days*', ending = true, music = !ending }: { /** Music is switched off on the next page, so only the kinds of music are listed. */ music?: boolean; /** The page has its own fields for the last card. */ ending?: boolean; k: Look; setK: (k: Look) => void; brand: Brand; still?: string; line?: string }) {
  const film = useMemo(() => cutFilm({ clip: 'look', pieces: [{ from: 0, to: 2, text: line }], style: k.look, accent: k.accent, title: '', voice: '', end: k.end.trim() ? { text: k.end, small: brand.website || brand.name } : null }, brand), [k.look, k.accent, k.end, line, brand]), worn = styled(brand, film), groups = [...new Set(PRESETS.map((p) => p.group))];
  return <div className="lookpick"><div className="pairs2" aria-hidden="true"><Pictures.Provider value={() => still ?? clipUrl('solo').replace(/mp4$/, 'jpg')}>{film.scenes.map((s) => <Frame key={s.id} scene={s} brand={worn} format={reel} />)}</Pictures.Provider></div>
    <div className="flow tight"><Field label="Made for" hint={presetOf(k.preset).why}><select value={k.preset} onChange={(e) => setK({ ...from(presetOf(e.target.value)), rhythm: k.rhythm })}>{groups.map((g) => <optgroup key={g} label={g}>{PRESETS.filter((p) => p.group === g).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select></Field>
      <details><summary>Change the look</summary><div className="flow tight"><Pick label="Captions" options={LETTERS} value={k.look} onChange={(look) => setK({ ...k, look })} />
        <Pick label="Music" options={MOODS.filter((m) => !music || m.id)} value={k.music} onChange={(music) => setK({ ...k, music })} />
        <div className="grid"><Field label="Key words"><input type="color" value={k.accent} onChange={(e) => setK({ ...k, accent: e.target.value })} /></Field>{ending && <Field label="Last card" hint="Leave it empty for no last card."><input maxLength={80} value={k.end} onChange={(e) => setK({ ...k, end: e.target.value })} /></Field>}</div></div></details></div></div>;
}

