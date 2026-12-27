import { useEffect, useMemo, useRef, useState } from 'react';
import { captioned, cutFilm, joined, type Piece, type Word } from '../../../src/core/cuts.ts';
import { check } from '../../../src/core/direct.ts';
import { type Refined, refine } from '../../../src/core/rhythm.ts';
import { beats, type Fit, lettered, ROLE_NAMES, type Roles, rolesOf, suits } from '../../../src/core/dna.ts';
import { closing, type Cue, cuesFrom, dress, type Seen, sentencesOf, type Template, templateOf, TEMPLATES } from '../../../src/core/talk.ts';
import { format } from '../../../src/core/formats.ts';
import { checkPicks, findMoments, LENGTHS, type LengthId, lengthOf, type Moment, type Sentence, sentences, titleOf, wordsBetween } from '../../../src/core/moments.ts';
import { guessPreset, lit, LOOKS, MOODS, type MoodId, PRESETS, type Preset, presetOf } from '../../../src/core/presets.ts';
import { styled, type StyleId } from '../../../src/core/styles.ts';
import type { Step } from '../../../src/core/follow.ts';
import type { Framing, Long } from '../local/long.ts';
import { type Asset, type Brand, call, file, type RenderRow, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { clipUrl } from '../Filmed.tsx';
import { Frame, Pictures } from '../Preview.tsx';
import { type Chosen, type Changed, Rhythms, Said } from '../Rhythm.tsx';
import { PostIt } from '../Share.tsx';
import { useAi } from '../Suggest.tsx';
import { proof } from '../trial.ts';
import { Button, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';
import { wav } from '../wav.ts';

const VIDEO = 'video/mp4,video/quicktime,video/webm', TITLE = 'Long video into clips', reel = format('reel');
const LANGUAGES = [['english', 'English'], ['spanish', 'Spanish'], ['french', 'French'], ['german', 'German'], ['portuguese', 'Portuguese'], ['italian', 'Italian']] as const;
const clock = (t: number) => { const s = Math.round(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const wait = (s: number) => (s < 75 ? 'about a minute' : `about ${Math.round(s / 60)} minutes`);
const add = (name: string, b: Blob) => call<Saved<Asset>>(`/assets?name=${encodeURIComponent(name)}`, 'POST', b);

/** What someone chose for all their clips. A preset fills it in, and each part can be changed. */
type Look = { preset: string; /** A designed template, or empty for captions only. */ template: string; look: StyleId; accent: string; music: MoodId; length: LengthId; end: string; /** Captions change with what each sentence does. */ shape: boolean; /** The rhythm the agent works towards, or none. */ rhythm?: Chosen | undefined; /** The agent picks the design too. */ free: boolean };
const from = (p: Preset): Look => ({ preset: p.id, template: '', look: p.look, accent: p.accent, music: p.music, length: p.length, end: p.end, shape: true, free: true });
const wear = (k: Look, t: Template): Look => ({ ...k, free: false, template: t.id, look: t.look, accent: t.accent, music: t.music, end: t.end });
const filmOf = (k: Look, brand: Brand, x: { clip: string; pieces: Piece[]; title: string; voice: string; cues?: Cue[] | undefined; faces?: Seen[] | undefined; roles?: Roles | undefined; /** What the agent already placed on each piece. */ items?: string[][] | undefined }) => { const t = templateOf(k.template), dressed = x.items ?? (t ? dress(x.pieces, t, x.cues ?? cuesFrom(x.pieces), x.faces) : undefined), items = k.shape ? beats(x.pieces, rolesOf(sentencesOf(x.pieces).map((s) => s.text), x.roles), dressed) : dressed; return cutFilm({ ...x, ...(items ? { items } : {}), ...(t ? { endItems: closing(t) } : {}), pieces: k.shape ? lettered(x.pieces, items!) : x.pieces.map((p) => ({ ...p, text: lit(p.text) })), style: k.look, accent: k.accent, mood: k.music, end: k.end.trim() ? { text: k.end, small: brand.website || brand.name } : null }, brand); };
/** An AI model picks the cards for one clip. Without one, or when it fails, the words decide. Only the words are sent. */
async function directed(pieces: Piece[], template: string, brand: Brand, ai: boolean): Promise<{ cues: Cue[]; roles?: Roles; /** The AI's own answer, to check against other cuts of the same words. */ raw?: unknown[] }> {
  const own = () => ({ cues: cuesFrom(pieces) }); if (!ai) return own();
  const r = await fetch('/api/research', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), action: 'direct', talk: { template, about: brand.what.slice(0, 300), lines: sentencesOf(pieces).slice(0, 60).map((s) => ({ ...s, text: s.text.slice(0, 600) })) } }) }).catch(() => null);
  const d = (await r?.json().catch(() => null)) as { cards?: unknown[] } | null, { cues, roles } = check(d?.cards ?? [], pieces); return cues.length ? { cues, roles, raw: d!.cards! } : { ...own(), roles };
}

