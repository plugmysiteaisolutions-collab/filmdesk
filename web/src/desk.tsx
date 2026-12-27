import '@fontsource-variable/archivo';
import '@fontsource/anton';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { pack } from '../../src/core/pack.ts';
import { THEMES } from '../../src/core/shop.ts';
import { proof } from './trial.ts';
import './desk.css';

type Item = { title: string; url: string; author: string; views: number | null; likes: number | null; comments: number | null };
type Day = { hook: string; why: string; caption: string; tags: string[]; shots: { seconds: number; film: string; text: string }[] };
type Found = { searches: { platform: keyof typeof NAMES; query: string; why: string; items: Item[] }[]; cares: string; questions: string[]; story: string; action: string; week: Day[] };
type Me = { paid: boolean; admin: boolean; switched?: Record<string, boolean> };
type Brief = { name: string; business: string; audience: string; want: string };
type Kept = { found: Found; posted: number[]; sample?: boolean };
async function ask<T>(body: object): Promise<T> {
  const r = await fetch('/api/research', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), ...body }) }).catch(() => null);
  const d = (await r?.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!r?.ok || !d) throw new Error(d?.error ?? 'We could not reach the site. Try again.');
  return d;
}
const NAMES = { tiktok: 'TikTok', youtube: 'YouTube', reddit: 'Reddit' } as const, DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const GOALS = ['More people through the door', 'Launch something new', 'Sell a slow item', 'Get bookings', 'Hire staff'];
const REPOS = ['pbakaus/impeccable', 'Leonxlnx/taste-skill', 'Nutlope/hallmark', 'emilkowalski/skills', 'anthropics/skills', 'flohoeller/affectui', 'LeoStehlik/no-slop-ui', 'agshinrajabov/no-slop-design', 'nextlevelbuilder/ui-ux-pro-max-skill', 'prathameshagrawal/design-anti-slop'];
const saved = <T,>(key: string, or: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? or; } catch { return or; } };
const keep = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Kept for this visit only. */ } };

/** So the team can judge the page before research is switched on. Always labelled as a sample. */
const SAMPLE: Found = { cares: 'Sample: a quick, warm break that fits between work and home.', questions: ['Sample: Is there somewhere to sit?', 'Sample: How long is the wait?', 'Sample: Anything without dairy?'], story: 'food', action: 'Come in after 2',
  week: ['Still sleepy at three?', 'Your desk can wait', 'Watch this pour', 'The quiet table is free', 'Friday, sorted early'].map((hook) => ({ hook, why: 'Sample: gives a reason to visit in the slow hours.', caption: 'Sample caption. Afternoons are calm here.', tags: ['#coffee', '#dalycity'],
    shots: [{ seconds: 2, film: 'Close on a yawn or a clock at 3', text: hook }, { seconds: 4, film: 'The drink being made, side light', text: 'Made while you wait' }, { seconds: 3, film: 'The empty window seat', text: 'Come in after 2' }] })),
  searches: [{ platform: 'tiktok', query: 'afternoon coffee', why: 'Sample search.', items: [['Sample post: the 3pm slump', 48000], ['Sample post: latte art close up', 31000], ['Sample post: study spot tour', 12000]].map(([title, views]) => ({ title: String(title), views: Number(views), url: '', author: '', likes: null, comments: null })) }] };

