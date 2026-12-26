import { useMemo, useState } from 'react';
import { DEMOS, forBudget, Make, makeBrand, makeFilm, STORIES, story } from '../../../src/core/shop.ts';
import { format } from '../../../src/core/formats.ts';
import { Player } from '../Preview.tsx';
import { calm, demo, useInfo } from './api.ts';
import { BudgetSlider, Packages, Plans } from './Budget.tsx';
import { startFrom } from './draft.ts';

const WHY: Record<string, string> = { Hype: 'A moment they know, so they stop scrolling.', Credibility: 'One fact you can prove.', 'Bold claim': 'Your promise, in one line.', Premise: 'How it works, in three steps.', Problem: 'What their day is like without you.', Demo: 'What you do, shown at work.', Objections: 'The doubt they would not say out loud.', Outro: 'Your name and one thing to do.' };
const Clip = ({ id, label }: { id: string; label: string }) => <video src={demo(id, 'clip.mp4')} poster={demo(id, '1.jpg')} muted loop playsInline autoPlay={!calm()} aria-label={label} />;

export function HomePage() {
  const info = useInfo(), [name, setName] = useState(''), [kind, setKind] = useState('local'), [scene, setScene] = useState(0), [show, setShow] = useState(DEMOS[0]!.id), [budget, setBudget] = useState(500);
  const at = DEMOS.find((d) => d.make.story === kind)!, mine = useMemo(() => Make.parse({ story: kind, name: name.trim() || 'Your business', colors: at.make.colors, font: at.make.font }), [kind, name, at]), film = useMemo(() => makeFilm(mine), [mine]), brand = useMemo(() => makeBrand(mine), [mine]);
  const picked = DEMOS.find((d) => d.id === show)!, scenes = useMemo(() => makeFilm(picked.make).scenes, [picked]);
  const begin = (pack = '') => { startFrom({ story: kind, name: name.trim(), colors: at.make.colors, font: at.make.font }, pack, budget); location.hash = 'create'; };
  return <main id="main" tabIndex={-1}>
    <section className="hero"><div className="say"><h1>See your launch film before you pay for it</h1><p>Type your business name and watch the draft change. When you like it, we make it in 3D with music, ready to post.</p>
      <form onSubmit={(e) => { e.preventDefault(); begin(); }}><label>Business name<input value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setScene(film.scenes.findIndex((x) => x.role === 'Bold claim')); }} placeholder="Oakline Repairs" autoComplete="organization" /></label>
        <label>What kind<select value={kind} onChange={(e) => { setKind(e.target.value); setScene(0); }}>{STORIES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><button className="btn main">Start my film</button></form></div>
      <div className="pair"><figure className="real"><Clip key={at.id} id={at.id} label={`Finished 3D scene for ${at.make.name}`} /><figcaption>Finished in 3D</figcaption></figure>
        <figure className="live"><Player film={film} brand={brand} format={format('reel')} assets={[]} scene={scene} onScene={setScene} auto={!calm()} /><figcaption>Your live draft</figcaption></figure></div></section>

    <section id="examples" className="wall"><header><h2>Six stories to start from</h2><p>The businesses here are made up. The films are made the same way as yours.</p></header>
      <ul>{DEMOS.map((d) => <li key={d.id}><button type="button" aria-pressed={show === d.id} onClick={() => setShow(d.id)}><Clip id={d.id} label={`Opening scene for ${d.make.name}`} /><b>{story(d.make.story).name}</b><small>{story(d.make.story).for}</small></button></li>)}</ul></section>

    <section className="reel"><header><h2>{picked.make.name}, scene by scene</h2><p>Every film follows the same order, because each scene sets up the next.</p><a className="btn" href={`#create-${picked.id}`}>Make one like this</a></header>
      <ol tabIndex={0} aria-label={`Storyboard for ${picked.make.name}`}>{scenes.map((s, i) => <li key={s.id}><img src={demo(picked.id, `${i + 1}.jpg`)} alt={s.headline.replaceAll('*', '')} width={540} height={960} loading="lazy" /><b>{s.role}</b><p>{WHY[s.role]}</p></li>)}</ol></section>

    <section id="prices" className="prices"><header><h2>Start with your budget</h2><p>Move the slider and we show the most complete film it covers.</p></header><BudgetSlider value={budget} onChange={setBudget} /><Packages best={forBudget(info, budget).pick.id} onPick={begin} /></section>

    <Plans />

    <section className="how"><h2>What happens after you send it</h2><ol><li><b>We draw your storyboard</b><p>One finished picture for each scene, on a private page. This part is free.</p></li><li><b>You say yes, or change it</b><p>Edit the words, swap the look or tell us what is off.</p></li><li><b>You pay, and we make it</b><p>A person checks the finished film before you get it.</p></li><li><b>You download it</b><p>In every shape you ordered, ready to post.</p></li></ol><button type="button" className="btn main" onClick={() => begin()}>Start my film</button></section>
  </main>;
}
