import { useState } from 'react';
import { styled } from '../../../src/core/styles.ts';
import { Brief } from '../../../src/core/schema.ts';
import { type Asset, backend, type Brand, call, type Film, go, type Home, type Options, file, type RenderRow, type Reviewed, type Saved, secs, useAction, useData } from '../api.ts';
import { PostIt, fileOf, keep } from '../Share.tsx';
import { captionFor } from '../../../src/core/voice.ts';
import { Frame } from '../Preview.tsx';
import { Button, Field, Page, Pick, PickMany, Problem, Waiting } from '../ui.tsx';

/** Download and Share under each film. A film with no finished video yet opens at the place that makes one. */
export function Take({ film, last }: { film: Saved<Film>; last: RenderRow | undefined }) {
  const { busy, error, run } = useAction(); if (!last) return <div className="acts"><Button onClick={() => { sessionStorage.setItem('take', 'save'); go(`films/${film.id}`); }}>Download</Button><Button onClick={() => { sessionStorage.setItem('take', 'share'); go(`films/${film.id}`); }}>Share</Button></div>;
  const ready = { name: `${film.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'film'}.mp4`, caption: captionFor(film.caption, last.voice, film), get: () => fetch(file(`/renders/${last.id}/film.mp4`)).then((x) => x.blob()) };
  return <div className="acts"><Button busy={!!busy} onClick={() => void run('save', async () => keep(await fileOf(ready)))}>Download</Button><PostIt {...ready} /><Problem>{error}</Problem></div>;
}

export function FilmsPage({ options }: { options: Options }) {
  const { data, error } = useData<(Saved<Film> & { score: number })[]>('/films'), { data: brand } = useData<Brand | null>('/brand'), { data: made } = useData<RenderRow[]>('/renders'), { data: assets } = useData<Saved<Asset>[]>('/assets');
  return <Page title="Films" action={<><a className="btn plain" href="#films/site">Website to ad</a><a className="btn plain" href="#films/real">Real footage ad</a><a className="btn plain" href="#films/stories">Stories, scene by scene</a><a className="btn plain" href="#films/workflows">Workflows</a><a className="btn plain" href="#films/mine">Your own video</a><a className="btn plain" href="#films/clips">Long video into clips</a><a className="btn main" href="#films/new">New film</a></>}>
    {!data ? <Waiting error={error} /> : !data.length ? <div className="empty"><h2>No films yet</h2><p>Pick a story, say what it is about, and get a full script with pictures in a minute.</p><a className="btn main" href="#films/new">Make your first film</a></div>
      : <ul className="films">{data.map((f) => { const fmt = options.formats.find((x) => x.id === f.brief.formats[0])!; return <li key={f.id}><a href={`#films/${f.id}`}><div className="thumb">{brand && <Frame scene={f.scenes[0]!} brand={styled(brand, f)} format={fmt} {...(assets ? { assets } : {})} />}</div><b>{f.title}</b><span className="dim">{fmt.name}, {secs(f)} s. {f.score === 100 ? 'Ready to make' : 'Has notes to fix'}</span></a><Take film={f} last={made?.find((r) => r.filmId === f.id && r.files.includes('film.mp4') && r.created >= f.updatedAt)} /></li>; })}</ul>}
  </Page>;
}

const GOALS = [['leads', 'Get inquiries'], ['bookings', 'Fill the calendar'], ['sales', 'Sell something'], ['awareness', 'Get known'], ['launch', 'Launch something'], ['retention', 'Bring customers back'], ['hiring', 'Hire people']].map(([id, name]) => ({ id: id as Brief['goal'], name: name! }));
export function NewFilmPage({ options }: { options: Options }) {
  const { data: home, error: bad } = useData<Home>('/home'), [b, set] = useState<Brief>(() => Brief.parse({ structure: 'problem-solution' })), [ai, setAi] = useState(true), { busy, error, run } = useAction();
  const up = (x: Partial<Brief>) => set({ ...b, ...x }), fits = options.structures.filter((s) => s.goals.includes(b.goal)), rest = options.structures.filter((s) => !s.goals.includes(b.goal)), s = options.structures.find((x) => x.id === b.structure)!;
  if (!home) return <Page title="New film"><Waiting error={bad} /></Page>;
  if (!home.brand) return <Page title="New film"><div className="empty"><h2>Set up your brand first</h2><p>Films use your name, services, colors and the facts you can back up.</p><a className="btn main" href="#brand">Set up your brand</a></div></Page>;
  const card = (x: Options['structures'][number]) => <label key={x.id} className="story"><input type="radio" name="story" checked={x.id === b.structure} onChange={() => up({ structure: x.id, seconds: x.seconds })} /><span><b>{x.name}</b>{x.use}<small>{x.beats.length} scenes, about {x.seconds} s</small></span></label>;
  return <Page title="New film"><form className="flow" onSubmit={(e) => { e.preventDefault(); void run('write', async () => { const r = await call<Reviewed>('/films', 'POST', { ...b, ai }); go(`films/${r.film.id}`); }); }}>
    <Pick label="What should it do?" options={GOALS} value={b.goal} onChange={(goal) => { const first = options.structures.find((x) => x.goals.includes(goal))!; up({ goal, ...(s.goals.includes(goal) ? {} : { structure: first.id, seconds: first.seconds }) }); }} />
    <fieldset><legend>Pick a story</legend><div className="stories">{fits.map(card)}</div><details><summary>{rest.length} more stories</summary><div className="stories">{rest.map(card)}</div></details>{s.needs && <p className="note">You will need: {s.needs}</p>}</fieldset>
    <PickMany label="Where will people see it?" options={options.formats.map((f) => ({ id: f.id, name: f.name, note: f.tip }))} value={b.formats} onChange={(formats) => up({ formats })} />
    <div className="grid"><Field label="What is this film about?" hint="One product, service, question or event works best."><input value={b.topic} maxLength={400} onChange={(e) => up({ topic: e.target.value })} placeholder="Spring AC tune-ups" /></Field><Field label={`Length: ${b.seconds} seconds`}><input type="range" min={6} max={120} step={1} value={b.seconds} onChange={(e) => up({ seconds: Number(e.target.value) })} /></Field>
      <Field label="Offer" hint="Leave empty to use the one in your brand."><input data-suggest="text" value={b.offer} maxLength={300} onChange={(e) => up({ offer: e.target.value })} /></Field><Field label="What should people do next?" hint="Leave empty to use the one in your brand."><input value={b.action} maxLength={120} onChange={(e) => up({ action: e.target.value })} /></Field></div>
    <Field label="Anything else to include or avoid?"><textarea rows={3} maxLength={1000} value={b.notes} onChange={(e) => up({ notes: e.target.value })} /></Field>
    {home.ai.ready ? <label className="check"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} />Write with AI ({home.ai.model})</label> : backend.live ? null : <p className="note">This uses the built-in templates. <a href="#connect">Connect an AI model</a> for scripts written around your topic.</p>}
    <Problem>{error}</Problem><Button kind="main" type="submit" busy={!!busy} disabled={!b.formats.length}>{busy ? 'Writing your film' : 'Write my film'}</Button>
  </form></Page>;
}