/** The film maker opens this link with the day's opening line, the business and what to ask people to do already filled in. */
const studioLink = async (brief: Brief, found: Found, day: Day) => `/#build-${await pack({ story: found.story, length: 'short', colors: THEMES[0]!.colors, name: (brief.name || brief.business || 'Your business').slice(0, 60), what: brief.business.slice(0, 300), action: found.action, edits: { open0: { headline: day.hook, sub: '' } } })}`;
/** One calendar file for the week, starting next Monday, so filming gets a time and not just a list. */
function calendar(week: Day[]) {
  const monday = new Date(); monday.setDate(monday.getDate() + ((8 - monday.getDay()) % 7 || 7));
  const day = (i: number) => { const d = new Date(monday); d.setDate(d.getDate() + i); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const safe = (x: string) => x.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const events = week.map((x, i) => ['BEGIN:VEVENT', `UID:${day(i)}-${i}@getfilmdesk.com`, `DTSTAMP:${day(0)}T000000Z`, `DTSTART;VALUE=DATE:${day(i)}`, `SUMMARY:${safe(`Film and post: ${x.hook}`)}`, `DESCRIPTION:${safe(`${x.shots.map((s) => `${s.seconds}s: ${s.film}`).join('\n')}\n\n${x.caption} ${x.tags.join(' ')}`)}`, 'END:VEVENT'].join('\r\n'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GetFilmdesk//Research//EN', ...events, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' })); a.download = 'filmdesk-week.ics'; a.click();
}

function Week({ brief, kept, onPosted }: { brief: Brief; kept: Kept; onPosted: (i: number) => void }) {
  const { found, posted } = kept, [day, setDay] = useState(0), [shot, setShot] = useState(0), [link, setLink] = useState(''), [copied, setCopied] = useState(false);
  const x = found.week[day] ?? found.week[0]!, s = x.shots[shot];
  useEffect(() => { setShot(0); setCopied(false); void studioLink(brief, found, x).then(setLink, () => setLink('/#create')); }, [x, brief, found]);
  return (
    <section className="week">
      <div className="head"><h2>Your week</h2><span>{posted.length} of {found.week.length} posted</span><button type="button" onClick={() => calendar(found.week)}>Add to my calendar</button></div>
      <div className="days" role="group" aria-label="Pick a day">{found.week.map((d, i) => <button type="button" key={i} aria-pressed={day === i} className={posted.includes(i) ? 'done' : ''} onClick={() => setDay(i)}><b>{DAYS[i]}{posted.includes(i) ? ' ✓' : ''}</b>{d.hook}</button>)}</div>
      <div className="board">
        <div className="phone" aria-live="polite">
          <div className="bars">{x.shots.map((_, i) => <button type="button" key={i} aria-label={`Shot ${i + 1}`} aria-pressed={shot === i} onClick={() => setShot(i)} />)}</div>
          <strong>{s?.text || x.hook}</strong>
          <small>{s?.film}</small>
        </div>
        <div className="script">
          <p className="dim">{x.why}</p>
          <ol>{x.shots.map((sh, i) => <li key={i}><button type="button" aria-pressed={shot === i} onClick={() => setShot(i)}><b>{sh.seconds}s</b><span>{sh.film}<small>On screen: {sh.text}</small></span></button></li>)}</ol>
          <p className="caption">{x.caption} {x.tags.join(' ')}</p>
          <div className="row">
            <a className="go" href={link}>Make this video</a>
            <button type="button" onClick={() => { void navigator.clipboard.writeText(`${x.caption} ${x.tags.join(' ')}`); setCopied(true); }}>{copied ? 'Copied' : 'Copy caption'}</button>
            <button type="button" aria-pressed={posted.includes(day)} onClick={() => onPosted(day)}>{posted.includes(day) ? 'Posted ✓' : 'Mark posted'}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Working({ found }: { found: Found }) {
  const all = found.searches.flatMap((s) => s.items.map((x) => ({ ...x, platform: s.platform }))), top = all.filter((x) => x.views).sort((a, b) => b.views! - a.views!).slice(0, 6), most = top[0]?.views ?? 1;
  const name = (x: (typeof all)[number]) => (x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer nofollow">{x.title || x.url}</a> : x.title);
  return (
    <div className="two">
      <section>
        <h2>What is getting watched</h2>
        {top.map((x, i) => <div className="bar" key={i}><span>{name(x)}<small>{NAMES[x.platform]} · {x.views!.toLocaleString()} views</small></span><i style={{ width: `${Math.max(4, (x.views! / most) * 100)}%` }} /></div>)}
        {!top.length && <ol>{all.slice(0, 6).map((x, i) => <li key={i}>{name(x)}<small>{NAMES[x.platform]}</small></li>)}</ol>}
        {!all.length && <p>Nothing came back for these searches.</p>}
        <details><summary>What we searched</summary><ul>{found.searches.map((s) => <li key={`${s.platform} ${s.query}`}>{NAMES[s.platform]}: {s.query}<small>{s.why}</small></li>)}</ul></details>
      </section>
      <section>
        <h2>Your customers</h2>
        <p>{found.cares}</p>
        {!!found.questions.length && <><h3>Answer these on camera</h3><ul>{found.questions.map((q) => <li key={q}>{q}</li>)}</ul></>}
        <p className="dim">Written by AI. Check before you publish.</p>
      </section>
    </div>
  );
}

function Desk() {
  const [me, setMe] = useState<Me | null>(null), [brief, setBrief] = useState<Brief>(() => saved('filmdesk.brief', { name: '', business: '', audience: '', want: '' })), [kept, setKept] = useState<Kept | null>(() => saved<Kept | null>('filmdesk.week', null));
  const [editing, setEditing] = useState(!kept), [prompt, setPrompt] = useState(''), [answer, setAnswer] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { ask<Me>({ action: 'status' }).then(setMe, (e: Error) => setError(e.message)); }, []);
  const run = async (work: () => Promise<void>) => { setBusy(true); setError(''); try { await work(); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const show = (next: Kept) => { setKept(next); setEditing(false); if (!next.sample) keep('filmdesk.week', next); };
  const field = (key: keyof Brief, label: string, hint: string, max: number, need = false) => <label>{label}<input value={brief[key]} onChange={(e) => setBrief({ ...brief, [key]: e.target.value })} placeholder={hint} maxLength={max} required={need} minLength={need ? 2 : undefined} /></label>;
  return (
    <main>
      <header><a href="/">GetFilmdesk</a><a href="/studio">Studio</a></header>
      <div className="stage"><h1>What to post <em>this week</em></h1><p>Five videos for your business, each with what to film, what to write and why.</p></div>
      {me && !me.paid && <section><h2>Part of the paid plan</h2><p>Already paid? Open the studio and sign in or enter your code, then come back.</p><a className="go" href="/studio">Open the studio</a></section>}
      {me?.paid && !editing && kept && <div className="brief"><p><b>{brief.name || brief.business || 'Sample'}</b> {brief.want}</p><button type="button" onClick={() => setEditing(true)}>Change and research again</button></div>}
      {me?.paid && editing && (
        <form onSubmit={(e) => { e.preventDefault(); keep('filmdesk.brief', brief); void run(async () => show({ found: await ask<Found>({ action: 'search', business: brief.business, audience: brief.audience, want: brief.want }), posted: [] })); }}>
          <div className="fields">{field('name', 'Business name', 'Corner Cup', 60)}{field('business', 'What you do and where', 'coffee shop in Daly City', 200, true)}{field('audience', 'Who it is for', 'commuters and students nearby', 160)}{field('want', 'What you want', 'fill the slow afternoons', 300)}</div>
          <div className="row" role="group" aria-label="Common goals">{GOALS.map((g) => <button type="button" key={g} aria-pressed={brief.want === g} onClick={() => setBrief({ ...brief, want: g })}>{g}</button>)}</div>
          <button className="go big" disabled={busy}>{busy ? 'Planning your week…' : 'Plan my week'}</button>
          {busy && <p className="working" role="status">Choosing searches, reading what is popular, writing your scripts. About a minute.</p>}
          {me.admin && !busy && <button type="button" onClick={() => show({ found: SAMPLE, posted: [], sample: true })}>Show a sample week</button>}
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {me?.paid && kept && !editing && (
        <>
          {kept.sample && <p className="tag on">Sample data, to show the page. Not research.</p>}
          {kept.found.week.length ? <Week brief={brief} kept={kept} onPosted={(i) => show({ ...kept, posted: kept.posted.includes(i) ? kept.posted.filter((p) => p !== i) : [...kept.posted, i] })} /> : <section><p>No week could be written this time. What we found is below.</p></section>}
          <Working found={kept.found} />
        </>
      )}
      {me?.admin && (
        <details className="lab">
          <summary>Team lab</summary>
          <p className="row">{Object.entries(me.switched ?? {}).map(([k, on]) => <span key={k} className={on ? 'tag on' : 'tag'}>{k}: {on ? 'on' : 'off'}</span>)}</p>
          <form onSubmit={(e) => { e.preventDefault(); void run(async () => setAnswer((await ask<{ text: string }>({ action: 'lab', prompt })).text)); }}>
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Try an idea" placeholder="Try an idea: a 15 second story for a barber shop, scene by scene" maxLength={1500} required />
            <button className="go" disabled={busy}>Try it</button>
          </form>
          {answer && <pre>{answer}</pre>}
          <p className="row">{REPOS.map((repo) => <a key={repo} className="tag" href={`https://github.com/${repo}`} target="_blank" rel="noopener noreferrer">{repo}</a>)}</p>
        </details>
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><Desk /></StrictMode>);
