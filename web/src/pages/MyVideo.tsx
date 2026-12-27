import { useEffect, useMemo, useRef, useState } from 'react';
import { captioned, gallery, reads, sentenced, settle, cutAt, cutFilm, even, joined, lasts, MOST, type Piece, withoutPauses } from '../../../src/core/cuts.ts';
import { format } from '../../../src/core/formats.ts';
import { suits } from '../../../src/core/dna.ts';
import { AUTO } from '../../../src/core/direct.ts';
import { type Seen, sentencesOf, type Template, templateOf } from '../../../src/core/talk.ts';
import { LETTERING } from '../../../src/core/realads.ts';
import { styled } from '../../../src/core/styles.ts';
import type { Spoken } from '../../../src/core/voice.ts';
import { type Asset, type Brand, call, file, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { agent, fitting, type Plan, scenesOf } from '../agent.ts';
import { Designs, Fits } from '../Designs.tsx';
import { MEDIA, readable } from '../photo.ts';
import { Player } from '../Preview.tsx';
import { useAi } from '../Suggest.tsx';
import { Button, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';
import { wav } from '../wav.ts';

const VIDEO = 'video/mp4,video/quicktime,video/webm', LANGUAGES = [['english', 'English'], ['spanish', 'Spanish'], ['french', 'French'], ['german', 'German'], ['portuguese', 'Portuguese'], ['italian', 'Italian']] as const;
const add = (name: string, b: Blob) => call<Saved<Asset>>(`/assets?name=${encodeURIComponent(name)}`, 'POST', b);
const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
type Clip = { asset: Saved<Asset>; blob: Blob; total: number; sound: Spoken | null };
/** A browser's own recording does not say how long it is until it has been read to the end. */
const measure = (b: Blob) => new Promise<number>((ok, fail) => {
  const v = document.createElement('video'), url = URL.createObjectURL(b), done = (n: number) => { URL.revokeObjectURL(url); ok(n); }; v.preload = 'metadata'; v.muted = true;
  v.onloadedmetadata = () => { if (Number.isFinite(v.duration)) return done(v.duration); v.ondurationchange = () => { if (Number.isFinite(v.duration)) done(v.duration); }; v.currentTime = 1e7; };
  v.onerror = () => { URL.revokeObjectURL(url); fail(new Error('Your browser cannot open that video. Save it as an MP4 and try again.')); }; v.src = url;
});

const isWide = (a: Saved<Asset>) => new Promise<boolean>((ok) => { const url = file(`/assets/${a.id}`); if (a.type.startsWith('video/')) { const v = document.createElement('video'); v.onloadedmetadata = () => ok(v.videoWidth > v.videoHeight); v.onerror = () => ok(false); v.src = url; } else { const i = new Image(); i.onload = () => ok(i.naturalWidth > i.naturalHeight); i.onerror = () => ok(false); i.src = url; } });

/** Your own clip: cut it into pieces, caption each one, and cover any of them with a picture while the voice goes on. */
export function MyVideoPage() {
  const { data: brand, error: bad } = useData<Brand | null>('/brand'), [clip, setClip] = useState<Clip>(), [shots, setShots] = useState<Shot[]>(), { busy, error, run } = useAction();
  const open = (b: Blob, name: string) => run('open', async () => {
    const total = await measure(b); if (total < 1.5) throw new Error('That video is too short. Use one of at least two seconds.'); if (total > 600) throw new Error('Use a video of up to ten minutes.');
    const { soundOf } = await import('../local/hear.ts'), sound = await soundOf(b, 24_000); setClip({ asset: await add(name, b), blob: b, total, sound });
  });
  const collect = (files: File[]) => run('pictures', async () => { const list: Shot[] = []; for (const f of files.slice(0, MOST)) list.push(await shotOf(f)); setShots(list); });
  const lead = 'Cut your clip into pieces, put captions on it and choose one of 42 designs. Or make a video from your own pictures.';
  if (brand === undefined) return <Page title="Your own video"><Waiting error={bad} /></Page>;
  if (!brand) return <Page title="Your own video" lead={lead}><div className="empty"><h2>Set up your business first</h2><p>The video then carries your name and colors.</p><a className="btn main" href="#brand">Set it up</a></div></Page>;
  if (clip) return <Cutter key={clip.asset.id} clip={clip} brand={brand} again={() => setClip(undefined)} />;
  if (shots) return <Gallery first={shots} brand={brand} again={() => setShots(undefined)} />;
  return <Page title="Your own video" lead={lead}><div className="bring">
    <section><h2>Upload a video</h2><p>Any clip from your phone or camera, up to ten minutes.</p><label className="btn main">{busy === 'open' ? 'Opening it' : 'Choose a video'}<input type="file" className="hide" aria-label="Choose a video" accept={VIDEO} disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f, f.name); }} /></label></section>
    <Camera onDone={(b) => void open(b, `me-on-camera.${b.type.includes('mp4') ? 'mp4' : 'webm'}`)} waiting={busy === 'open'} />
    <section><h2>Use your pictures</h2><p>Photos, product screens and short clips, each with a line of text. Pick up to {MOST}.</p><label className="btn main">{busy === 'pictures' ? 'Opening them' : 'Choose pictures'}<input type="file" multiple className="hide" aria-label="Choose pictures" accept={MEDIA} disabled={!!busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void collect(f); }} /></label></section></div><Problem>{error}</Problem></Page>;
}

