import { useState } from 'react';
import { DEMOS, story, WHY, makeFilm } from '../../../src/core/shop.ts';
import { call, go, type Saved, type Film, useAction } from '../api.ts';
import { Button, Page, Problem } from '../ui.tsx';
import { Workflows } from './Workflows.tsx';

/** The six stories from the customer site, shown scene by scene, ready to make with your own company. */
export function StoriesPage() {
  const [show, setShow] = useState('marrowlane'), { busy, error, run } = useAction();
  const picked = DEMOS.find((d) => d.id === show) ?? DEMOS[0]!, scenes = makeFilm(picked.make).scenes, picture = (id: string, n: number) => `${import.meta.env.BASE_URL}demo/${id}/${n}.jpg`;
  return <Page title="Scene by scene" lead="Start from a workflow with your own facts, or from a whole story below. The businesses shown in the stories are made up.">
    <Workflows />
    <h2>Or start from a story</h2>
    <ul className="stories">{DEMOS.map((d) => <li key={d.id}><button type="button" className="styletile" aria-pressed={d.id === picked.id} onClick={() => setShow(d.id)}><img src={picture(d.id, 1)} alt="" loading="lazy" /><b>{story(d.make.story).name}</b><span className="dim">{d.make.name}</span></button></li>)}</ul>
    <section><div className="sechead"><h2>{picked.make.name}, scene by scene</h2><Button kind="main" busy={!!busy} onClick={() => void run('go', async () => { const r = await call<{ film: Saved<Film> }>('/films/from-story', 'POST', { story: picked.make.story }); go(`films/${r.film.id}`); })}>Make mine like this</Button></div><Problem>{error}</Problem>
      <ol className="walk" tabIndex={0} aria-label={`Storyboard for ${picked.make.name}`}>{scenes.map((s, i) => <li key={s.id}><img src={picture(picked.id, i + 1)} alt={s.headline.replaceAll('*', '')} width={540} height={960} loading="lazy" /><b>{i + 1}. {s.role}</b><p>{WHY[s.role]}</p></li>)}</ol></section>
  </Page>;
}
