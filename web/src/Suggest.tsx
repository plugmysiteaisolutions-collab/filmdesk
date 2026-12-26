import { useState } from 'react';
import { access, proof } from './trial.ts';
import { useAction } from './api.ts';
import { Button, Problem } from './ui.tsx';

export const SIGN_UP = 'https://plugmysite.com/filmdesk';
type Got = { lines?: string[]; left?: number; error?: string; upgrade?: boolean };

/** Three AI lines for one scene. PlugMySite writes them, counts them and takes people through sign-up and payment. */
export function Suggest({ business, part, line, pick }: { business: string; part: string; line: string; pick: (x: string) => void }) {
  const [got, setGot] = useState<Got & { status?: number }>(), { busy, error, run } = useAction(), a = access();
  if (!a.email || !proof().pass) return <p className="hint"><a href={SIGN_UP}>Sign in for AI line ideas</a></p>;
  const ask = () => run('ai', async () => {
    const r = await fetch('/api/suggest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...proof(), business: business.slice(0, 200), part: part.slice(0, 40), line: line.slice(0, 160) }) }).catch(() => null);
    const d = ((await r?.json().catch(() => null)) ?? {}) as Got;
    if (!d.lines && !d.upgrade) throw new Error(d.error ?? 'Suggestions did not work just now. Try again.');
    setGot({ ...d, status: r?.status });
  });
  return <div className="suggest">
    {got?.upgrade ? <p className="upsell">{got.error} <a className="btn main" href="#account">Upgrade</a></p> : <Button kind="quiet" busy={!!busy} onClick={() => void ask()}>Suggest lines with AI</Button>}
    {got?.lines && <div className="lines-pick" aria-label="Suggested by AI">{got.lines.map((x) => <button key={x} type="button" className="btn plain" onClick={() => pick(x)}>{x.replaceAll('*', '')}</button>)}</div>}
    {typeof got?.left === 'number' && !got.upgrade && <small className="dim">{got.left} AI {got.left === 1 ? 'request' : 'requests'} left. <a href="#account">Get more</a></small>}
    <Problem>{error}</Problem>
  </div>;
}
