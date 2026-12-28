import type { Saved } from '../../../src/core/schema.ts';
import type { Kind } from '../../../src/server/db.ts';
import type { Keep } from '../../../src/server/service.ts';
import { records } from './files.ts';

type Row = { data: object; version: number; updated: string };
/** Matches the server's own error, so the routes answer the same way. */
export class Conflict extends Error { override name = 'Conflict'; }
export { HOME } from './whose.ts';
import { HOME } from './whose.ts';

/** The studio's storage for one visitor, in their own browser. It has no keys, sessions or public links, because there is no server behind it. */
export class LocalStore implements Keep {
  readonly dir = 'studio';
  private key = (ws: string, kind: Kind, id: string) => `${ws}|${kind}|${id}`;
  private saved<T>(id: string, r: Row) { return { ...structuredClone(r.data), id, version: r.version, updatedAt: r.updated } as Saved<T>; }
  list<T>(ws: string, kind: Kind) { const start = `${ws}|${kind}|`; return [...records.entries()].filter(([k]) => k.startsWith(start)).map(([k, r]) => [k.slice(start.length), r as Row] as const).sort((a, b) => b[1].updated.localeCompare(a[1].updated)).map(([id, r]) => this.saved<T>(id, r)); }
  get<T>(ws: string, kind: Kind, id: string) { const r = records.get<Row>(this.key(ws, kind, id)); return r ? this.saved<T>(id, r) : null; }
  put<T extends object>(ws: string, kind: Kind, id: string, data: T, version?: number): Saved<T> {
    const key = this.key(ws, kind, id), old = records.get<Row>(key); if (version !== undefined && old?.version !== version) throw new Conflict('This changed in another tab. Reload to see the latest.');
    records.put(key, { data: JSON.parse(JSON.stringify(data)) as object, version: (old?.version ?? 0) + 1, updated: new Date().toISOString() } satisfies Row); return this.get<T>(ws, kind, id)!;
  }
  remove(ws: string, kind: Kind, id: string) { return records.drop(this.key(ws, kind, id)); }

  workspaces() { return [{ id: HOME, name: 'My studio', created: '' }]; }
  spend() { return true; }
  links() { return new Map<string, { code: string; clicks: number }>(); }
  setLink() { return ''; }
  follow() { return undefined; }
  addCost() {} costOf() { return 0; } costThisMonth() { return 0; }
  setShare() {} dropShare() {} share() { return undefined; }
  sign(text: string) { return text; } seal(text: string) { return text; } open(text: string) { return text; }
  createWorkspace(): never { throw new Error('There is one studio here.'); } createKey(): never { throw new Error('There are no keys here.'); } keys() { return []; } removeKey() { return false; } byKey() { return undefined; }
  createSession() { return ''; } bySession() { return undefined; } endSession() {}
}