/** Films the person at the computer or phone, with their words on screen to read from. */
function Camera({ onDone, waiting }: { onDone: (b: Blob) => void; waiting: boolean }) {
  const [words, setWords] = useState(''), [on, setOn] = useState<MediaStream>(), [state, setState] = useState<'' | 'count' | 'rec'>(''), [left, setLeft] = useState(3), rec = useRef<MediaRecorder>(null), timer = useRef(0), { error, run } = useAction();
  const close = (s = on) => { clearInterval(timer.current); s?.getTracks().forEach((t) => t.stop()); setOn(undefined); setState(''); };
  useEffect(() => () => { clearInterval(timer.current); on?.getTracks().forEach((t) => t.stop()); }, [on]);
  const start = () => run('cam', async () => { const s = await navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => null); if (!s) throw new Error('We could not use your camera and microphone. Allow them for this site in your browser, or upload a video.'); setOn(s); });
  const roll = () => {
    setState('count'); let k = 3; setLeft(k); timer.current = window.setInterval(() => {
      if (--k > 0) return setLeft(k); clearInterval(timer.current);
      const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(on!, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 12_000_000 }), parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data); r.onstop = () => { close(on); onDone(new Blob(parts, { type: r.mimeType.split(';')[0]! })); }; rec.current = r; r.start(); setState('rec'); timer.current = window.setTimeout(() => r.state !== 'inactive' && r.stop(), 300_000);
    }, 900);
  };
  return <section><h2>Film yourself</h2><p>Write what you want to say and read it next to the lens.</p>
    {on ? <><div className="camera"><video ref={(v) => { if (v && v.srcObject !== on) v.srcObject = on; }} muted autoPlay playsInline />{words.trim() && <p>{words}</p>}{state === 'count' && <b role="status">{left}</b>}</div><div className="acts">{state === 'rec' ? <Button kind="main" onClick={() => rec.current?.stop()}>Stop filming</Button> : <Button kind="main" disabled={state === 'count'} onClick={roll}>Start filming</Button>}{state === '' && <Button onClick={() => close()}>Turn the camera off</Button>}{state === 'rec' && <span className="live" role="status">Filming</span>}</div></>
      : <><Field label="Your words"><textarea rows={4} maxLength={1200} value={words} onChange={(e) => setWords(e.target.value)} placeholder="Hi, I am Sam. We built this because..." /></Field><Button kind="main" busy={waiting} onClick={() => void start()}>Open my camera</Button></>}
    <Problem>{error}</Problem></section>;
}

