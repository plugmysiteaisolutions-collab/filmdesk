import { upload } from '@vercel/blob/client';
import { useEffect, useState } from 'react';
import { backend, call, type RenderRow, useAction } from './api.ts';
import { Button, Dialog, Field, PickMany, Problem } from './ui.tsx';
import { needMark } from './local/mark.ts';
import { proof } from './trial.ts';
import { APP } from './where.ts';

const NAMES: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', linkedin: 'LinkedIn', x: 'X', threads: 'Threads' };
const PAGES = { Instagram: 'https://www.instagram.com/', TikTok: 'https://www.tiktok.com/upload', YouTube: 'https://www.youtube.com/upload', Facebook: 'https://www.facebook.com/', X: 'https://x.com/compose/post', LinkedIn: 'https://www.linkedin.com/feed/', Threads: 'https://www.threads.com/' };
type Place = keyof typeof PAGES;
const PLACES = Object.keys(PAGES) as Place[];
/** On a phone the apps are installed, so the file goes straight to them. On a computer it is saved and the app's page opens. */
export const onPhone = () => matchMedia('(pointer: coarse)').matches || document.documentElement.classList.contains('phone');
type Job = { id: string; when: string; places: string[]; title: string };
type State = { on: boolean; locked?: string; connected?: string[]; scheduled?: Job[] };

async function ask<T>(action: string, more: object = {}): Promise<T> {
  const r = await fetch('/api/publish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...proof(), ...more }) });
  const d = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(d.error ?? 'Something went wrong. Please try again.');
  return d;
}

type Ready = { get: () => Promise<Blob>; name: string; caption?: string };
export const fileOf = async ({ get, name }: Ready) => { const b = await get(); return new File([b], name, { type: b.type || (name.endsWith('.png') ? 'image/png' : 'video/mp4') }); };
export const keep = (file: File) => { const a = document.createElement('a'), url = URL.createObjectURL(file); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30_000); };

/** "Share": send a finished picture to any app, or, on a paid plan, post and schedule a video from here. */
export function PostIt(ready: Ready) {
  const [file, setFile] = useState<File>(), { busy, error, run } = useAction();
  return <><Button busy={!!busy} onClick={() => void run('open', async () => setFile(await fileOf(ready)))}>Share</Button><Problem>{error}</Problem>
    {file && <Dialog title="Share" onClose={() => setFile(undefined)}><Send file={file} first={ready.caption ?? ''} /></Dialog>}</>;
}

/** Whether files made now carry our mark. Undefined until we know. */
export function useMark(film?: { site?: string | undefined }) {
  const [on, set] = useState<boolean>(), site = film?.site;
  useEffect(() => { if (!backend.live) { set(false); return; } let live = true; const ask = () => void needMark({ site: site ?? '' }).then((m) => { if (live) set(m); }); ask(); addEventListener('access', ask); return () => { live = false; removeEventListener('access', ask); }; }, [site]);
  return on;
}

/** Under a video that carries our mark: how to get it without, and, once that is paid for, the button that makes it. */
function Marked({ made, onAgain }: { made: RenderRow; onAgain?: (() => void) | undefined }) {
  const still = useMark(), { busy, error, run } = useAction();
  if (still === undefined) return null;
  if (still) return <p className="note">This free version says “Made with GetFilmdesk”.{!APP && <> Paid access downloads it without. <a href="#account">Get it without the mark</a></>}</p>;
  return <div className="acts"><Button busy={!!busy} onClick={() => void run('again', async () => { const { filmId, format, look, quality, music, sound, voice } = made; await call('/renders', 'POST', { filmId, format, look, quality, music, sound, voice }); onAgain?.(); })}>Make it again without the mark</Button><Problem>{error}</Problem></div>;
}

/** What to do with a finished video: download it, share it, or pick where to post it. */
export function TakeIt({ made, onAgain, ...ready }: Ready & { made?: RenderRow | undefined; onAgain?: () => void }) {
  const [file, setFile] = useState<File>(), [place, setPlace] = useState<Place>(), [said, say] = useState(''), { busy, error, run } = useAction();
  const post = (to: Place) => void run(to, async () => { const f = await fileOf(ready); setPlace(to); setFile(f); });
  return <div className="takeit">
    <div className="acts"><Button kind="main" busy={busy === 'save'} disabled={!!busy} onClick={() => void run('save', async () => { keep(await fileOf(ready)); say(document.documentElement.classList.contains('phone') ? '' : 'Look in your downloads.'); })}>Download</Button><Button busy={busy === 'share'} disabled={!!busy} onClick={() => void run('share', async () => { const f = await fileOf(ready); setPlace(undefined); setFile(f); })}>Share</Button></div>
    {made?.marked && <Marked made={made} onAgain={onAgain} />}
    <div role="group" aria-label="Post it to"><b>Post it to</b><div className="places">{PLACES.map((n) => <Button key={n} busy={busy === n} disabled={!!busy} onClick={() => post(n)}>{n}</Button>)}</div></div>
    {said && <p className="dim" role="status">{said}</p>}<Problem>{error}</Problem>
    {file && <Dialog title={place ? `Post to ${place}` : 'Share'} onClose={() => setFile(undefined)}><Send file={file} first={ready.caption ?? ''} place={place} /></Dialog>}
  </div>;
}

export function Send({ file, first, place }: { file: File; first: string; place?: Place | undefined }) {
  const [text, setText] = useState(first), [said, say] = useState(''), { error, run } = useAction();
  const can = !!navigator.canShare?.({ files: [file] }), sheet = can && onPhone();
  const copyText = () => (text ? navigator.clipboard.writeText(text).then(() => true, () => false) : Promise.resolve(false));
  // Sharing starts right away: a phone only allows it as part of the tap.
  const share = () => run('share', async () => { const copied = copyText(); await navigator.share({ files: [file], text }).catch((e: Error) => { if (e.name !== 'AbortError') throw new Error('Sharing did not work here. Use Download instead.'); }); if (await copied) say('Your caption is copied too, in case the app leaves it out.'); });
  const save = () => { keep(file); void copyText().then((ok) => say(ok ? 'Downloaded, and the caption is copied.' : 'Downloaded.')); };
  const to = (n: Place) => { window.open(PAGES[n], '_blank', 'noopener'); };
  return <div className="flow">
    <Field label="Caption"><textarea rows={3} maxLength={2200} value={text} onChange={(e) => setText(e.target.value)} /></Field>
    {sheet ? <><p>{place ? `Tap Share, then pick ${place}.` : 'Tap Share, then pick an app.'} You check the post there before it goes out.</p>
        <div className="acts"><Button kind="main" onClick={() => void share()}>Share</Button><Button onClick={save}>Download</Button></div></>
      : place ? <><p>This saves the video, copies your caption and opens {place}. Add the video there and paste the caption.</p>
        <div className="acts"><Button kind="main" onClick={() => { save(); to(place); }}>Download and open {place}</Button>{can && <Button onClick={() => void share()}>Share another way</Button>}</div></>
        : <><div className="acts"><Button kind="main" onClick={save}>Download and copy caption</Button>{can && <Button onClick={() => void share()}>Share to an app</Button>}</div>
          <p className="acts">{PLACES.map((n) => <a key={n} className="btn quiet" href={PAGES[n]} target="_blank" rel="noreferrer">{n}</a>)}</p></>}
    {said && <p className="note" role="status">{said}</p>}<Problem>{error}</Problem>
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
