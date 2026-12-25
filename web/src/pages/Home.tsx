import { type Area, CHANNELS, day, type Home, num, type Options, pct, usd, useData } from '../api.ts';
import { Page, Waiting } from '../ui.tsx';

export function Findings({ items }: { items: Home['findings'] }) {
  const tag = { win: 'Working', fix: 'Fix', next: 'Next', data: 'Note' };
  return <ul className="finds">{items.map((f, i) => <li key={i}><span className={`tag ${f.kind}`}>{tag[f.kind]}</span><div><b>{f.title}</b><p>{f.detail}</p></div></li>)}</ul>;
}
export function HomePage({ options }: { options: Options }) {
  const { data: h, error } = useData<Home>('/home');
  if (!h) return <Page title="Overview"><Waiting error={error} /></Page>;
  const p = h.pipeline, busy = p.stages.filter((s) => s.id !== 'lost'), most = Math.max(1, ...busy.map((s) => s.count));
  const steps = [[h.brand, 'Check your company profile', 'Your facts, colors and voice go into everything.', '#brand'], [h.clients > 0, 'Add a client', 'Answer a few questions and get a growth plan to send.', '#clients'], [h.campaigns > 0, 'Launch a campaign', 'One offer for one kind of customer, in every channel.', '#campaigns/new'], [h.films > 0, 'Make a film', 'Pick who it is for. Autopilot does the rest and stops for your OK.', '#autopilot/new'], [h.ai.ready, 'Connect an AI model', 'Optional. Everything works without one, and gets more specific with one.', '#connect']] as const, left = steps.filter(([d]) => !d);
  return <Page title="Overview" action={<><a className="btn plain" href="#clients">Clients</a><a className="btn main" href="#autopilot/new">Make a film</a></>}>
    <section className="hero"><div className="worth"><h2>Open plans</h2><p><b>{usd(p.open.once)}</b><span>one-time</span></p><p><b>{usd(p.open.monthly)}</b><span>a month</span></p><small>{p.winRate === null ? `Your win rate appears after five closed clients. You have ${p.closed}.` : `You win ${pct(p.winRate)} of the clients you close.`}</small></div>
      <ol className="stagebars">{busy.map((s) => <li key={s.id} title={`${s.name}: ${s.count}`}><b>{s.count}</b><i style={{ height: `${s.count ? Math.max(8, (s.count / most) * 100) : 3}%` }} className={s.id} /><span>{s.name}</span></li>)}</ol></section>
    {h.waiting.map((r) => <section key={r.id} className="invite"><div><h2>{r.name}</h2><p>{r.note}.</p></div><a className="btn main" href={`#autopilot/${r.id}`}>Review</a></section>)}
    {left.length > 0 && <section><h2>{left.length === steps.length ? 'Get started' : 'Next to set up'}</h2><ol className="steps">{left.map(([, t, d, to]) => <li key={t}><a href={to}><b>{t}</b><span>{d}</span></a></li>)}</ol></section>}
    <div className="two"><section><h2>To do</h2>{p.todo.length ? <ul className="rows">{p.todo.slice(0, 7).map((t) => <li key={t.id}><span><a href={`#clients/${t.id}`}>{t.name}</a><small className={t.late ? 'late' : ''}>{t.what}</small></span><span className={t.late ? 'late n' : 'dim n'}>{t.date ? day(t.date) : ''}</span></li>)}</ul> : <p className="dim">No client needs a follow-up today.</p>}</section>
      <section><h2>Going out next</h2>{h.late > 0 && <p className="note">{h.late} planned {h.late === 1 ? 'post is' : 'posts are'} past the date. <a href="#calendar">Open the calendar</a></p>}{h.next.length ? <ul className="rows">{h.next.map((x) => <li key={x.id}><span>{x.title}<small>{CHANNELS[x.channel]}</small></span><span className="dim n">{day(x.date)}</span></li>)}</ul> : <p className="dim">Nothing is planned yet.</p>}</section></div>
    <section><h2>What you can offer</h2><ul className="areas">{(Object.keys(options.areas) as Area[]).map((a) => { const list = options.solutions.filter((s) => s.area === a); return <li key={a}><a href="#solutions"><b>{options.areas[a].name}</b><span>{list.slice(0, 4).map((s) => s.name).join(', ')}</span><small>{list.length} solutions</small></a></li>; })}</ul></section>
    <section><h2>What your marketing results say</h2>{h.totals.views > 0 && <p><b>{num(h.totals.views)}</b> views, <b>{num(h.totals.clicks)}</b> clicks and <b>{num(h.totals.leads)}</b> leads so far.</p>}<Findings items={h.findings} /></section>
    {h.site && <section><h2>Your website</h2><p>{h.site.items.filter((i) => i.ok).length} of {h.site.items.length} marketing basics are in place. <a href="#brand">See what to fix</a></p></section>}
  </Page>;
}