/** The chosen design and what the agent made of the words. Both the cutter and the pictures use it. */
function useDesign(pieces: Piece[], brand: Brand, setEnd: (text: string) => void, setNote: (t: string) => void, each = false) {
  const [t, setT] = useState<Template | null>(null), [plan, setPlan] = useState<Plan | null>(null), [busy, setBusy] = useState(false), ai = useAi(), stop = useRef<AbortController>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const wear = (next: Template | null) => { stop.current?.abort(); setPlan(null); setT(next); if (next) setEnd(next.end); }, spoken = useMemo(() => pieces.some((p) => p.text.trim()), [pieces]);
  const read = useMemo(() => (each ? pieces.map((p) => ({ ...p, text: p.text.trim() && !/[.!?…]$/.test(p.text.trim()) ? `${p.text.trim()}.` : p.text })) : pieces), [pieces, each]), fits = useMemo(() => (spoken ? suits(sentencesOf(read), `${brand.what} ${brand.industry}`) : []), [read, spoken, brand]);
  const ask = async () => {
    if (!spoken) return setNote('Write a line or two first, so the agent has something to work with.'); const mine = (stop.current = new AbortController()); setBusy(true); setNote('The agent is reading your words.');
    try { const p = await agent(read, AUTO, brand, (x) => setNote(`The agent: ${x}.`), mine.signal), next = templateOf(p?.template ?? fitting(read, brand))!; setT(next); setEnd(next.end); setPlan(p); setNote(!p ? `The agent did not answer, so we picked ${next.name} by the words.` : p.done ? `The agent chose ${next.name}, and its scenes passed the check.` : `The agent chose ${next.name} and improved the scenes as far as it could. Look through them once.`); }
    catch (e) { if (!mine.signal.aborted) throw e; } finally { setBusy(false); }
  };
  const panel = (still?: string) => <><Fits fits={fits} value={t?.id ?? ''} onPick={wear} busy={busy} onAgent={ai.paid ? () => void ask() : undefined} /><details><summary>{t ? `Design: ${t.name}` : 'All designs'}</summary><Designs value={t?.id ?? ''} onPick={wear} brand={brand} still={still} /></details></>;
  return { t, plan, panel };
}

/** Stands for a picture without a face, so another picture's face does not count for it. */
const CLEAR = { top: 0.36, bottom: 0.4 };
type Shot = { asset: Saved<Asset>; text: string; wide: boolean; seconds: number };
const shotOf = async (picked: File): Promise<Shot> => { const f = await readable(picked), asset = await add(f.name, f); return { asset, text: '', wide: !f.type.startsWith('video/') && (await isWide(asset)), seconds: 0 }; };