export function ClipsPage() {
  const { data: brand, error } = useData<Brand | null>('/brand'), [heard, setHeard] = useState<{ long: Long; words: Word[]; moments: Moment[]; note: string }>(), [k, setK] = useState<Look>(), [made, setMade] = useState<Made[]>();
  useEffect(() => { if (brand && !k) setK(from(guessPreset(`${brand.what} ${brand.offer}`))); }, [brand, k]);
  if (brand === undefined || (brand && !k)) return <Page title={TITLE}><Waiting error={error} /></Page>;
  const lead = 'Bring a talk, a podcast, a webinar or a demo. Get short videos with captions, in a look made for what you do.';
  if (!brand || !k) return <Page title={TITLE} lead={lead}><div className="empty"><h2>Set up your business first</h2><p>The clips then carry your name.</p><a className="btn main" href="#brand">Set it up</a></div></Page>;
  if (made) return <Page title="Your clips" lead="Nothing is posted until you post it."><Ready made={made} k={k} setK={setK} again={() => { setMade(undefined); setHeard(undefined); }} back={heard ? () => setMade(undefined) : undefined} /></Page>;
  if (heard) return <Choose key={heard.long.file.name} heard={heard} brand={brand} k={k} setK={setK} again={() => setHeard(undefined)} done={setMade} />;
  return <Page title={TITLE} lead={lead}><Bring brand={brand} k={k} setK={setK} done={setHeard} /></Page>;
}

