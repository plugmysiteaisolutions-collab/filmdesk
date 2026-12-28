import { useEffect, useState } from 'react';
import { access, proof, leaving } from './trial.ts';
import { useAction } from './api.ts';
import { Button, Problem } from './ui.tsx';

export const SIGN_UP = 'https://plugmysite.com/filmdesk';
type Got = { lines?: string[]; left?: number; error?: string; upgrade?: boolean };

const CHOICE = 'filmdesk.ai';
const chosen = () => { try { return localStorage.getItem(CHOICE) === '1'; } catch { return false; } };
/** Whether they asked for AI, and whether their plan has it. */
export function useAi() {
  const [, again] = useState(0);
  useEffect(() => { const f = () => again((n) => n + 1); addEventListener('access', f); addEventListener('ai-choice', f); return () => { removeEventListener('access', f); removeEventListener('ai-choice', f); }; }, []);
  const a = access(), paid = a.paid && !!(proof().pass);
  return { a, paid, on: paid && chosen() };
}

/** The one switch for AI on a page. It is part of the paid plans, and someone without one is told so when they click it. */
export function AiChoice() {
  const { a, paid, on } = useAi(), [told, setTold] = useState(false);
  const change = (want: boolean) => {
    if (!paid) return setTold(true);
    try { localStorage.setItem(CHOICE, want ? '1' : '0'); } catch { /* Storage is off. */ }
    dispatchEvent(new Event('ai-choice'));
  };
  return <div className="ai-choice">
    <label><input type="checkbox" checked={on} onChange={(e) => change(e.target.checked)} /> Use AI to suggest lines <span className="dim">Paid plans</span></label>
    {told && !paid && <p className="upsell" role="status">{a.paid ? 'Sign in to use AI suggestions.' : 'AI suggestions come with a paid plan.'} {!a.paid && a.email ? <a className="btn main" href="#account">Upgrade</a> : <a className="btn main" href={SIGN_UP} onClick={leaving}>Sign in</a>}</p>}
  </div>;
}

/** Three AI lines for one scene, once AI is switched on. PlugMySite writes them, counts them and checks the plan again. */
export function Suggest({ business, part, line, script, pick }: { business: string; part: string; line: string; script: string; pick: (x: string) => void }) {
  const [got, setGot] = useState<Got>(), { busy, error, run } = useAction(), { on } = useAi();
  if (!on) return null;
  const ask = () => run('ai', async () => {
    const r = await fetch('/api/suggest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), business: business.slice(0, 200), part: part.slice(0, 40), line: line.slice(0, 160), script }) }).catch(() => null);
    const d = ((await r?.json().catch(() => null)) ?? {}) as Got;
    if (!d.lines && !d.upgrade) throw new Error(d.error ?? 'Suggestions did not work just now. Try again.');
    setGot(d);
  });
  return <div className="suggest">
    {got?.upgrade ? <p className="upsell">{got.error} <a className="btn main" href="#account">Upgrade</a></p> : <Button kind="quiet" busy={!!busy} onClick={() => void ask()}>Suggest lines with AI</Button>}
    {got?.lines && <div className="lines-pick" aria-label="Suggested by AI">{got.lines.map((x) => <button key={x} type="button" className="btn plain" onClick={() => pick(x)}>{x.replaceAll('*', '')}</button>)}</div>}
    {typeof got?.left === 'number' && !got.upgrade && <small className="dim">{got.left} AI {got.left === 1 ? 'credit' : 'credits'} left this month.</small>}
    <Problem>{error}</Problem>
  </div>;
}

/** Writes every line of a format from one sentence about the business. The person reads and changes it before anything is posted. */
export function FillWords({ business, format, slots, fill }: { business: string; format: string; slots: { label: string; max: number; sample: string }[]; fill: (lines: string[]) => void }) {
  const [about, setAbout] = useState(''), [got, setGot] = useState<Got>(), { busy, error, run } = useAction(), { on } = useAi();
  const ask = () => run('ai', async () => {
    const r = await fetch('/api/suggest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), task: 'fill', business: business.slice(0, 200), about, format, slots }) }).catch(() => null);
    const d = ((await r?.json().catch(() => null)) ?? {}) as Got;
    if (!d.lines && !d.upgrade) throw new Error(d.error ?? 'That did not work just now. Try again.');
    if (d.lines) fill(d.lines); setGot(d);
  });
  return <div className="suggest fill"><AiChoice />
    {on && <form onSubmit={(e) => { e.preventDefault(); void ask(); }}><label className="field"><span className="lab">What is this ad about?</span><textarea rows={2} maxLength={800} minLength={8} required value={about} placeholder="We fix heaters the same day in Oakland" onChange={(e) => setAbout(e.target.value)} /></label>
      {got?.upgrade ? <p className="upsell">{got.error} <a className="btn main" href="#account">Upgrade</a></p> : <Button type="submit" busy={!!busy}>{got?.lines ? 'Write it again' : 'Write it with AI'}</Button>}
      {got?.lines && <small role="status">Written. Read it once and change what is not true.{typeof got.left === 'number' ? ` ${got.left} AI ${got.left === 1 ? 'credit' : 'credits'} left this month.` : ''}</small>}</form>}
    <Problem>{error}</Problem></div>;
}
