import { useState } from 'react';
import { DEMOS, story, WHY, makeFilm } from '../../../src/core/shop.ts';
import { call, go, type Saved, type Film, useAction } from '../api.ts';
import { Button, Page, Problem } from '../ui.tsx';
import { Evidence } from './Evidence.tsx';

/** The six stories from the customer site, shown scene by scene, ready to make with your own company. */
export function StoriesPage() {
  const [show, setShow] = useState('marrowlane'), { busy, error, run } = useAction();
  const picked = DEMOS.find((d) => d.id === show) ?? DEMOS[0]!, scenes = makeFilm(picked.make).scenes, picture = (id: string, n: number) => `${import.meta.env.BASE_URL}demo/${id}/${n}.jpg`;
  const at = (f: string) => `${import.meta.env.BASE_URL}demo/${picked.id}/${f}`;
  return <Page title="Stories" lead="Pick one. The businesses shown here are made up.">
    <div><p className="hint">{DEMOS.length} stories. Scroll sideways →</p>
    <ul className="stories storyrow">{DEMOS.map((d) => <li key={d.id}><button type="button" className="styletile" aria-pressed={d.id === picked.id} onClick={() => setShow(d.id)}><img src={picture(d.id, 1)} alt="" loading="lazy" /><b>{story(d.make.story).name}</b></button></li>)}</ul></div>
    <section className="shown"><div className="sechead"><h2>{picked.make.name}</h2><Button kind="main" busy={!!busy} onClick={() => void run('go', async () => { const r = await call<{ film: Saved<Film> }>('/films/from-story', 'POST', { story: picked.make.story }); go(`films/${r.film.id}`); })}>Make mine like this</Button></div><Problem>{error}</Problem>
      <div className="built">
        <video key={picked.id} src={at('clip.mp4')} poster={at('1.jpg')} muted loop playsInline autoPlay controls aria-label={`The finished film for ${picked.make.name}`} />
        <div><h3>Script</h3><ol className="script1">{scenes.map((s, i) => <li key={s.id} title={WHY[s.role]}><i>{i + 1}</i><span>{s.role}</span><b>{s.headline.replaceAll('*', '')}</b></li>)}</ol></div>
      </div>
      <p className="hint">Every scene. Scroll sideways →</p>
      <ol className="walkrow" tabIndex={0} aria-label={`Storyboard for ${picked.make.name}`}>{scenes.map((s, i) => <li key={s.id}><img src={picture(picked.id, i + 1)} alt={s.headline.replaceAll('*', '')} width={540} height={960} loading="lazy" /><b>{i + 1}. {s.role}</b></li>)}</ol></section>
    <Evidence />
  </Page>;
}
