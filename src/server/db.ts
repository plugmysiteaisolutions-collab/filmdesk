import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Saved } from '../core/schema.ts';

export type Kind = 'brand' | 'film' | 'post' | 'result' | 'asset' | 'render' | 'settings' | 'site' | 'client' | 'plan' | 'campaign' | 'pitch' | 'run' | 'blueprint' | 'order' | 'member' | 'card' | 'play' | 'spot' | 'format' | 'review';
export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export class Conflict extends Error { override name = 'Conflict'; }

export class Store {
  readonly db: DatabaseSync; private secret: Buffer;
  constructor(readonly dir: string) {
    mkdirSync(join(dir, 'files'), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(join(dir, 'studio.db'));
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS workspaces(id TEXT PRIMARY KEY, name TEXT NOT NULL, created TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS keys(hash TEXT PRIMARY KEY, id TEXT UNIQUE NOT NULL, workspace TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, label TEXT NOT NULL, hint TEXT NOT NULL, created TEXT NOT NULL, used TEXT);
      CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, key_hash TEXT NOT NULL REFERENCES keys(hash) ON DELETE CASCADE, expires TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS docs(workspace TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, version INTEGER NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(workspace, kind, id));
      CREATE TABLE IF NOT EXISTS links(code TEXT PRIMARY KEY, workspace TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, post TEXT NOT NULL, url TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS clicks(code TEXT NOT NULL REFERENCES links(code) ON DELETE CASCADE, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(code, day));
      CREATE TABLE IF NOT EXISTS shares(code TEXT PRIMARY KEY, workspace TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, what TEXT NOT NULL, target TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS usage(workspace TEXT NOT NULL, what TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(workspace, what, day));
      CREATE TABLE IF NOT EXISTS costs(workspace TEXT NOT NULL, month TEXT NOT NULL, what TEXT NOT NULL, ref TEXT NOT NULL, amount REAL NOT NULL, PRIMARY KEY(workspace, month, what, ref));`);
    const file = join(dir, 'secret');
    if (process.env.STUDIO_SECRET) this.secret = createHash('sha256').update(process.env.STUDIO_SECRET).digest();
    else { if (!existsSync(file)) { writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 }); chmodSync(file, 0o600); } this.secret = Buffer.from(readFileSync(file, 'utf8').trim(), 'hex'); }
  }
  seal(text: string) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', this.secret, iv); const body = Buffer.concat([c.update(text, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64'); }
  sign(text: string) { return createHmac('sha256', this.secret).update(text).digest('base64url'); }
  open(sealed: string) { const b = Buffer.from(sealed, 'base64'), d = createDecipheriv('aes-256-gcm', this.secret, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'); }

  createWorkspace(name: string) { const id = randomUUID(); this.db.prepare('INSERT INTO workspaces VALUES(?,?,?)').run(id, name, new Date().toISOString()); return id; }
  workspaces() { return this.db.prepare('SELECT id, name, created FROM workspaces ORDER BY created').all() as { id: string; name: string; created: string }[]; }
  createKey(workspace: string, label: string) {
    const key = `ps_${randomBytes(24).toString('base64url')}`, id = randomUUID();
    this.db.prepare('INSERT INTO keys(hash,id,workspace,label,hint,created) VALUES(?,?,?,?,?,?)').run(hash(key), id, workspace, label, key.slice(-4), new Date().toISOString()); return { id, key };
  }
  keys(workspace: string) { return this.db.prepare('SELECT id, label, hint, created, used FROM keys WHERE workspace=? ORDER BY created').all(workspace) as { id: string; label: string; hint: string; created: string; used: string | null }[]; }
  removeKey(workspace: string, id: string) { return this.db.prepare('DELETE FROM keys WHERE workspace=? AND id=? AND (SELECT count(*) FROM keys WHERE workspace=?) > 1').run(workspace, id, workspace).changes > 0; }
  byKey(key: string) { const h = hash(key), row = this.db.prepare('SELECT workspace FROM keys WHERE hash=?').get(h) as { workspace: string } | undefined; if (row) this.db.prepare('UPDATE keys SET used=? WHERE hash=?').run(new Date().toISOString(), h); return row?.workspace; }
  createSession(key: string, days = 30) { const token = randomBytes(32).toString('base64url'); this.db.prepare('DELETE FROM sessions WHERE expires < ?').run(new Date().toISOString()); this.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token), hash(key), new Date(Date.now() + days * 864e5).toISOString()); return token; }
  bySession(token: string) { return (this.db.prepare('SELECT k.workspace FROM sessions s JOIN keys k ON k.hash=s.key_hash WHERE s.hash=? AND s.expires>?').get(hash(token), new Date().toISOString()) as { workspace: string } | undefined)?.workspace; }
  endSession(token: string) { this.db.prepare('DELETE FROM sessions WHERE hash=?').run(hash(token)); }

  private row<T>(r: Record<string, unknown>): Saved<T> { return { ...JSON.parse(r.data as string), id: r.id, version: r.version, updatedAt: r.updated } as Saved<T>; }
  list<T>(ws: string, kind: Kind) { return this.db.prepare('SELECT * FROM docs WHERE workspace=? AND kind=? ORDER BY updated DESC').all(ws, kind).map((r) => this.row<T>(r)); }
  get<T>(ws: string, kind: Kind, id: string) { const r = this.db.prepare('SELECT * FROM docs WHERE workspace=? AND kind=? AND id=?').get(ws, kind, id); return r ? this.row<T>(r) : null; }
  /** Pass the version you read to avoid overwriting someone else's edit. */
  put<T extends object>(ws: string, kind: Kind, id: string, data: T, version?: number): Saved<T> {
    const now = new Date().toISOString(), json = JSON.stringify(data);
    if (version !== undefined) { if (!this.db.prepare('UPDATE docs SET data=?, version=version+1, updated=? WHERE workspace=? AND kind=? AND id=? AND version=?').run(json, now, ws, kind, id, version).changes) throw new Conflict('Someone else changed this while you were editing. Reload to see the latest.'); }
    else this.db.prepare('INSERT INTO docs VALUES(?,?,?,?,1,?) ON CONFLICT(workspace,kind,id) DO UPDATE SET data=excluded.data, version=version+1, updated=excluded.updated').run(ws, kind, id, json, now);
    return this.get<T>(ws, kind, id)!;
  }
  remove(ws: string, kind: Kind, id: string) { return this.db.prepare('DELETE FROM docs WHERE workspace=? AND kind=? AND id=?').run(ws, kind, id).changes > 0; }

  setLink(ws: string, post: string, url: string) {
    const had = this.db.prepare('SELECT code FROM links WHERE workspace=? AND post=?').get(ws, post) as { code: string } | undefined;
    if (!url) { if (had) this.db.prepare('DELETE FROM links WHERE code=?').run(had.code); return ''; }
    const code = had?.code ?? randomBytes(5).toString('base64url');
    this.db.prepare('INSERT INTO links VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET url=excluded.url').run(code, ws, post, url); return code;
  }
  links(ws: string) { return new Map((this.db.prepare('SELECT l.post, l.code, coalesce(sum(c.n),0) n FROM links l LEFT JOIN clicks c ON c.code=l.code WHERE l.workspace=? GROUP BY l.code').all(ws) as { post: string; code: string; n: number }[]).map((r) => [r.post, { code: r.code, clicks: r.n }])); }
  follow(code: string, count: boolean) { const r = this.db.prepare('SELECT url FROM links WHERE code=?').get(code) as { url: string } | undefined; if (r && count) this.db.prepare('INSERT INTO clicks VALUES(?,?,1) ON CONFLICT(code,day) DO UPDATE SET n=n+1').run(code, new Date().toISOString().slice(0, 10)); return r?.url; }
  setShare(code: string, ws: string, what: 'plan' | 'check' | 'order' | 'member', target: string) { this.db.prepare('INSERT INTO shares VALUES(?,?,?,?) ON CONFLICT(code) DO NOTHING').run(code, ws, what, target); }
  dropShare(code: string) { this.db.prepare('DELETE FROM shares WHERE code=?').run(code); }
  share(code: string, what: 'plan' | 'check' | 'order' | 'member') { return this.db.prepare('SELECT workspace, target FROM shares WHERE code=? AND what=?').get(code, what) as { workspace: string; target: string } | undefined; }
  /** Adds up real costs: dollars for AI, seconds for rendering. */
  addCost(ws: string, what: 'ai' | 'render', ref: string, amount: number) { this.db.prepare('INSERT INTO costs VALUES(?,?,?,?,?) ON CONFLICT(workspace,month,what,ref) DO UPDATE SET amount=amount+excluded.amount').run(ws, new Date().toISOString().slice(0, 7), what, ref, amount); }
  costOf(ws: string, what: 'ai' | 'render', ref: string) { return (this.db.prepare('SELECT coalesce(sum(amount),0) n FROM costs WHERE workspace=? AND what=? AND ref=?').get(ws, what, ref) as { n: number }).n; }
  costThisMonth(ws: string, what: 'ai' | 'render') { return (this.db.prepare('SELECT coalesce(sum(amount),0) n FROM costs WHERE workspace=? AND what=? AND month=?').get(ws, what, new Date().toISOString().slice(0, 7)) as { n: number }).n; }
  /** Counts one use and says whether it is within the daily limit. */
  spend(ws: string, what: string, limit: number) { const day = new Date().toISOString().slice(0, 10); this.db.prepare('INSERT INTO usage VALUES(?,?,?,1) ON CONFLICT(workspace,what,day) DO UPDATE SET n=n+1').run(ws, what, day); return (this.db.prepare('SELECT n FROM usage WHERE workspace=? AND what=? AND day=?').get(ws, what, day) as { n: number }).n <= limit; }
}