/** Pick what you do, and see the look at once. */
const PARTS = [...new Set(TEMPLATES.map((t) => t.group))].map((id) => ({ id, name: id }));
const SAMPLE: Piece[] = [{ from: 0, to: 3, text: 'Reply time went from two days to 9 minutes.' }];
/** Whole designs: cards, layouts and captions that go together, each shown on a person talking. */
function Designs({ k, setK, brand, still }: { k: Look; setK: (k: Look) => void; brand: Brand; still?: string | undefined }) {
  const [group, setGroup] = useState(templateOf(k.template)?.group ?? PARTS[0]!.id), on = templateOf(k.template);
  return <div className="niches"><Pick label="Designed scenes" options={PARTS} value={group} onChange={setGroup} />
    <ul><li><button type="button" aria-pressed={!on} onClick={() => setK({ ...from(presetOf(k.preset)), rhythm: k.rhythm })}><span className="plain-look">Captions only</span><b>Captions only</b><span>No cards</span></button></li>
      {TEMPLATES.filter((t) => t.group === group).map((t) => { const film = filmOf(wear(k, t), brand, { clip: 'look', pieces: SAMPLE, title: '', voice: '', cues: [{ first: 0, last: 0, gfx: { kind: 'stat', parts: ['9', 'minutes to reply', '0'] }, lay: t.lays[0] }] }); return <li key={t.id}><button type="button" aria-pressed={k.template === t.id} onClick={() => setK(wear(k, t))}><Pictures.Provider value={() => still ?? clipUrl('solo').replace(/mp4$/, 'jpg')}><Frame scene={film.scenes[0]!} brand={styled(brand, film)} format={reel} label={`${t.name} design`} /></Pictures.Provider><b>{t.name}</b><span>{t.about}</span></button></li>; })}</ul></div>;
}
function Looks({ k, setK, brand, still, line = 'We shipped it in *14 days*' }: { k: Look; setK: (k: Look) => void; brand: Brand; still?: string; line?: string }) {
  const film = useMemo(() => cutFilm({ clip: 'look', pieces: [{ from: 0, to: 2, text: line }], style: k.look, accent: k.accent, title: '', voice: '', end: k.end.trim() ? { text: k.end, small: brand.website || brand.name } : null }, brand), [k.look, k.accent, k.end, line, brand]), worn = styled(brand, film), groups = [...new Set(PRESETS.map((p) => p.group))];
  return <div className="lookpick"><div className="pairs2" aria-hidden="true"><Pictures.Provider value={() => still ?? clipUrl('solo').replace(/mp4$/, 'jpg')}>{film.scenes.map((s) => <Frame key={s.id} scene={s} brand={worn} format={reel} />)}</Pictures.Provider></div>
    <div className="flow tight"><Field label="Made for" hint={presetOf(k.preset).why}><select value={k.preset} onChange={(e) => setK({ ...from(presetOf(e.target.value)), rhythm: k.rhythm })}>{groups.map((g) => <optgroup key={g} label={g}>{PRESETS.filter((p) => p.group === g).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select></Field>
      <details><summary>Change the look</summary><div className="flow tight"><Pick label="Captions" options={LOOKS} value={k.look} onChange={(look) => setK({ ...k, look })} />
        <Pick label="Music" options={[...MOODS]} value={k.music} onChange={(music) => setK({ ...k, music })} />
        <div className="grid"><Field label="Key words"><input type="color" value={k.accent} onChange={(e) => setK({ ...k, accent: e.target.value })} /></Field><Field label="Last card" hint="Leave it empty for no last card."><input maxLength={80} value={k.end} onChange={(e) => setK({ ...k, end: e.target.value })} /></Field></div></div></details></div></div>;
}

async function pickParts(words: Word[], s: Sentence[], length: LengthId, brand: Brand, ai: boolean): Promise<{ moments: Moment[]; note: string }> {
  const own = () => findMoments(s, lengthOf(length)); if (!ai || s.length < 3) return { moments: own(), note: '' };
  const lines = s.slice(0, 1500).map((x) => ({ at: Math.min(8000, x.from), text: x.text.slice(0, 400) })), r = await fetch('/api/research', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), action: 'moments', talk: { length, about: brand.what.slice(0, 200), lines } }) }).catch(() => null);
  const d = ((await r?.json().catch(() => null)) ?? {}) as { picks?: { first: number; last: number; title: string; why: string }[]; error?: string }, moments = checkPicks(d.picks ?? [], s, lengthOf(length));
  return moments.length ? { moments, note: 'AI chose these parts.' } : { moments: own(), note: `${d.error ?? 'The AI did not find parts that fit.'} We chose the parts without it.` };
}

function Bring({ brand, k, setK, done }: { brand: Brand; k: Look; setK: (k: Look) => void; done: (h: { long: Long; words: Word[]; moments: Moment[]; note: string }) => void }) {
  const [language, setLanguage] = useState('english'), [now, setNow] = useState<{ note: string; done: number; total: number; left?: number }>(), { busy, error, run } = useAction(), quit = useRef<AbortController>(null), ai = useAi(), [useIt, setUse] = useState(true);
  useEffect(() => () => quit.current?.abort(), []);
  useEffect(() => { if (!busy) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [busy]);
  const start = (f: File) => run('listen', async () => {
    const stop = (quit.current = new AbortController()), { listen, lookOver } = await import('../local/long.ts');
    try {
      const long = await lookOver(f); setNow({ note: 'Reading the sound', done: 0, total: long.total });
      const words = await listen(long, language, (note, at, left) => setNow({ note, done: at, total: long.total, ...(left === undefined ? {} : { left }) }), stop.signal), s = sentences(words);
      if (!s.length) throw new Error('We could not hear any words in this video. Check the language and try again.');
      setNow({ note: 'Choosing the best parts', done: long.total, total: long.total }); const { moments, note } = await pickParts(words, s, k.length, brand, ai.paid && useIt);
      if (!moments.length) throw new Error('We could not find a part that works on its own. Try a shorter length.'); done({ long, words, moments, note });
    } catch (e) { if (!stop.signal.aborted) throw e; } finally { setNow(undefined); }
  });
  if (busy) return <div className="flow narrow"><p className="note" role="status">{now?.note ?? 'Opening it'}{now && now.done > 0 && now.done < now.total ? `, ${clock(now.done)} of ${clock(now.total)}` : ''}{now?.left ? `. Ready in ${wait(now.left)}.` : ''}</p><progress max={now?.total ?? 1} value={now?.done ?? 0} aria-label="How much is done" /><p className="dim">This runs on your computer, so a long video takes a while. Keep this page open.</p><div><Button onClick={() => quit.current?.abort()}>Cancel</Button></div></div>;
  return <div className="flow"><Looks k={k} setK={setK} brand={brand} />
    <Pick label="Length of each clip" options={LENGTHS.map(({ id, name }) => ({ id, name }))} value={k.length} onChange={(length) => setK({ ...k, length })} />
    <Rhythms on={k.rhythm} set={(rhythm) => setK({ ...k, rhythm })} free={k.free} setFree={(free) => setK({ ...k, free })} />
    <Designs k={k} setK={setK} brand={brand} />
    <div className="inline"><Field label="Spoken in"><select value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Field></div>
    {ai.paid && <label className="check"><input type="checkbox" checked={useIt} onChange={(e) => setUse(e.target.checked)} />Let AI choose the parts. Only the words are sent, not the video.</label>}
    <div className="acts"><label className="btn main">Choose a video<input type="file" className="hide" aria-label="Choose a video" accept={VIDEO} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void start(f); }} /></label></div>
    <p className="dim">Up to an hour long. The video stays on your computer. Only use people who agreed to be in your clips.</p><Problem>{error}</Problem></div>;
}

