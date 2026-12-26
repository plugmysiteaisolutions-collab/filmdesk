// Personal automation: runs the owner's own video scripts as a list of steps, stopping for approval where it says so.
// The commands come only from a file on this computer. Nothing sent over the web can add or change one.
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

const Step = z.object({ name: z.string().min(1), run: z.string().min(1).optional(), approve: z.string().min(1).optional() })
  .refine((s) => !s.run !== !s.approve, 'A step either runs a command or asks for approval.');
const Pipeline = z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1), about: z.string().default(''), cwd: z.string().optional(), steps: z.array(Step).min(1) });
export type Pipeline = z.infer<typeof Pipeline>;
export type Run = { id: string; pipeline: string; name: string; status: 'running' | 'waiting' | 'done' | 'failed' | 'stopped'; step: number; steps: string[]; ask: string; folder: string; log: string; started: string };

export class Personal {
  private runs: Run[] = [];
  private children = new Map<string, ChildProcess>();
  constructor(readonly dir: string) {
    mkdirSync(join(dir, 'runs'), { recursive: true });
    if (existsSync(this.file('runs.json'))) this.runs = JSON.parse(readFileSync(this.file('runs.json'), 'utf8')) as Run[];
    // A run that was going when the studio closed did not finish.
    for (const r of this.runs) if (r.status === 'running') r.status = 'stopped';
  }
  private file(name: string) { return join(this.dir, name); }
  private save() { writeFileSync(this.file('runs.json.tmp'), JSON.stringify(this.runs.slice(0, 50))); renameSync(this.file('runs.json.tmp'), this.file('runs.json')); }
  pipelines(): Pipeline[] { return existsSync(this.file('pipelines.json')) ? z.array(Pipeline).parse(JSON.parse(readFileSync(this.file('pipelines.json'), 'utf8'))) : []; }
  view() { return { pipelines: this.pipelines().map((p) => ({ id: p.id, name: p.name, about: p.about, steps: p.steps.map((s) => ({ name: s.name, approval: !!s.approve })) })), runs: this.runs }; }
  private get(id: string) { const r = this.runs.find((x) => x.id === id); if (!r) throw new Error('That run was not found.'); return r; }

  start(pipelineId: string): Run {
    const p = this.pipelines().find((x) => x.id === pipelineId);
    if (!p) throw new Error('That automation was not found.');
    if (this.runs.some((r) => r.pipeline === p.id && (r.status === 'running' || r.status === 'waiting'))) throw new Error('This one is already in progress.');
    const id = `${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}-${randomBytes(2).toString('hex')}`;
    const folder = join(this.dir, 'runs', id); mkdirSync(folder, { recursive: true });
    const run: Run = { id, pipeline: p.id, name: p.name, status: 'running', step: 0, steps: p.steps.map((s) => s.name), ask: '', folder, log: '', started: new Date().toISOString() };
    this.runs.unshift(run); this.next(run, p);
    return run;
  }

  private next(run: Run, p: Pipeline) {
    const step = p.steps[run.step];
    if (!step) { run.status = 'done'; run.ask = ''; return this.save(); }
    if (step.approve) { run.status = 'waiting'; run.ask = step.approve; return this.save(); }
    run.status = 'running'; run.ask = ''; this.note(run, `\n== ${step.name}\n`);
    // Its own process group, so Stop also ends the tools the script started.
    const child = spawn('bash', ['-c', step.run!], { cwd: p.cwd, env: { ...process.env, RUN_DIR: run.folder }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    this.children.set(run.id, child);
    child.stdout!.on('data', (d: Buffer) => this.note(run, d.toString()));
    child.stderr!.on('data', (d: Buffer) => this.note(run, d.toString()));
    child.on('error', (e) => this.note(run, e.message));
    child.on('close', (code) => {
      this.children.delete(run.id);
      if (run.status !== 'running') return;
      if (code !== 0) { run.status = 'failed'; this.note(run, `\nStopped: this step ended with code ${code}.\n`); return this.save(); }
      run.step += 1; this.next(run, p);
    });
    this.save();
  }
  private note(run: Run, text: string) { run.log = (run.log + text).slice(-8000); }

  approve(id: string, step: number): Run {
    const run = this.get(id), p = this.pipelines().find((x) => x.id === run.pipeline);
    // The step number stops a second click from approving the next gate unseen.
    if (run.status !== 'waiting' || run.step !== step || !p) throw new Error('There is nothing to approve here.');
    run.step += 1; this.next(run, p);
    return run;
  }
  stop(id: string): Run {
    const run = this.get(id), child = this.children.get(id);
    if (run.status !== 'running' && run.status !== 'waiting') return run;
    run.status = 'stopped'; run.ask = '';
    if (child?.pid) try { process.kill(-child.pid, 'SIGTERM'); } catch { /* it had already ended */ }
    this.save();
    return run;
  }
  close() { for (const id of [...this.children.keys()]) this.stop(id); }
}
