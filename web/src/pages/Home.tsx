import { CHANNELS, day, type Home, num, useData } from '../api.ts';
import { Page, Waiting } from '../ui.tsx';

export function Findings({ items }: { items: Home['findings'] }) {
  const tag = { win: 'Working', fix: 'Fix', next: 'Next', data: 'Note' };
  return <ul className="finds">{items.map((f, i) => <li key={i}><span className={`tag ${f.kind}`}>{tag[f.kind]}</span><div><b>{f.title}</b><p>{f.detail}</p></div></li>)}</ul>;
}
export function HomePage() {
  const { data: h, error } = useData<Home>('/home');
  if (!h) return <Page title="Home"><Waiting error={error} /></Page>;
  const steps = [[h.brand, 'Set up your brand', 'Your facts, colors and voice go into every film.', '#brand'], [h.films > 0, 'Make your first film', 'Pick a story and get a full script with pictures.', '#films/new'], [h.next.length > 0 || h.totals.posts > 0, 'Plan your posts', 'Get a month of ideas for your trade.', '#calendar'], [h.ai.ready, 'Connect an AI model', 'Optional. Scripts work without one, and get more specific with one.', '#connect']] as const;
  const left = steps.filter(([d]) => !d);
  return <Page title={left.length > 1 ? 'Get started' : 'Home'} action={<a className="btn main" href="#films/new">New film</a>}>
    {left.length > 0 && <ol className="steps">{steps.map(([done, t, d, to]) => <li key={t} className={done ? 'done' : ''}><a href={to}><b>{t}{done && <span className="tag win">Done</span>}</b><span>{d}</span></a></li>)}</ol>}
    <div className="two"><section><h2>Coming up</h2>{h.late > 0 && <p className="note">{h.late} planned {h.late === 1 ? 'post is' : 'posts are'} past the date. <a href="#calendar">Open the calendar</a></p>}{h.next.length ? <ul className="rows">{h.next.map((p) => <li key={p.id}><b>{day(p.date, { weekday: 'short', month: 'short', day: 'numeric' })}</b><span>{p.title}</span><span className="dim">{CHANNELS[p.channel]}</span></li>)}</ul> : <p className="dim">Nothing is planned yet.</p>}</section>
      <section><h2>What your results say</h2>{h.totals.views > 0 && <p><b>{num(h.totals.views)}</b> views, <b>{num(h.totals.clicks)}</b> clicks and <b>{num(h.totals.leads)}</b> leads so far.</p>}<Findings items={h.findings} /></section></div>
    {h.site && <section><h2>Your website</h2><p>{h.site.items.filter((i) => i.ok).length} of {h.site.items.length} marketing basics are in place. <a href="#brand">See what to fix</a></p></section>}
  </Page>;
}