/** A video from someone's own pictures and clips, one line on each. */
function Gallery({ first, brand, again }: { first: Shot[]; brand: Brand; again: () => void }) {
  const [shots, setShots] = useState(first), [at, setAt] = useState(0), [note, setNote] = useState(''), [style, setStyle] = useState<(typeof LETTERING)[number]['id']>('captions'), [ending, setEnding] = useState(true), [end, setEnd] = useState({ text: brand.action || `Meet *${brand.name}.*`, small: brand.website || brand.name }), { busy, error, run } = useAction();
  const pieces = useMemo(() => gallery(shots.map((s) => ({ source: s.asset.id, text: s.text, wide: s.wide, ...(s.seconds ? { seconds: s.seconds } : {}) }))), [shots]), { t, plan, panel } = useDesign(pieces, brand, (text) => setEnd((e) => ({ ...e, text })), setNote, true);
  // A card must not cover a face, so each photo is looked at once a design is on.
  const [faces, setFaces] = useState<Record<string, { top: number; bottom: number } | null>>({}), next = t && shots.find((s) => s.asset.type.startsWith('image/') && !s.wide && faces[s.asset.id] === undefined)?.asset.id;
  useEffect(() => { if (!next) return; let live = true; void import('../local/long.ts').then((m) => m.faceOn(file(`/assets/${next}`))).catch(() => null).then((f) => { if (live) setFaces((now) => ({ ...now, [next]: f })); }); return () => { live = false; }; }, [next]);
  const seen = useMemo<Seen[]>(() => pieces.flatMap((p) => { const f = faces[p.source!]; return f === undefined ? [] : [{ ...(f ?? CLEAR), at: (p.from + p.to) / 2 }]; }), [pieces, faces]);
  const film = useMemo(() => cutFilm({ clip: shots[0]!.asset.id, ...scenesOf(pieces, { template: t?.id ?? '', cards: plan?.cards, shape: true, stand: false, faces: seen, each: true }), style: t?.look ?? style, ...(t ? { accent: t.accent, mood: t.music } : {}), title: '', voice: '', end: ending ? end : null }, brand), [shots, pieces, t, plan, seen, style, ending, end, brand]);
  const change = (i: number, x: Partial<Shot>) => { setShots(shots.map((s, n) => (n === i ? { ...s, ...x } : s))); setAt(i); }, move = (i: number, to: number) => { const next = [...shots]; next.splice(to, 0, ...next.splice(i, 1)); setShots(next); setAt(to); }, still = shots.find((s) => s.asset.type.startsWith('image/'));
  const more = (files: File[]) => run('more', async () => { const list: Shot[] = []; for (const f of files.slice(0, MOST - shots.length)) list.push(await shotOf(f)); setShots([...shots, ...list]); });
  const make = () => run('make', async () => { const { film: { id, updatedAt: _u, ...was } } = await call<Reviewed>('/films', 'POST', { structure: 'founder-launch', formats: ['reel'], ai: false }); await call(`/films/${id}`, 'PUT', { ...was, ...film, title: `${brand.name}: my pictures` }); go(`films/${id}`); });
  return <Page title="Your pictures" lead={`${shots.length} ${shots.length === 1 ? 'picture' : 'pictures'}. The video is now ${clock(lasts(pieces) + (ending ? 3 : 0))}.`} action={<Button onClick={again}>Start again</Button>}>
    <div className="editor real"><section className="left"><Player film={film} brand={styled(brand, film)} format={format('reel')} assets={shots.map((s) => s.asset)} scene={at} onScene={setAt} /><p className="dim">Write your lines, then pick a design. A number becomes a number card, and a list becomes a list.</p></section>
      <div className="right">
        <fieldset className="shots"><legend>Pictures and lines</legend><p className="dim">Put *stars* around words to highlight them. A line may stay empty.</p>
          <ol>{shots.map((s, i) => { const url = file(`/assets/${s.asset.id}`); return <li key={s.asset.id}><button type="button" className="shotpic" aria-label={`Show picture ${i + 1}`} aria-pressed={at === i} onClick={() => setAt(i)}>{s.asset.type.startsWith('video/') ? <video src={`${url}#t=0.1`} muted playsInline preload="metadata" /> : <img src={url} alt="" />}</button><div><b>Picture {i + 1}, {(pieces[i]!.to - pieces[i]!.from).toFixed(1)} seconds</b>
            <input aria-label={`Line for picture ${i + 1}`} maxLength={140} value={s.text} placeholder={i ? 'What should people know here?' : 'Your opening line'} onFocus={() => setAt(i)} onChange={(e) => change(i, { text: e.target.value })} />
            <div className="acts"><label className="keep">Stays for <select value={s.seconds} onChange={(e) => change(i, { seconds: Number(e.target.value) })}><option value={0}>as long as it takes to read ({reads(s.text).toFixed(1)} s)</option>{[2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n} seconds</option>)}</select></label>{i > 0 && <Button kind="quiet" onClick={() => move(i, i - 1)}>Move up</Button>}{shots.length > 1 && <Button kind="quiet" onClick={() => { setShots(shots.filter((_, n) => n !== i)); setAt(0); }}>Remove</Button>}</div></div></li>; })}
            {ending && <li><span className="shotpic" style={{ background: brand.colors.primary }} /><div><b>Last card</b><input aria-label="Last line" maxLength={80} value={end.text} onFocus={() => setAt(pieces.length)} onChange={(e) => setEnd({ ...end, text: e.target.value })} /><input aria-label="Name or website" className="small" maxLength={80} value={end.small} onFocus={() => setAt(pieces.length)} onChange={(e) => setEnd({ ...end, small: e.target.value })} /></div></li>}</ol>
          {shots.length < MOST && <div className="acts"><label className="btn">{busy === 'more' ? 'Adding them' : 'Add pictures'}<input type="file" multiple className="hide" aria-label="Add pictures" accept={MEDIA} disabled={!!busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void more(f); }} /></label></div>}
          <label className="check"><input type="checkbox" checked={ending} onChange={(e) => { setEnding(e.target.checked); setAt(0); }} />End with a card that carries my name</label></fieldset>
        {panel(still && file(`/assets/${still.asset.id}`))}{note && <p role="status" className="dim">{note}</p>}
        {!t && <Pick label="Lettering" options={LETTERING} value={style} onChange={setStyle} />}
        <Problem>{error}</Problem><Button kind="main" busy={busy === 'make'} onClick={() => void make()}>Make this video</Button>
        <p className="dim">Next you choose the size, the music and a voice, and download it. Only use pictures that are yours, and people who agreed to be in them.</p>
      </div></div></Page>;
}

