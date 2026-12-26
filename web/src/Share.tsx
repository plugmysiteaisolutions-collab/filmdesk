import { upload } from '@vercel/blob/client';
import { useEffect, useState } from 'react';
import { backend, useAction } from './api.ts';
import { Button, Dialog, Field, PickMany, Problem } from './ui.tsx';
import { proof } from './trial.ts';

const NAMES: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', linkedin: 'LinkedIn', x: 'X', threads: 'Threads' };
const PAGES = { Instagram: 'https://www.instagram.com/', TikTok: 'https://www.tiktok.com/upload', YouTube: 'https://www.youtube.com/upload', Facebook: 'https://www.facebook.com/', LinkedIn: 'https://www.linkedin.com/feed/', X: 'https://x.com/compose/post' };
type Job = { id: string; when: string; places: string[]; title: string };
type State = { on: boolean; locked?: string; connected?: string[]; scheduled?: Job[] };

async function ask<T>(action: string, more: object = {}): Promise<T> {
  const r = await fetch('/api/publish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...proof(), ...more }) });
  const d = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(d.error ?? 'Something went wrong. Please try again.');
  return d;
}

/** "Post it": send a finished video or picture to any app, or, on a paid plan, post and schedule it from here. */
export function PostIt({ get, name, caption = '' }: { get: () => Promise<Blob>; name: string; caption?: string }) {
  const [file, setFile] = useState<File>(), { busy, error, run } = useAction();
  return <><Button busy={!!busy} onClick={() => void run('open', async () => { const b = await get(); setFile(new File([b], name, { type: b.type || (name.endsWith('.png') ? 'image/png' : 'video/mp4') })); })}>Post it</Button><Problem>{error}</Problem>
    {file && <Dialog title="Post it" onClose={() => setFile(undefined)}><Send file={file} first={caption} /></Dialog>}</>;
}

function Send({ file, first }: { file: File; first: string }) {
  const [text, setText] = useState(first), [said, say] = useState(''), { error, run } = useAction();
  const sheet = !!navigator.canShare?.({ files: [file] });
  const save = () => { const a = document.createElement('a'), url = URL.createObjectURL(file); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30_000); };
  const copyText = () => navigator.clipboard.writeText(text).then(() => true, () => false);
  return <div className="flow">
    <Field label="Caption"><textarea rows={3} maxLength={2200} value={text} onChange={(e) => setText(e.target.value)} /></Field>
    <div className="acts">{sheet && <Button kind="main" onClick={() => void run('share', async () => { await copyText(); await navigator.share({ files: [file], text }).catch((e: Error) => { if (e.name !== 'AbortError') throw new Error('Sharing did not work here. Use Download instead.'); }); })}>Share to an app</Button>}
      <Button kind={sheet ? 'plain' : 'main'} onClick={() => { save(); void copyText().then((ok) => say(ok ? 'Downloaded, and the caption is copied.' : 'Downloaded.')); }}>Download and copy caption</Button></div>
    {said && <p className="note" role="status">{said} Now add it here:</p>}
    <p className="acts">{Object.entries(PAGES).map(([n, url]) => <a key={n} className="btn quiet" href={url} target="_blank" rel="noreferrer">{n}</a>)}</p>
    <Problem>{error}</Problem>
    {backend.live && file.type === 'video/mp4' && <Auto file={file} caption={text} />}
  </div>;
}

function Auto({ file, caption }: { file: File; caption: string }) {
  const [s, set] = useState<State>(), [places, setPlaces] = useState<string[]>([]), [title, setTitle] = useState(''), [when, setWhen] = useState(''), [tiktok, setTikTok] = useState(''), [said, say] = useState(''), { busy, error, run } = useAction();
  const load = () => ask<State>('state').then(set, (e: Error) => set({ on: true, locked: e.message }));
  useEffect(() => { void load(); addEventListener('focus', load); return () => removeEventListener('focus', load); }, []);
  if (!s?.on) return null;
  if (s.locked) return <p className="note">{s.locked}</p>;
  const connected = s.connected ?? [];
  // Opened before the answer arrives, so the browser does not block the new tab.
  const connect = () => { const tab = window.open('', '_blank'); void run('connect', async () => { try { const { url } = await ask<{ url: string }>('connect'); if (tab) tab.location.href = url; else location.href = url; } catch (e) { tab?.close(); throw e; } }); };
  const go = () => run('send', async () => {
    say('Uploading your video.');
    const { profile } = await ask<{ profile: string }>('profile');
    const at = await upload(`post/${profile}/${file.name}`, file, { access: 'public', handleUploadUrl: '/api/upload', clientPayload: JSON.stringify(proof()), contentType: 'video/mp4' });
    const r = await ask<{ id?: string; scheduled?: string }>('send', { url: at.url, title, caption, places, tiktok, ...(when ? { when: new Date(when).toISOString() } : {}) });
    if (!r.id) { say('Scheduled.'); await load(); return; }
    say('Posting. This can take a few minutes.');
    for (let i = 0; i < 40; i++) {
      await new Promise((ok) => setTimeout(ok, 6000));
      const st = await ask<{ state: string; results: { place: string; ok: boolean; note: string }[] }>('status', { id: r.id });
      if (st.state === 'completed' || st.state === 'failed') { say(st.results.map((x) => `${NAMES[x.place] ?? x.place}: ${x.ok ? 'posted' : x.note || 'not posted'}`).join('. ') || (st.state === 'failed' ? 'It was not posted.' : 'Posted.')); return; }
    }
    say('Still posting. Check your accounts in a little while.');
  });
  return <section className="flow tight"><h3>Or post it from here</h3>
    <div className="acts"><Button busy={busy === 'connect'} onClick={connect}>{connected.length ? 'Add or change accounts' : 'Connect your accounts'}</Button></div>
    {connected.length > 0 && <form className="flow tight" onSubmit={(e) => { e.preventDefault(); void go(); }}>
      <PickMany label="Post to" options={connected.map((id) => ({ id, name: NAMES[id] ?? id }))} value={places} onChange={setPlaces} />
      <Field label="Title"><input required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="When" hint="Leave empty to post now."><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
      {places.includes('tiktok') && <Field label="Who can see it on TikTok"><select value={tiktok} onChange={(e) => setTikTok(e.target.value)}><option value="">My account setting</option><option value="PUBLIC_TO_EVERYONE">Everyone</option><option value="MUTUAL_FOLLOW_FRIENDS">Friends</option><option value="SELF_ONLY">Only me</option></select></Field>}
      <div className="acts"><Button kind="main" type="submit" busy={busy === 'send'} disabled={!places.length}>{when ? 'Schedule it' : 'Post now'}</Button></div></form>}
    {said && <p className="note" role="status">{said}</p>}<Problem>{error}</Problem>
    {!!s.scheduled?.length && <ul className="rows">{s.scheduled.map((j) => <li key={j.id}><span>{j.title || 'Video'}<small className="dim">{j.places.map((p) => NAMES[p] ?? p).join(', ')}, {new Date(j.when).toLocaleString()}</small></span><Button kind="quiet" onClick={() => void run('cancel', async () => { await ask('cancel', { id: j.id }); await load(); })}>Cancel</Button></li>)}</ul>}
  </section>;
}
