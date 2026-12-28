import { useMemo, useState } from 'react';
import { styled } from '../../../src/core/styles.ts';
import { draftFilm } from '../../../src/core/draft.ts';
import { Brand as Business, Brief } from '../../../src/core/schema.ts';
import { still } from '../Filmed.tsx';
import { type Asset, backend, type Brand, call, type Film, go, type Home, type Options, file, type RenderRow, type Reviewed, type Saved, secs, useAction, useData } from '../api.ts';
import { PostIt, fileOf, keep } from '../Share.tsx';
import { captionFor } from '../../../src/core/voice.ts';
import { Frame, Player } from '../Preview.tsx';
import { Peek } from '../Peek.tsx';
import { Button, Field, Page, Pick, PickMany, Problem, Waiting } from '../ui.tsx';

/** Download and Share under each film. A film with no finished video yet opens at the place that makes one. */
export function Take({ film, last }: { film: Saved<Film>; last: RenderRow | undefined }) {
  const { busy, error, run } = useAction(); if (!last) return <div className="acts"><Button onClick={() => { sessionStorage.setItem('take', 'save'); go(`films/${film.id}`); }}>Download</Button><Button onClick={() => { sessionStorage.setItem('take', 'share'); go(`films/${film.id}`); }}>Share</Button></div>;
  const ready = { name: `${film.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'film'}.mp4`, caption: captionFor(film.caption, last.voice, film), get: () => fetch(file(`/renders/${last.id}/film.mp4`)).then((x) => x.blob()) };
  return <div className="acts"><Button busy={!!busy} onClick={() => void run('save', async () => keep(await fileOf(ready)))}>Download</Button><PostIt {...ready} /><Problem>{error}</Problem></div>;
}

export function FilmsPage({ options }: { options: Options }) {
  const { data, error } = useData<(Saved<Film> & { score: number })[]>('/films'), { data: brand } = useData<Brand | null>('/brand'), { data: made } = useData<RenderRow[]>('/renders'), { data: assets } = useData<Saved<Asset>[]>('/assets');
  return <Page title="Your *films*" lead="Everything you made, ready to change, download or share." action={<><a className="btn plain" href="#home">See every way to start</a><a className="btn main" href="#films/new">New film</a></>}>
    {!data ? <Waiting error={error} /> : !data.length ? <div className="empty"><h2>No films yet</h2><p>Pick a story, say what it is about, and get a full script with pictures in a minute.</p><a className="btn main" href="#films/new">Make your first film</a><Peek films={['niche/coach', 'design/cut-paper', 'niche/shop']} /></div>
      : <ul className="films">{data.map((f) => { const fmt = options.formats.find((x) => x.id === f.brief.formats[0])!; return <li key={f.id}><a href={`#films/${f.id}`}><div className="thumb">{brand && <Frame scene={f.scenes[0]!} brand={styled(brand, f)} format={fmt} {...(assets ? { assets } : {})} />}</div><b>{f.title}</b><span className="dim">{fmt.name}, {secs(f)} s. {f.score === 100 ? 'Ready to make' : 'Has notes to fix'}</span></a><Take film={f} last={made?.find((r) => r.filmId === f.id && r.files.includes('film.mp4') && r.created >= f.updatedAt)} /></li>; })}</ul>}
  </Page>;
}