type Part = Moment & { id: number; keep: boolean; title: string };
type Found = { steps: Step[]; still: string; faces: Seen[] };
const span = (s: Sentence[], m: { first: number; last: number }, total: number) => ({ from: Math.max(0, s[m.first]!.from - 0.1), to: Math.min(total, s[m.last]!.to + 0.25) });

function Choose({ heard, brand, k, setK, again, done }: { heard: { long: Long; words: Word[]; moments: Moment[]; note: string }; brand: Brand; k: Look; setK: (k: Look) => void; again: () => void; done: (m: Made[]) => void }) {
  const { long, words } = heard, s = useMemo(() => sentences(words), [words]), [parts, setParts] = useState<Part[]>(() => heard.moments.map((m, id) => ({ ...m, id, keep: id < 5 }))), [found, setFound] = useState<Record<string, Found>>({}), [play, setPlay] = useState<number>(), [note, setNote] = useState('');
  const wide = long.w / long.h > 0.58, [kind, setKind] = useState<Framing['kind']>(wide ? 'follow' : 'fixed'), [x, setX] = useState(0.5), { busy, error, run } = useAction(), quit = useRef<AbortController>(null), ai = useAi(), [useIt, setUse] = useState(true), url = useMemo(() => URL.createObjectURL(long.file), [long]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]); useEffect(() => () => quit.current?.abort(), []);
  const at = (m: Part) => { const { from, to } = span(s, m, long.total); return { from, to, key: `${from.toFixed(2)}-${to.toFixed(2)}` }; }, framing = (key: string): Framing => (kind === 'follow' ? { kind, steps: found[key]?.steps ?? [] } : kind === 'fixed' ? { kind, x } : { kind });
  const change = (id: number, y: Partial<Part>) => setParts((now) => now.map((m) => (m.id === id ? { ...m, ...y } : m)));
  // The person in each part is found one part after another, so the page stays quick.
  const next = parts.find((m) => !found[at(m).key]), todo = next && at(next);
  useEffect(() => {
    if (!todo || busy) return; const stop = new AbortController();
    void (async () => { const { findSpeaker, stillOf } = await import('../local/long.ts'), who = await findSpeaker(long, todo.from, todo.to, stop.signal).catch(() => ({ steps: [], faces: [] })), steps = wide ? who.steps : [], still = await stillOf(long, todo.from + 0.5).catch(() => ''); if (!stop.signal.aborted) setFound((now) => ({ ...now, [todo.key]: { steps, still, faces: who.faces } })); })();
    return () => stop.abort();
  }, [todo?.key, busy]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = parts.filter((m) => m.keep), waiting = (kind === 'follow' || !!k.template || !!k.rhythm) && chosen.some((m) => !found[at(m).key]);
  const first = parts.find((m) => found[at(m).key]?.still), fits = useMemo<Fit[]>(() => suits(parts.filter((m) => m.keep).flatMap((m) => s.slice(m.first, m.last + 1)).map((y) => ({ from: y.from, to: y.to, text: y.text })), `${brand.what} ${brand.industry}`), [parts, s, brand]);
  const make = () => run('make', async () => {
    const stop = (quit.current = new AbortController()).signal, { clipSound, cutOut } = await import('../local/long.ts'), out: Made[] = [];
    try {
      for (const [i, m] of chosen.entries()) {
        const { from: a, to: b, key } = at(m), told = (t: string) => setNote(`Clip ${i + 1} of ${chosen.length}: ${t}`); told('cutting it out');
        const blob = await cutOut(long, a, b, framing(key), (p) => told(`cutting it out, ${Math.round(p * 100)}%`), stop), sound = await clipSound(long.file, a, b, stop), heardHere = wordsBetween(words, a, b), first = captioned(heardHere, b - a); stop.throwIfAborted(); if (!first.length) continue;
        const design = k.template || (k.rhythm ? fits[0]?.id ?? 'pop-windows' : ''), faces = kind === 'whole' ? undefined : found[key]?.faces;
        told(k.rhythm ? 'refining the cut' : design ? 'designing the scenes' : 'adding the captions'); const plan = design ? await directed(first, design, brand, ai.paid && useIt) : undefined, raw = plan?.raw;
        // The agent tries many cuts of the same words, so the AI's cards are checked again for each.
        const best = k.rhythm ? refine({ words: heardHere, total: b - a, faces, ...(raw ? { cues: (p) => check(raw, p).cues } : {}) }, k.rhythm, k.free ? '' : design, fits.map((f) => f.id)) : null, worn = best ? wear(k, templateOf(best.plan.template)!) : k, pieces = best?.pieces ?? first; const name = m.title.replace(/[^\w]+/g, '-').toLowerCase().slice(0, 40) || 'clip', clip = await add(`${name}.mp4`, blob), voice = await add('voiceover.wav', wav(joined(sound, pieces))), film = filmOf(best ? { ...worn, ...(k.free ? {} : { look: k.look, accent: k.accent, music: k.music }), end: k.free ? worn.end : k.end } : k, brand, { clip: clip.id, pieces, title: m.title, voice: voice.id, cues: plan?.cues, roles: plan?.roles, faces, items: best?.items });
        const { film: { id, updatedAt: _u, ...was } } = await call<Reviewed>('/films', 'POST', { structure: 'founder-launch', formats: ['reel'], ai: false }), caption = [m.title.replace(/…$/, ''), brand.website].filter(Boolean).join('\n\n');
        await call(`/films/${id}`, 'PUT', { ...was, ...film, caption }); const job = { filmId: id, format: 'reel', look: 'motion', quality: 'final', music: !!k.music, voice: film.narrator }; await call('/renders', 'POST', job); out.push({ title: m.title, name, caption, job, ...(best ? { best: changed(best) } : {}) });
      }
      if (!out.length) throw new Error('There were no words in those parts.'); done(out);
    } catch (e) { if (stop.aborted) { if (out.length) done(out); return; } throw e; } finally { setNote(''); }
  });
  return <Page title="Choose your clips" lead={`${heard.note ? `${heard.note} ` : ''}${parts.length === 1 ? 'We found one part that works on its own.' : `We found ${parts.length} parts that work on their own, best first.`}`} action={<Button disabled={!!busy} onClick={again}>Use another video</Button>}>
    <div className="flow"><Looks k={k} setK={setK} brand={brand} {...(first ? { still: found[at(first).key]!.still } : {})} />
      <details><summary>Change the design</summary><Designs k={k} setK={setK} brand={brand} still={first ? found[at(first).key]!.still : undefined} /></details>
      <details><summary>{k.rhythm ? `Rhythm: ${k.rhythm.name}` : 'Copy the rhythm of a video you like'}</summary><Rhythms on={k.rhythm} set={(rhythm) => setK({ ...k, rhythm })} free={k.free} setFree={(free) => setK({ ...k, free })} /></details>
      {fits.length > 0 && <div className="fits"><b>Designs that suit what you say</b><div className="acts">{fits.map((f) => { const t = templateOf(f.id)!; return <button type="button" key={f.id} aria-pressed={k.template === f.id} onClick={() => setK(wear(k, t))}><b>{t.name}</b><span>{f.why}</span></button>; })}</div></div>}
      <label className="check"><input type="checkbox" checked={k.shape} onChange={(e) => setK({ ...k, shape: e.target.checked })} />Change the captions with the script: numbers get big, steps get counted, questions stand out</label>
      {wide && <><Pick label="Picture" options={[{ id: 'follow', name: 'Follow who is talking' }, { id: 'fixed', name: 'Stay in one place' }, { id: 'whole', name: 'Show the whole picture' }]} value={kind} onChange={setKind} />{kind === 'fixed' && <Field label="Where to look"><input type="range" min={0} max={1} step={0.01} value={x} onChange={(e) => setX(Number(e.target.value))} /></Field>}</>}
      <ol className="moments">{parts.map((m, i) => { const { from: a, to: b, key } = at(m), f = found[key], text = s.slice(m.first, m.last + 1).map((y) => y.text).join(' '), move = (y: Partial<Moment>) => { setPlay(undefined); change(m.id, y); }; return <li key={m.id} className={m.keep ? '' : 'out'}>
        <Tall long={long} url={url} from={a} to={b} framing={framing(key)} on={play === m.id} still={f?.still ?? ''} toggle={() => setPlay(play === m.id ? undefined : m.id)} title={m.title} />
        <div className="flow tight"><label className="check"><input type="checkbox" checked={m.keep} onChange={(e) => change(m.id, { keep: e.target.checked })} />Make this clip</label>
          <input aria-label={`Title of clip ${i + 1}`} maxLength={80} value={m.title} onChange={(e) => change(m.id, { title: e.target.value })} />
          <p className="dim">{clock(a)} to {clock(b)}, {Math.round(b - a)} seconds{m.why.length ? `. ${m.why.join('. ')}.` : ''}{wide && kind === 'follow' && !f ? ' Looking for the person.' : ''}{wide && kind === 'follow' && f && !f.steps.length ? ' No face found, so it shows the middle.' : ''}</p>
          <details><summary>Read or trim it</summary><Script lines={s.slice(m.first, m.last + 1).map((y) => y.text)} /><div className="acts"><Button kind="quiet" disabled={!m.first} onClick={() => move({ first: m.first - 1 })}>Start earlier</Button><Button kind="quiet" disabled={m.first >= m.last} onClick={() => move({ first: m.first + 1 })}>Start later</Button><Button kind="quiet" disabled={m.first >= m.last} onClick={() => move({ last: m.last - 1 })}>End earlier</Button><Button kind="quiet" disabled={m.last >= s.length - 1 || b - a > 110} onClick={() => move({ last: m.last + 1 })}>End later</Button></div></details></div></li>; })}</ol>
      {k.template && ai.paid && <label className="check"><input type="checkbox" checked={useIt} onChange={(e) => setUse(e.target.checked)} />Let AI choose the scenes. Only the words are sent, not the video.</label>}
      {note && <p className="note" role="status">{note}. Keep this page open.</p>}<Problem>{error}</Problem>
      <div className="acts"><Button kind="main" busy={!!busy} disabled={!chosen.length || waiting} onClick={() => { setPlay(undefined); void make(); }}>{waiting ? 'Looking for the person' : `Make ${chosen.length} ${chosen.length === 1 ? 'clip' : 'clips'}`}</Button>{busy && <Button onClick={() => quit.current?.abort()}>Stop</Button>}{!parts.some((m) => m.keep) && <span className="dim">Tick at least one part.</span>}<Button kind="quiet" disabled={!!busy || parts.length >= 12} onClick={() => { const last = parts.at(-1)!, n = Math.min(s.length - 1, last.last + 1); setParts([...parts, { first: n, last: n, title: titleOf(s[n]!.text), why: ['Added by you'], keep: true, id: Math.max(...parts.map((p) => p.id)) + 1 }]); }}>Add another part</Button></div></div></Page>;
}

