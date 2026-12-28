import { useState } from 'react';
import { dayOf } from '../../../src/core/playbooks.ts';
import { call, CHANNELS, day, go, iso, type Options, type Play, type Playbook, type Saved, useAction, useData } from '../api.ts';
import { Button, Field, Page, Problem, Waiting } from '../ui.tsx';

const WHO = { studio: 'The studio', you: 'You', team: 'Our team' } as const;
const host = (u: string) => new URL(u).hostname.replace(/^www\./, '');
const Sources = ({ book }: { book: Playbook }) => <p className="sources">Based on {book.sources.map((s, i) => <span key={s}>{i ? ', ' : ''}<a href={s} target="_blank" rel="noreferrer">{host(s)}{host(s) === 'github.com' ? new URL(s).pathname : ''}</a></span>)}</p>;
const link = (to: string) => (to === 'order' ? '#help' : `#${to}`);

export function PlaybooksPage({ options }: { options: Options }) {
  const { data, error } = useData<Saved<Play>[]>('/plays');
  if (!data) return <Page title="Pick a *playbook*"><Waiting error={error} /></Page>;
  return <Page title="Pick a *playbook*" lead="How teams that do this for a living run a launch, a test week or a meme day. Pick a start date and work down the list.">
    {data.length > 0 && <section><h2>Running</h2><ul className="cardlist">{data.map((p) => { const b = options.playbooks.find((x) => x.id === p.playbook)!, next = b.steps.find((s) => !p.done.includes(s.id)); return <li key={p.id}><a href={`#playbooks/${p.id}`}><b>{b.name}</b><progress max={b.steps.length} value={p.done.length} aria-label={`${p.done.length} of ${b.steps.length} steps done`} /><span>{next ? `Next: ${next.title}, ${day(dayOf(p.start, next.day))}` : 'Finished'}</span></a></li>; })}</ul></section>}
    <section><h2>Start one</h2><ul className="books">{options.playbooks.map((b) => <li key={b.id}><a href={`#playbooks/about-${b.id}`}><div><span className={`tag ${b.level === 'Advanced' ? 'next' : b.level === 'Start here' ? 'win' : ''}`}>{b.level}</span><b>{b.name}</b></div><p>{b.use}</p><small>{b.time}, {b.steps.length} steps</small></a></li>)}</ul></section>
    <Tools options={options} /></Page>;
}
function Tools({ options, only }: { options: Options; only?: string[] }) {
  const list = only ? options.toolbox.filter((t) => only.includes(t.id)) : options.toolbox;
  return <section><h2>{only ? 'Tools for this playbook' : 'Open-source tools teams use around this'}</h2><p className="dim">You install these on your own computer or server. We are not connected with them. Stars and licenses were read in December 2026.</p><div className="scroll"><table className="tools"><thead><tr><th>Tool</th><th>What it does</th><th>License</th><th className="n">GitHub stars</th></tr></thead><tbody>{list.map((t) => <tr key={t.id}><th scope="row"><a href={t.url} target="_blank" rel="noreferrer">{t.name}</a><small>{t.job}</small></th><td>{t.does}{t.note && <small>{t.note}</small>}</td><td>{t.license}</td><td className="n">{t.stars}</td></tr>)}</tbody></table></div></section>;
}

export function PlaybookPage({ id, options }: { id: string; options: Options }) {
  const about = id.startsWith('about-') ? id.slice(6) : '', { data, error, load } = useData<Saved<Play>[]>('/plays'), [start, setStart] = useState(iso()), { busy, error: bad, run } = useAction();
  const p = about ? undefined : data?.find((x) => x.id === id), b = options.playbooks.find((x) => x.id === (about || p?.playbook)), posts = b?.steps.filter((s) => s.post).length ?? 0;
  if (!data || !b) return <Page title="Playbook"><Waiting error={error || (data ? 'We could not find that playbook.' : '')} /></Page>;
  return <Page title={b.name} lead={b.use} action={p && <>{posts > 0 && <Button kind="main" disabled={p.planned} busy={busy === 'cal'} onClick={() => void run('cal', async () => { await call(`/plays/${id}/calendar`, 'POST', {}); await load(); })}>{p.planned ? 'On your calendar' : `Put ${posts === 1 ? 'the post' : `all ${posts} posts`} on the calendar`}</Button>}<Button kind="danger" onClick={() => { if (confirm('Remove this playbook? Posts on your calendar stay.')) void run('del', async () => { await call(`/plays/${id}`, 'DELETE'); go('playbooks'); }); }}>Remove</Button></>}>
    <Problem>{bad}</Problem><section className="why"><p>{b.why}</p><Sources book={b} /></section>
    {!p && <form className="invite" onSubmit={(e) => { e.preventDefault(); void run('go', async () => { const x = await call<Saved<Play>>('/plays', 'POST', { playbook: b.id, start }); go(`playbooks/${x.id}`); }); }}><Field label="First day"><input type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></Field><Button type="submit" kind="main" busy={busy === 'go'}>Start this playbook</Button></form>}
    <ol className="playsteps">{b.steps.map((s) => { const done = !!p?.done.includes(s.id); return <li key={s.id} className={done ? 'done' : ''}><span className="when">{p ? day(dayOf(p.start, s.day)) : `Day ${s.day}`}</span>
      <div>{p ? <label><input type="checkbox" checked={done} onChange={(e) => void run('tick', async () => { await call(`/plays/${id}/steps/${s.id}`, 'PUT', { done: e.target.checked }); await load(); })} /><b>{s.title}</b></label> : <b>{s.title}</b>}<p>{s.how}</p></div>
      <div className="does"><span className={`tag ${s.who === 'studio' ? 'win' : s.who === 'team' ? 'next' : ''}`}>{WHO[s.who]}</span>{s.post && <small>{CHANNELS[s.post.channel]}</small>}{s.to && <a className="btn plain" href={link(s.to)}>{s.to === 'order' ? 'Ask us' : 'Open'}</a>}</div></li>; })}</ol>
    {b.tools && <Tools options={options} only={b.tools} />}</Page>;
}
