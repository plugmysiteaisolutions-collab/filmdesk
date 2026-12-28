import { apart } from '../local/whose.ts';
import { useEffect, useMemo, useState } from 'react';
import { unanswered, type Workflow, WORKFLOWS, workflowFilm } from '../../../src/core/workflows.ts';
import { shotFor } from '../../../src/core/filming.ts';
import { Brand as Shape } from '../../../src/core/schema.ts';
import { type Brand, call, type Film, go, type Options, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { Peek } from '../Peek.tsx';
import { Frame } from '../Preview.tsx';
import { Button, Field, Page, Problem, Waiting } from '../ui.tsx';

/** Answers are kept as they are typed, so leaving and coming back loses nothing and next week starts from last week. */
const key = (id: string) => apart(`filmdesk.workflow.${id}`);
const kept = (id: string): Record<string, string> => { try { const v = JSON.parse(localStorage.getItem(key(id)) ?? '{}') as unknown; return v && typeof v === 'object' ? (v as Record<string, string>) : {}; } catch { return {}; } };
const GOALS: Record<Workflow['goal'], string> = { leads: 'Get inquiries', bookings: 'Fill the calendar', sales: 'Sell something', launch: 'Launch', retention: 'Keep customers', hiring: 'Hire', awareness: 'Get known' };
const length = (w: Workflow) => w.steps.reduce((n, s) => n + s.seconds, 0);

export function Workflows({ id, options }: { id: string; options: Options }) {
  const w = WORKFLOWS.find((x) => x.id === id);
  return w ? <Guide key={w.id} w={w} options={options} /> : <Choose options={options} />;
}

function Choose({ options }: { options: Options }) {
  const { data: brand } = useData<Brand | null>('/brand'), shown = useMemo(() => brand ?? Shape.parse({ name: 'Your business' }), [brand]), reel = options.formats.find((f) => f.id === 'reel')!, first = useMemo(() => new Map(WORKFLOWS.map((w) => { const { scenes } = workflowFilm(w.id, shown, Object.fromEntries(w.asks.map((a) => [a.id, a.example]))); return [w.id, [scenes[0]!, scenes[Math.min(2, scenes.length - 1)]!]] as const; })), [shown]);
  const [goal, setGoal] = useState(''), list = WORKFLOWS.filter((w) => !goal || w.goal === goal), goals = [...new Set(WORKFLOWS.map((w) => w.goal))];
  return <Page title="Pick the *job*" lead="Answer a few questions, add your photos, and leave with a video, a caption and a shot list.">
    <div className="ntabs tabs" role="group" aria-label="What should it do?">{[['', 'All'] as const, ...goals.map((g) => [g, GOALS[g]] as const)].map(([g, name]) => <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(g)}>{name}</button>)}</div>
    <ul className="jobs drawn">{list.map((w) => <li key={w.id}><a href={`#films/workflows/${w.id}`}><i aria-hidden="true">{first.get(w.id)!.map((s) => <Frame key={s.id} scene={s} brand={shown} format={reel} label="" />)}</i><b>{w.name}</b><span>{w.for}</span><small>{w.steps.length} scenes, about {length(w)} seconds, {w.asks.filter((a) => !a.optional).length} questions{Object.values(kept(w.id)).some(Boolean) ? '. Draft saved' : ''}</small></a></li>)}</ul>
  </Page>;
}

/** Just enough to put their name on the film, asked here so nobody has to leave. */
export function Business({ onDone }: { onDone: () => void }) {
  const [b, set] = useState({ name: '', what: '', action: '' }), { busy, error, run } = useAction();
  return <form className="flow tight" onSubmit={(e) => { e.preventDefault(); void run('go', async () => { await call('/brand', 'PUT', Shape.parse(b)); onDone(); }); }}>
    <p className="note">First, whose film is this? You can change colors and logo later.</p>
    <Field label="Business name"><input required maxLength={80} value={b.name} onChange={(e) => set({ ...b, name: e.target.value })} /></Field>
    <Field label="What do you sell?"><input maxLength={400} value={b.what} onChange={(e) => set({ ...b, what: e.target.value })} /></Field>
    <Field label="What should viewers do next?"><input maxLength={120} placeholder="Call or text us" value={b.action} onChange={(e) => set({ ...b, action: e.target.value })} /></Field>
    <Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Continue</Button></form>;
}