const GOALS = [['leads', 'Get inquiries'], ['bookings', 'Fill the calendar'], ['sales', 'Sell something'], ['awareness', 'Get known'], ['launch', 'Launch something'], ['retention', 'Bring customers back'], ['hiring', 'Hire people']].map(([id, name]) => ({ id: id as Brief['goal'], name: name! }));
/** The stories that suit any business come first. */
const COMMON = ['problem-solution', 'offer', 'before-after', 'local-intro', 'how-to', 'launch-story'], place = (id: string) => (COMMON.indexOf(id) + 1 || COMMON.length + 1);
const storiesFor = (o: Options, goal: Brief['goal']) => o.structures.filter((s) => s.goals.includes(goal)).sort((x, y) => place(x.id) - place(y.id));
export function NewFilmPage({ options }: { options: Options }) {
  const { data: home, error: bad } = useData<Home>('/home'), { data: own } = useData<Brand | null>('/brand'), [b, set] = useState<Brief>(() => Brief.parse({ structure: 'problem-solution' })), [ai, setAi] = useState(true), [name, setName] = useState(''), [scene, setScene] = useState(0), [all, setAll] = useState(false), { busy, error, run } = useAction();
  const brand = useMemo(() => own ?? Business.parse({ name: name.trim() || 'Your business', what: b.topic }), [own, name, b.topic]), format = options.formats.find((f) => f.id === (b.formats[0] ?? 'reel'))!;
  const film = useMemo(() => draftFilm(brand, b), [brand, b]), up = (x: Partial<Brief>) => { set({ ...b, ...x }); setScene(0); };
  // Every story is drawn with this business in it, so people choose by looking.
  const look = useMemo(() => new Map(options.structures.map((s) => { const { scenes } = draftFilm(brand, { ...b, structure: s.id, seconds: s.seconds }); return [s.id, [scenes[0]!, scenes[Math.min(2, scenes.length - 1)]!]] as const; })), [options.structures, brand, b]);
  if (!home || own === undefined) return <Page title="New *film*"><Waiting error={bad} /></Page>;
  const fits = storiesFor(options, b.goal), s = options.structures.find((x) => x.id === b.structure)!, shown = all ? fits : fits.slice(0, 6);
  return <Page title="New *film*" lead="Say what it is about and pick a story. The film changes as you type."><form className="newfilm" onSubmit={(e) => { e.preventDefault(); void run('write', async () => { if (!own) { if (!name.trim()) throw new Error('Type your business name first.'); await call('/brand', 'PUT', brand); } const r = await call<Reviewed>('/films', 'POST', { ...b, ai: ai && home.ai.ready }); go(`films/${r.film.id}`); }); }}>
    <div className="flow">
      <div className="grid"><Field label="What is it about?" hint="One product, service or event."><input value={b.topic} maxLength={400} onChange={(e) => up({ topic: e.target.value })} placeholder="Spring AC tune-ups" /></Field>{!own && <Field label="Your business name"><input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></Field>}</div>
      <Pick label="What should it do?" options={GOALS} value={b.goal} onChange={(goal) => { const first = storiesFor(options, goal)[0]!; setAll(false); up({ goal, ...(s.goals.includes(goal) ? {} : { structure: first.id, seconds: first.seconds }) }); }} />
      <fieldset className="tales"><legend>Pick a story</legend><ul>{shown.map((x) => <li key={x.id}><label><input type="radio" name="story" checked={x.id === b.structure} onChange={() => up({ structure: x.id, seconds: x.seconds })} /><span><i aria-hidden="true">{look.get(x.id)!.map((q) => <Frame key={q.id} scene={q} brand={brand} format={options.formats.find((f) => f.id === 'reel')!} label="" />)}</i><b>{x.name}</b><em>{x.use}</em></span></label></li>)}</ul>{fits.length > 6 && <Button onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${fits.length} stories`}</Button>}{s.needs && <p className="note">You will need: {s.needs}</p>}</fieldset>
      <details className="more"><summary>Length, offer and sizes</summary><div className="flow">
        <Field label={`Length: ${b.seconds} seconds`}><input type="range" min={6} max={120} step={1} value={b.seconds} onChange={(e) => up({ seconds: Number(e.target.value) })} /></Field>
        <div className="grid"><Field label="Offer"><input data-suggest="text" value={b.offer} maxLength={300} placeholder={brand.offer} onChange={(e) => up({ offer: e.target.value })} /></Field><Field label="What should people do next?"><input value={b.action} maxLength={120} placeholder={brand.action || 'Book online'} onChange={(e) => up({ action: e.target.value })} /></Field></div>
        <PickMany label="Where will people see it?" options={options.formats.map((f) => ({ id: f.id, name: f.name, note: f.tip }))} value={b.formats} onChange={(formats) => formats.length && up({ formats })} />
        {home.ai.ready && <Field label="Anything else to include or avoid?"><textarea rows={3} maxLength={1000} value={b.notes} onChange={(e) => up({ notes: e.target.value })} /></Field>}</div></details>
      {home.ai.ready ? <label className="check"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} />Write with AI ({home.ai.model})</label> : backend.live ? null : <p className="note">This uses the built-in templates. <a href="#connect">Connect an AI model</a> for scripts written around your topic.</p>}
      <Problem>{error}</Problem><Button kind="main" type="submit" busy={!!busy}>{busy ? 'Writing your film' : 'Make this film mine'}</Button><p className="dim">Next you change any word or picture, then download it.</p></div>
    <aside><Player key={b.structure} film={film} brand={brand} format={format} assets={[]} scene={scene} onScene={setScene} auto={!still()} /><p className="dim">{s.name}, {film.scenes.length} scenes</p></aside>
  </form></Page>;
}