/** What is said, and what each sentence does. */
export function Script({ lines }: { lines: string[] }) { const roles = rolesOf(lines); return <ol className="script">{lines.map((l, i) => <li key={i}><b>{ROLE_NAMES[roles[i]!]}</b><span>{l}</span></li>)}</ol>; }

/** The tall picture as it will be cut, playing straight from the long video. */
function Tall({ long, url, from, to, framing, on, still, toggle, title }: { long: Long; url: string; from: number; to: number; framing: Framing; on: boolean; still: string; toggle: () => void; title: string }) {
  const v = useRef<HTMLVideoElement>(null), img = useRef<HTMLImageElement>(null), look = useRef(framing); look.current = framing;
  useEffect(() => {
    let id = 0, live = true; void import('../local/long.ts').then(({ windowAt }) => {
      const place = (el: HTMLElement | null, t: number) => { if (!el) return; const f = look.current, { part, left } = windowAt(long, f, t); el.style.cssText = f.kind === 'whole' ? 'width:100%;height:100%;object-fit:contain' : `width:${100 / part}%;height:100%;object-fit:cover;max-width:none;transform:translateX(${-left * 100}%)`; };
      const tick = () => { if (!live) return; const el = v.current; if (el && el.currentTime >= to) el.currentTime = from; place(el, (el?.currentTime ?? from) - from); place(img.current, 0.5); if (on) id = requestAnimationFrame(tick); }; tick();
    });
    return () => { live = false; cancelAnimationFrame(id); };
  }, [on, from, to, long, framing, still]);
  return <button type="button" className="tall" aria-label={on ? `Pause ${title}` : `Watch ${title}`} onClick={toggle}>{on ? <video ref={v} src={`${url}#t=${from}`} autoPlay playsInline onLoadedMetadata={(e) => { e.currentTarget.currentTime = from; }} /> : still ? <img ref={img} src={still} alt="" /> : <span />}{!on && <b aria-hidden="true">Watch</b>}</button>;
}

