import { useState } from 'react';
import { values } from '../../../src/core/draft.ts';
import { Brief } from '../../../src/core/schema.ts';
import { answerAt, DAY_MOST, due, type Finder, lengthOn, placeOf, PLACES, replyNotes, searches, type Spot, Spot as SpotShape, starters, STATES } from '../../../src/core/reach.ts';
import { type Brand, call, day, iso, type Saved, useAction, useData } from '../api.ts';
import { Button, Field, Page, Problem, Waiting } from '../ui.tsx';
import '../reach.css';

type Got = { finder: Finder; spots: Saved<Spot>[] };
const later = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };

export function ReachPage() {
  const { data, error, load } = useData<Got>('/reach'), own = useData<Brand | null>('/brand'), [open, setOpen] = useState('');
  if (!data || own.data === undefined) return <Page title="Get *seen*"><Waiting error={error || own.error} /></Page>;
  const { finder, spots } = data, today = iso(), sentToday = spots.filter((s) => s.sent === today).length, back = due(spots, today), count = (...states: Spot['state'][]) => spots.filter((s) => states.includes(s.state)).length;
  const groups = (['todo', 'talking', 'sent', 'won', 'closed'] as const).map((k) => [k, spots.filter((s) => s.state === k)] as const).filter(([, l]) => l.length);
  return <Page title="Get *seen*" lead="Find people already talking about what you sell, give one good answer, and keep track of who writes back. You post every reply yourself, from your own account.">
    {spots.length > 0 && <dl className="stats"><div><dt>Answered today</dt><dd>{sentToday} of {DAY_MOST}</dd></div><div><dt>Answered in all</dt><dd>{count('sent', 'talking', 'won', 'closed')}</dd></div><div><dt>Talking</dt><dd>{count('talking')}</dd></div><div><dt>Customers</dt><dd>{count('won')}</dd></div></dl>}
    {back.length > 0 && <section><h2>Go back to these today</h2><ul className="talks">{back.map((s) => <li key={s.id}><button type="button" className="talk-head" onClick={() => { setOpen(s.id); setTimeout(() => document.getElementById(`spot-${s.id}`)?.scrollIntoView({ block: 'center' }), 50); }}><b>{s.who || PLACES[placeOf(s.url)].name}</b><span>{s.said || s.url}</span></button></li>)}</ul></section>}
    <Look key={JSON.stringify(finder)} finder={finder} brand={own.data} fresh={!spots.length} done={load} />
    <Add done={async (id) => { await load(); setOpen(id); }} />
    {groups.map(([k, list]) => <section key={k}><h2>{STATES[k]} <span className="dim">{list.length}</span></h2><ul className="talks">{list.map((s) => <One key={s.id} spot={s} all={spots} finder={finder} today={sentToday} open={open === s.id} toggle={() => setOpen(open === s.id ? '' : s.id)} done={load} />)}</ul></section>)}
  </Page>;
}