function Cutter({ clip, brand, again }: { clip: Clip; brand: Brand; again: () => void }) {
  const [pieces, setPieces] = useState<Piece[]>(() => even(clip.total, 4)), [covers, setCovers] = useState<Saved<Asset>[]>([]), [style, setStyle] = useState<(typeof LETTERING)[number]['id']>('captions'), [ending, setEnding] = useState(true), [shape, setShape] = useState(true), [stand, setStand] = useState(true), [end, setEnd] = useState({ text: brand.action || `Meet *${brand.name}.*`, small: brand.website || brand.name });
  const [at, setAt] = useState(0), [note, setNote] = useState(''), [now, setNow] = useState(0), [language, setLanguage] = useState('english'), [past, setPast] = useState<Piece[][]>([]), { busy, error, run } = useAction(), video = useRef<HTMLVideoElement>(null), quit = useRef<AbortController>(null);
  useEffect(() => () => quit.current?.abort(), []);
  const src = useMemo(() => file(`/assets/${clip.asset.id}`), [clip]), { t, plan, panel } = useDesign(pieces, brand, (text) => setEnd((e) => ({ ...e, text })), setNote), [faces, setFaces] = useState<Seen[]>();
  // A card must not cover the face, so the person is looked for once a design is on.
  useEffect(() => { if (!t || faces) return; const stop = new AbortController(); void (async () => { const { findSpeaker, lookOver } = await import('../local/long.ts'), long = await lookOver(new File([clip.blob], 'clip', { type: clip.blob.type })), who = await findSpeaker(long, 0, long.total, stop.signal); if (!stop.signal.aborted) setFaces(who.faces); })().catch(() => { if (!stop.signal.aborted) setFaces([]); }); return () => stop.abort(); }, [!!t, faces, clip]); // eslint-disable-line react-hooks/exhaustive-deps
  const dressed = useMemo(() => (pieces.some((p) => p.text.trim()) || t ? scenesOf(pieces, { template: t?.id ?? '', cards: plan?.cards, shape, stand, faces }) : { pieces }), [pieces, shape, stand, t, plan, faces]), look = useMemo(() => ({ style: t?.look ?? style, ...(t ? { accent: t.accent, mood: t.music } : {}) }), [t, style]), film = useMemo(() => cutFilm({ clip: clip.asset.id, ...dressed, ...look, title: '', voice: '', end: ending ? end : null }, brand), [clip, dressed, look, ending, end, brand]);
  const recut = (next: Piece[]) => { setPast([...past.slice(-20), pieces]); setPieces(next); setAt(0); }, change = (i: number, x: Partial<Piece>) => setPieces(pieces.map((p, n) => (n === i ? { ...p, ...x } : p)));
  const auto = (what: 'pauses' | 'words') => run(what, async () => {
    setNote(''); if (!clip.sound) throw new Error('This video has no sound.');
    if (what === 'pauses') { const p = withoutPauses(clip.sound, clip.total); if (!p.length) throw new Error('We could not hear anyone talking in this video.'); setNote(`Cut out ${Math.max(0, clip.total - lasts(p)).toFixed(1)} seconds of silence.`); return recut(p); }
    const { hear, soundOf } = await import('../local/hear.ts'); quit.current = new AbortController();
    try { const heard = (await soundOf(clip.blob, 16_000))!, words = sentenced(settle(await hear(heard, language, setNote, quit.current.signal), heard)), p = captioned(words, clip.total); if (!p.length) throw new Error('We could not hear any words in this video.'); recut(p); setNote(p.at(-1)!.to < words.at(-1)!.to - 1 ? 'Your video is long, so this is the first part. Remove pieces you do not need, or start from a shorter clip.' : 'Read the captions once and fix any word it misheard.'); } catch (e) { setNote(''); throw e; }
  });
  const cut = () => { const next = cutAt(pieces, video.current?.currentTime ?? 0); if (next) { setNote(''); recut(next); } else setNote(pieces.length >= MOST ? `A video can have ${MOST} pieces.` : 'Move the video to a spot at least one second inside a piece, then cut.'); };
  const cover = (i: number, picked: File) => run('cover', async () => { const f = await readable(picked), a = await add(f.name, f); setCovers([...covers, a]); change(i, { cover: a.id, wide: await isWide(a) }); setAt(i); });
  const make = () => run('make', async () => {
    const voice = clip.sound ? (await add('voiceover.wav', wav(joined(clip.sound, pieces)))).id : '';
    const { film: { id, updatedAt: _u, ...was } } = await call<Reviewed>('/films', 'POST', { structure: 'founder-launch', formats: ['reel'], ai: false });
    await call(`/films/${id}`, 'PUT', { ...was, ...cutFilm({ clip: clip.asset.id, ...dressed, ...look, title: clip.asset.name.replace(/\.[^.]+$/, ''), voice, end: ending ? end : null }, brand) }); go(`films/${id}`);
  });
  return <Page title="Your own video" lead={`${clock(clip.total)} long. The film is now ${clock(lasts(pieces) + (ending ? 3 : 0))}.`} action={<Button onClick={again}>Use another video</Button>}>
    <div className="editor real"><section className="left"><Player film={film} brand={styled(brand, film)} format={format('reel')} assets={[clip.asset, ...covers]} scene={at} onScene={setAt} /><p className="dim">The preview shows the cuts and captions. The finished video has the sound.</p></section>
      <div className="right">
        <section className="source"><h2>Cut it</h2><video ref={video} src={src} controls playsInline preload="metadata" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} />
          <div className="tape" aria-hidden="true">{pieces.map((p, i) => <i key={i} style={{ left: `${(p.from / clip.total) * 100}%`, width: `${((p.to - p.from) / clip.total) * 100}%` }} />)}<b style={{ left: `${(now / clip.total) * 100}%` }} /></div>
          <div className="acts"><Button onClick={cut}>Cut here</Button>{clip.sound && <Button busy={busy === 'pauses'} onClick={() => void auto('pauses')}>Cut out the pauses</Button>}<Button onClick={() => { setNote(''); recut(even(clip.total, 4)); }}>Cut every 4 seconds</Button>{past.length > 0 && <Button kind="quiet" onClick={() => { setPieces(past.at(-1)!); setPast(past.slice(0, -1)); setAt(0); }}>Undo</Button>}</div>
          {clip.sound && <div className="acts"><Button kind="main" busy={busy === 'words'} onClick={() => void auto('words')}>Write captions from what I say</Button><label className="keep">Spoken in <select value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label></div>}
          {note && <p role="status" className="dim">{note}</p>}<Problem>{error}</Problem></section>
        {panel()}
        {!t && <Pick label="Lettering" options={LETTERING} value={style} onChange={setStyle} />}
        <label className="check"><input type="checkbox" checked={shape} onChange={(e) => setShape(e.target.checked)} />Change the captions with the script: numbers get big, steps get counted, questions stand out</label>
        <label className="check"><input type="checkbox" checked={shape && stand} disabled={!shape} onChange={(e) => setStand(e.target.checked)} />Put big words behind me, where there is room above my head</label>
        <fieldset className="shots"><legend>Pieces and captions</legend><p className="dim">Put *stars* around words to highlight them. A picture on a piece covers the video while the voice goes on.</p>
          <ol>{pieces.map((p, i) => <li key={`${i}-${p.from}`}><button type="button" className="shotpic" aria-label={`Show piece ${i + 1}`} aria-pressed={at === i} onClick={() => { setAt(i); if (video.current) video.current.currentTime = p.from; }}><video src={`${src}#t=${(p.from + 0.1).toFixed(2)}`} muted playsInline preload="metadata" /></button><div><b>{i + 1}. {clock(p.from)} to {clock(p.to)}</b>
            <input aria-label={`Caption for piece ${i + 1}`} maxLength={140} value={p.text} placeholder="No caption" onFocus={() => setAt(i)} onChange={(e) => { change(i, { text: e.target.value }); setAt(i); }} />
            <div className="acts"><label className="btn quiet">{p.cover ? 'Change the picture' : 'Cover with a picture'}<input type="file" className="hide" aria-label={`Cover piece ${i + 1} with a picture or clip`} accept={MEDIA} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void cover(i, f); }} /></label>{p.cover && <Button kind="quiet" onClick={() => change(i, { cover: undefined })}>Uncover</Button>}{i > 0 && <Button kind="quiet" onClick={() => { const next = [...pieces]; next.splice(i - 1, 0, ...next.splice(i, 1)); recut(next); }}>Move up</Button>}{pieces.length > 1 && <Button kind="quiet" onClick={() => recut(pieces.filter((_, n) => n !== i))}>Remove</Button>}</div></div></li>)}
            {ending && <li><span className="shotpic" style={{ background: brand.colors.primary }} /><div><b>Last card</b><input aria-label="Last line" maxLength={80} value={end.text} onFocus={() => setAt(pieces.length)} onChange={(e) => setEnd({ ...end, text: e.target.value })} /><input aria-label="Name or website" className="small" maxLength={80} value={end.small} onFocus={() => setAt(pieces.length)} onChange={(e) => setEnd({ ...end, small: e.target.value })} /></div></li>}</ol>
          <label className="check"><input type="checkbox" checked={ending} onChange={(e) => { setEnding(e.target.checked); setAt(0); }} />End with a card that carries my name</label></fieldset>
        <Button kind="main" busy={busy === 'make'} onClick={() => void make()}>Make this video</Button>
        <p className="dim">Finish the cuts here first. Next you choose the size and music, and download it. Only use people who agreed to be in your video.</p>
      </div></div></Page>;
}