const changed = (r: Refined): Changed => ({ design: r.plan.template, designName: templateOf(r.plan.template)!.name, like: r.like, start: r.start, steps: r.steps, rounds: r.rounds, short: r.short, rhythm: r.rhythm });
type Made = { title: string; name: string; caption: string; /** What the agent did, when it worked towards a rhythm. */ best?: Changed; job: { filmId: string } & Record<string, unknown> };
function Ready({ made, k, setK, again, back }: { made: Made[]; k: Look; setK: (k: Look) => void; again: () => void; back?: (() => void) | undefined }) {
  const { data, load } = useData<RenderRow[]>('/renders'), { error, run } = useAction(), of = (id: string) => data?.find((r) => r.filmId === id), moving = made.filter((m) => { const r = of(m.job.filmId); return !r || r.status === 'running' || r.status === 'waiting'; }).length;
  useEffect(() => { if (!moving) return; const t = setInterval(() => void load(), 1500); return () => clearInterval(t); }, [load, moving]);
  return <div className="flow"><p className="note" role="status">{moving ? `${made.length - moving} of ${made.length} ready. Keep this page open.` : made.some((m) => of(m.job.filmId)?.status === 'failed') ? 'One of the clips could not be made. You can try it again.' : 'Your clips are ready.'}</p><Problem>{error}</Problem>
    <div className="pairs">{made.map((m) => { const r = of(m.job.filmId), video = r?.files.find((f) => f.endsWith('.mp4')), url = video && file(`/renders/${r!.id}/${video}`); return <figure key={m.job.filmId}><b>{m.title}</b>
      {url ? <video src={url} poster={file(`/renders/${r!.id}/cover.jpg`)} controls playsInline /> : <p className="wait">{r?.status === 'failed' ? r.note : r?.status === 'running' ? `Making it now${r.total ? `, ${Math.round((r.done / r.total) * 100)}%` : ''}` : 'Next in line'}</p>}
      <figcaption className="acts">{url && <><PostIt name={`${m.name}.mp4`} caption={m.caption} get={() => fetch(url).then((y) => y.blob())} /><a className="btn plain" href={url} download={`${m.name}.mp4`}>Download</a></>}{r?.status === 'failed' && <Button onClick={() => void run('again', async () => { await call('/renders', 'POST', m.job); await load(); })}>Try again</Button>}<a className="btn quiet" href={`#films/${m.job.filmId}`}>Edit</a></figcaption>{m.best && k.rhythm && <Said on={k.rhythm} best={m.best} set={(rhythm) => setK({ ...k, rhythm })} />}</figure>; })}</div>
    <div className="acts">{back && <Button onClick={back}>Back to the parts</Button>}<Button onClick={again}>Use another video</Button></div></div>;
}
