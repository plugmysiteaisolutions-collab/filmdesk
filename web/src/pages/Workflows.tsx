import { useState } from 'react';
import { unanswered, WORKFLOWS, workflowFilm } from '../../../src/core/workflows.ts';
import { type Brand, call, go, type Reviewed, useAction, useData } from '../api.ts';
import { Button, Field, Problem } from '../ui.tsx';

/** Pick a workflow, see its scenes in order, answer its questions, get the film. */
export function Workflows() {
  const [id, setId] = useState(WORKFLOWS[0]!.id), [answers, set] = useState<Record<string, string>>({}), { data: brand } = useData<Brand | null>('/brand'), { busy, error, run } = useAction();
  const w = WORKFLOWS.find((x) => x.id === id)!, left = unanswered(w, answers);
  const make = () => run('make', async () => {
    const made = await call<Reviewed>('/films', 'POST', { structure: 'problem-solution', formats: ['reel'], ai: false }), { id: film, updatedAt: _u, ...was } = made.film;
    await call(`/films/${film}`, 'PUT', { ...was, ...workflowFilm(w.id, brand!, answers, was.brief.formats), hooks: [], caption: '', hashtags: [] });
    go(`films/${film}`);
  });
  return <section className="flow" aria-label="Workflows">
    <h2>Start from a workflow</h2>
    <div className="lines-pick">{WORKFLOWS.map((x) => <button key={x.id} type="button" className={`btn ${x.id === id ? 'main' : 'plain'}`} aria-pressed={x.id === id} onClick={() => { setId(x.id); set({}); }}>{x.name}</button>)}</div>
    <p className="dim">For: {w.for}.</p>
    <ol>{w.steps.map((s) => <li key={s.part}><b>{s.part}</b>, {s.seconds}s. <span className="dim">{s.why}</span></li>)}</ol>
    {brand === null ? <p className="note">Set up your business first, so the film carries your name and colors. <a href="#brand">Set it up</a></p>
      : <form className="flow tight" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        {w.asks.map((a) => <Field key={`${w.id}-${a.id}`} label={a.optional ? `${a.label} (optional)` : a.label}>{a.list
          ? <textarea data-suggest="text" rows={3} maxLength={400} value={answers[a.id] ?? ''} placeholder={a.example} onChange={(e) => set({ ...answers, [a.id]: e.target.value })} />
          : <input data-suggest="text" maxLength={a.id.startsWith('r') && a.id.length === 2 ? 160 : 100} value={answers[a.id] ?? ''} placeholder={a.example} onChange={(e) => set({ ...answers, [a.id]: e.target.value })} />}</Field>)}
        <p className="dim">Type only what is true. A part you leave empty is left out of the film.</p>
        <Problem>{error}</Problem>
        <Button kind="main" type="submit" busy={!!busy} disabled={!brand || left.length > 0}>Make this film</Button>
      </form>}
  </section>;
}