/** Nobody should have to guess what to type, so these fill the page with real searches at one tap. */
const EXAMPLES: Finder[] = [{ sell: 'launch video', who: 'startup founders', town: '', link: '' }, { sell: 'AC repair', who: 'homeowners', town: 'Austin', link: '' }, { sell: 'wedding cake', who: 'brides', town: 'Denver', link: '' }, { sell: 'bookkeeping', who: 'small business owners', town: '', link: '' }];
function Look({ finder, brand, fresh, done }: { brand: Brand | null; fresh: boolean; finder: Finder; done: () => Promise<unknown> }) {
  const [f, set] = useState<Finder>(() => (finder.sell || !brand?.what ? finder : { sell: (values(brand, Brief.parse({})).services[0] ?? '').toLowerCase(), who: brand.audience.length <= 60 ? brand.audience : '', town: brand.location.length <= 60 ? brand.location : '', link: brand.website })), [shown, setShown] = useState(EXAMPLES[0]!), { busy, error, run } = useAction(), up = (x: Partial<Finder>) => set({ ...f, ...x }), same = JSON.stringify(f) === JSON.stringify(finder), empty = !f.sell.trim(), use = empty ? shown : f, list = searches(use);
  const tries = empty && <div className="tries"><p>Tap one to see it work, or type your own below.</p><div className="groups" role="group" aria-label="Examples">{EXAMPLES.map((x) => <button key={x.sell} type="button" className={`btn ${x === shown ? 'on' : 'plain'}`} aria-pressed={x === shown} onClick={() => setShown(x)}>{x.sell}{x.town && ` in ${x.town}`}</button>)}</div></div>;
  return <section><h2>1. Find a post</h2>
    {tries}<form className="flow tight" onSubmit={(e) => { e.preventDefault(); void run('look', async () => { await call('/reach/finder', 'PUT', f); await done(); }); }}>
      <Field label="What do you sell?" hint="In the words a customer would type."><input placeholder={shown.sell} value={f.sell} maxLength={60} onChange={(e) => up({ sell: e.target.value })} /></Field>
      <details open={!!(finder.who || finder.town || finder.link)}><summary>Add who you help, your town and your page</summary><div className="grid three"><Field label="Who you help" hint="For popular posts, such as restaurant owners."><input value={f.who} maxLength={60} onChange={(e) => up({ who: e.target.value })} /></Field>
      <Field label="Town" hint="Leave empty if you sell everywhere."><input value={f.town} maxLength={60} onChange={(e) => up({ town: e.target.value })} /></Field>
      <Field label="Your page" hint="Used only when someone asks for a name."><input type="url" value={f.link} placeholder="https://" onChange={(e) => up({ link: e.target.value })} /></Field></div></details>
      {!same && <div className="acts"><Button type="submit" busy={!!busy}>Remember this</Button></div>}
    </form><Problem>{error}</Problem>
    <ul className="looks">{list.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer"><small>{PLACES[s.place].name}</small><b>{s.name}</b><span>{s.why}</span></a></li>)}</ul>
    <p className="dim">These open on the site itself, so you may need to be signed in there. When a post is worth answering, copy its link and add it below.</p>
    {fresh && <><h3>Then answer it, three ways</h3><p className="dim">Save a post below and start from one of these. The blanks are for what only you know.</p><ul className="openers">{starters(use, 'x').map((s) => <li key={s.name}><b>{s.name}</b><p>{s.text}</p></li>)}</ul></>}
  </section>;
}

function Add({ done }: { done: (id: string) => Promise<void> }) {
  const [x, set] = useState({ url: '', who: '', said: '' }), { busy, error, run } = useAction(), place = PLACES[placeOf(x.url)];
  return <section><h2>2. Save it here</h2><form className="grid" onSubmit={(e) => { e.preventDefault(); void run('add', async () => { const s = await call<Saved<Spot>>('/spots', 'POST', x); set({ url: '', who: '', said: '' }); await done(s.id); }); }}>
    <Field label="Link to the post" {...(x.url && { hint: place.rule })}><input type="url" required value={x.url} placeholder="https://" onChange={(e) => set({ ...x, url: e.target.value })} /></Field>
    <Field label="Who wrote it"><input value={x.who} maxLength={80} onChange={(e) => set({ ...x, who: e.target.value })} /></Field>
    <Field label="What they said" hint="Paste it, so you answer what they really asked."><textarea rows={3} value={x.said} maxLength={1500} onChange={(e) => set({ ...x, said: e.target.value })} /></Field>
    <div className="acts"><Button type="submit" kind="main" busy={!!busy}>Write a reply</Button></div></form><Problem>{error}</Problem></section>;
}

function One({ spot, all, finder, today, open, toggle, done }: { spot: Saved<Spot>; all: Saved<Spot>[]; finder: Finder; today: number; open: boolean; toggle: () => void; done: () => Promise<unknown> }) {
  const [reply, setReply] = useState(spot.reply), [note, setNote] = useState(spot.note), [told, setTold] = useState(''), { busy, error, run } = useAction();
  const place = placeOf(spot.url), others = all.filter((s) => s.id !== spot.id && s.reply), notes = replyNotes({ ...spot, reply }, others, today), stop = notes.some((n) => n.stop), to = answerAt(spot.url, reply.trim());
  const save = (x: Partial<Spot>) => run('save', async () => { await call(`/spots/${spot.id}`, 'PUT', { ...SpotShape.parse(spot), reply, note, ...x }); await done(); });
  // The window has to open straight from the click, or the browser blocks it. The copy is for places that cannot be filled in.
  const answer = () => { window.open(to.url, '_blank', 'noopener'); if (to.filled) setTold('Check it on X and press Reply there. Then come back and press "I posted it".'); else void navigator.clipboard.writeText(reply.trim()).then(() => setTold('Your reply is copied. Paste it under the post, then press "I posted it".'), () => setTold('Copy your reply, paste it under the post, then press "I posted it".')); void save({}); };
  return <li id={`spot-${spot.id}`} className={open ? 'open' : undefined}>
    <button type="button" className="talk-head" aria-expanded={open} onClick={toggle}><b>{spot.who || PLACES[place].name}</b><span>{spot.said || spot.url}</span>{spot.again && (spot.state === 'sent' || spot.state === 'talking') && <small>Go back {day(spot.again)}</small>}</button>
    {open && <div className="flow tight">
      {spot.said && <blockquote>{spot.said}</blockquote>}<p><a href={spot.url} target="_blank" rel="noreferrer">See the post on {place === 'other' ? 'its page' : PLACES[place].name}</a></p>
      {spot.state === 'todo' && !reply && <div className="lines-pick">{starters(finder, place).map((s) => <button key={s.name} type="button" className="btn plain" onClick={() => setReply(s.text)}>{s.name}</button>)}</div>}
      <Field label="Your reply" hint={`${lengthOn(place, reply.trim())} of ${PLACES[place].max.toLocaleString()} characters. ${PLACES[place].rule}`}><textarea rows={5} value={reply} onChange={(e) => setReply(e.target.value)} /></Field>
      {notes.map((n) => <p key={n.text} className={`note ${n.stop ? 'fix' : 'improve'}`}><b>{n.stop ? 'Fix: ' : 'Better: '}</b>{n.text}</p>)}
      {spot.state !== 'todo' && <Field label="Notes"><input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></Field>}
      {told && <p role="status">{told}</p>}<Problem>{error}</Problem>
      <div className="acts">
        {spot.state === 'todo' && <><Button kind="main" disabled={!reply.trim() || stop} onClick={answer}>{to.filled ? 'Open it on X' : 'Copy and open the post'}</Button><Button disabled={!reply.trim() || stop} busy={busy === 'save'} onClick={() => void save({ state: 'sent', sent: iso(), again: later(2) })}>I posted it</Button></>}
        {spot.state === 'sent' && <Button kind="main" onClick={() => void save({ state: 'talking', again: later(3) })}>They wrote back</Button>}
        {spot.state === 'talking' && <><Button kind="main" onClick={() => void save({ state: 'won', again: '' })}>They became a customer</Button><Button onClick={() => void save({ again: later(3) })}>Remind me in three days</Button></>}
        {(reply !== spot.reply || note !== spot.note) && <Button busy={busy === 'save'} onClick={() => void save({})}>Save</Button>}
        {(spot.state === 'sent' || spot.state === 'talking') && <Button kind="quiet" onClick={() => void save({ state: 'closed', again: '' })}>Close it</Button>}
        <Button kind="quiet" onClick={() => { if (confirm('Remove this post from your list?')) void run('del', async () => { await call(`/spots/${spot.id}`, 'DELETE'); await done(); }); }}>Remove</Button>
      </div></div>}
  </li>;
}
