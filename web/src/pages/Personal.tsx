import { useEffect } from 'react';
import { call, useAction, useData } from '../api.ts';
import { Button, Page, Problem, Waiting } from '../ui.tsx';
import type { Personal, Run } from '../../../src/server/personal.ts';

const WORDS: Record<Run['status'], string> = { running: 'Running', waiting: 'Waiting for you', done: 'Done', failed: 'Failed', stopped: 'Stopped' };

export function PersonalPage() {
  const { data, error, load } = useData<ReturnType<Personal['view']>>('/personal'), act = useAction();
  const busy = data?.runs.some((r) => r.status === 'running');
  useEffect(() => { if (!busy) return; const t = setInterval(() => void load(), 2000); return () => clearInterval(t); }, [busy, load]);
  const send = (name: string, path: string, body: unknown = {}) => void act.run(name, async () => { await call(path, 'POST', body); await load(); });
  return <Page title="My videos" lead="Your own scripts, run step by step on this computer. Each run stops for your OK, and nothing is posted.">
    <Problem>{act.error}</Problem>
    {!data ? <Waiting error={error} /> : !data.pipelines.length ? <div className="empty"><h2>No automations yet</h2><p>Add them in data/personal/pipelines.json.</p></div> : <>
      <div className="two">{data.pipelines.map((p) => <section key={p.id}><h2>{p.name}</h2><p>{p.about}</p><ol>{p.steps.map((s) => <li key={s.name}>{s.name}{s.approval ? ' (your OK)' : ''}</li>)}</ol><Button kind="main" busy={act.busy === p.id} onClick={() => send(p.id, `/personal/${p.id}/run`)}>Run</Button></section>)}</div>
      {data.runs.map((r) => <section key={r.id}><h2>{r.name}: {WORDS[r.status]}</h2>
        <p className="dim">Step {Math.min(r.step + 1, r.steps.length)} of {r.steps.length}: {r.steps[Math.min(r.step, r.steps.length - 1)]}. Files: {r.folder}</p>
        {r.status === 'waiting' && <p className="note" role="status">{r.ask}</p>}
        {r.status === 'waiting' && <Button kind="main" busy={act.busy === r.id} onClick={() => send(r.id, `/personal/runs/${r.id}/approve`, { step: r.step })}>Approve and continue</Button>}
        {(r.status === 'waiting' || r.status === 'running') && <Button kind="danger" onClick={() => send(`stop${r.id}`, `/personal/runs/${r.id}/stop`)}>Stop</Button>}
        {r.log && <details open={r.status === 'failed' || r.status === 'waiting'}><summary>Output</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 320, overflow: 'auto' }}>{r.log}</pre></details>}
      </section>)}
    </>}
  </Page>;
}
