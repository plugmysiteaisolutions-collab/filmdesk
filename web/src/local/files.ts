/** Keeps the visitor's work in their own browser: documents and files in IndexedDB, with a copy in memory so reading never waits. */
const NAME = 'filmdesk-studio';
let db: IDBDatabase | null = null;
const open = () => new Promise<IDBDatabase>((ok, fail) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
const all = <T>(store: string) => new Promise<Map<string, T>>((ok, fail) => { const out = new Map<string, T>(), r = db!.transaction(store).objectStore(store).openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(out); out.set(String(c.key), c.value as T); c.continue(); }; r.onerror = () => fail(r.error); });

/** Told when the browser will not keep something, for example in a private window or on a full disk. */
export const trouble = { tell: (_: string) => {} };
const waiting = new Set<Promise<void>>();
/** Resolves once the browser has everything on its disk. Await it before a reload. */
export const settled = async () => { await Promise.all(waiting); };
const write = (store: string, key: string, value: unknown) => {
  if (!db) return; const t = db.transaction(store, 'readwrite'), s = t.objectStore(store); if (value === undefined) s.delete(key); else s.put(value, key);
  const over = new Promise<void>((ok) => { t.oncomplete = t.onerror = () => ok(); t.addEventListener('abort', () => ok()); }); waiting.add(over); void over.then(() => waiting.delete(over));
  t.onabort = () => trouble.tell('Your browser is out of space, so the last change was not kept. Download what you need, then delete some videos.');
};

const kept = new Map<string, Blob>(), urls = new Map<string, string>(), docs = new Map<string, unknown>();
export const files = {
  get: (path: string) => kept.get(path),
  put(path: string, body: Blob) {
    this.forget(path); kept.set(path, body); write('files', path, body); if (body.size < 50_000_000 || !db) return;
    // A large video is read from the browser's own copy from here on, so moving the original away does no harm.
    void settled().then(() => { const r = db!.transaction('files').objectStore('files').get(path); r.onsuccess = () => { if (r.result && kept.get(path) === body && !urls.has(path)) kept.set(path, r.result as Blob); }; });
  },
  /** Removes a file, or everything in a folder. */
  drop(path: string) { for (const k of [...kept.keys()]) if (k === path || k.startsWith(`${path}/`)) { this.forget(k); kept.delete(k); write('files', k, undefined); } },
  forget(path: string) { const u = urls.get(path); if (u) { URL.revokeObjectURL(u); urls.delete(path); } },
  url(path: string, type: string) { let u = urls.get(path); const b = kept.get(path); if (!u && b) { u = URL.createObjectURL(b.type === type ? b : new Blob([b], { type })); urls.set(path, u); } return u ?? ''; },
  list: () => kept,
};
export const records = { get: <T>(key: string) => docs.get(key) as T | undefined, put(key: string, value: unknown) { docs.set(key, value); write('docs', key, value); }, drop(key: string) { const had = docs.delete(key); if (had) write('docs', key, undefined); return had; }, entries: () => docs };

export async function load() {
  try { db = await open(); for (const [k, v] of await all<unknown>('docs')) docs.set(k, v); for (const [k, v] of await all<Blob>('files')) kept.set(k, v); void navigator.storage?.persist?.(); }
  catch { db = null; setTimeout(() => trouble.tell('This browser does not keep your work after you close the tab. Download a copy before you leave.'), 0); }
}