/** The same question on a page of its own, next to finished films so the page shows what it is for. */
export const Whose = ({ films, onDone }: { films: [string, string, string]; onDone: () => void }) => <div className="yours whose"><Business onDone={onDone} /><Peek films={films} /></div>;

function Guide({ w, options }: { w: Workflow; options: Options }) {
  const [answers, set] = useState(() => kept(w.id)), brand = useData<Brand | null>('/brand'), films = useData<Saved<Film>[]>('/films'), { busy, error, run } = useAction();
  useEffect(() => { try { localStorage.setItem(key(w.id), JSON.stringify(answers)); } catch { /* Kept for this visit only. */ } }, [w.id, answers]);
  const left = unanswered(w, answers), needed = w.asks.filter((a) => !a.optional).length, reel = options.formats.find((f) => f.id === 'reel')!, mine = films.data?.filter((f) => f.workflow === w.id) ?? [];
  // The storyboard fills as they type. Until a question is answered its scene shows the example, marked as one.
  const preview = useMemo(() => {
    const shown = brand.data ?? Shape.parse({ name: 'Your business' }), filled = Object.fromEntries(w.asks.map((a) => [a.id, answers[a.id]?.trim() || a.example]));
    return { brand: shown, film: workflowFilm(w.id, shown, filled) };
  }, [w, answers, brand.data]);
  const asksOf = (part: string) => { const s = w.steps.find((x) => x.part === part)!; return w.asks.filter((a) => [s.headline, ...(s.items ?? [])].some((t) => t.includes(`{${a.id}}`))); };
  const make = () => run('make', async () => {
    const made = await call<Reviewed>('/films', 'POST', { structure: 'problem-solution', formats: ['reel'], ai: false }), { id: film, updatedAt: _u, ...was } = made.film;
    await call(`/films/${film}`, 'PUT', { ...was, ...workflowFilm(w.id, brand.data!, answers, was.brief.formats) });
    go(`films/${film}`);
  });
  return <Page title={w.name} lead={`For ${w.for.toLowerCase()}.`}>
    <div className="wf">
      <section className="flow tight" aria-label="Your answers"><h2>1. Your answers</h2>
        {brand.data === undefined ? <Waiting error={brand.error} /> : brand.data === null ? <Business onDone={() => void brand.load()} />
          : <form className="flow tight" onSubmit={(e) => { e.preventDefault(); void make(); }}>
            <p className="dim" role="status">{needed - left.length} of {needed} answered. Saved in this browser as you type.</p>
            {w.asks.map((a) => { const props = { 'data-suggest': 'text', value: answers[a.id] ?? '', placeholder: a.example, onChange: (e: { target: { value: string } }) => set({ ...answers, [a.id]: e.target.value }) }; return <Field key={a.id} label={a.optional ? `${a.label} (optional)` : a.label}>{a.list ? <textarea rows={3} maxLength={400} {...props} /> : <input maxLength={/^r\d$/.test(a.id) ? 160 : 100} {...props} />}</Field>; })}
            <p className="dim">Type only what is true. An optional part you leave empty is left out.</p>
            <Problem>{error}</Problem>
            <Button kind="main" type="submit" busy={!!busy} disabled={left.length > 0}>Make this film</Button>
            {left.length > 0 && <p className="hint">Still needed: {left.join(', ')}.</p>}
            {Object.values(answers).some(Boolean) && <Button kind="quiet" onClick={() => set({})}>Clear my answers</Button>}
          </form>}
        {mine.length > 0 && <><h3>Films you made with this</h3><ul className="rows">{mine.map((f) => <li key={f.id}><a href={`#films/${f.id}`}>{f.title}</a><span className="dim">{new Date(f.updatedAt).toLocaleDateString([], { dateStyle: 'medium' })}</span></li>)}</ul></>}
      </section>
      <section aria-label="Your storyboard"><h2>2. Your storyboard</h2><p className="dim">Get these shots on your phone. You add them on the next screen.</p>
        <ol className="boards">{preview.film.scenes.map((s) => { const asks = asksOf(s.role), waiting = asks.filter((a) => !answers[a.id]?.trim()), out = waiting.some((a) => a.optional); return <li key={s.id} className={out ? 'out' : undefined}>
          <Frame scene={s} brand={preview.brand} format={reel} />
          <div><b>{s.role}</b> <span className="dim">{s.seconds}s{out ? '. Left out until you answer' : waiting.length ? '. Example words' : ''}</span><p className="shot-tip">{shotFor(w.id, s.role)}</p></div></li>; })}</ol>
      </section>
    </div>
  </Page>;
}
