import { useEffect, useMemo, useRef, useState } from 'react';
import { captioned, sentenced, settle, cutAt, even, joined, lasts, MOST, type Piece, withoutPauses } from '../../../src/core/cuts.ts';
import { format } from '../../../src/core/formats.ts';
import { guessPreset } from '../../../src/core/presets.ts';
import { type Seen } from '../../../src/core/talk.ts';
import { styled } from '../../../src/core/styles.ts';
import type { Spoken } from '../../../src/core/voice.ts';
import { type Asset, type Brand, call, file, go, type Reviewed, type Saved, useAction, useData } from '../api.ts';
import { Designs, filmOf, from, type Look, Looks, useAgent } from '../Look.tsx';
import { MEDIA, readable } from '../photo.ts';
import { Reel } from '../Peek.tsx';
import { Player } from '../Preview.tsx';
import { bring, type Shown, Worded } from '../Worded.tsx';
import { Button, Field, Page, Problem, Waiting } from '../ui.tsx';
import { wav } from '../wav.ts';

const VIDEO = 'video/mp4,video/quicktime,video/webm', LANGUAGES = [['english', 'English'], ['spanish', 'Spanish'], ['french', 'French'], ['german', 'German'], ['portuguese', 'Portuguese'], ['italian', 'Italian']] as const;
const add = (name: string, b: Blob) => call<Saved<Asset>>(`/assets?name=${encodeURIComponent(name)}`, 'POST', b);
const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
type Clip = { asset: Saved<Asset>; blob: Blob; total: number; sound: Spoken | null };
/** A browser's own recording does not say how long it is until it has been read to the end. */
const measure = (b: Blob) => new Promise<number>((ok, fail) => {
  const v = document.createElement('video'), url = URL.createObjectURL(b), done = (n: number) => { v.onerror = v.ondurationchange = null; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); ok(n); }; v.preload = 'metadata'; v.muted = true;
  v.onloadedmetadata = () => { if (Number.isFinite(v.duration)) return done(v.duration); v.ondurationchange = () => { if (Number.isFinite(v.duration)) done(v.duration); }; v.currentTime = 1e7; };
  v.onerror = () => { URL.revokeObjectURL(url); fail(new Error('Your browser cannot open that video. Save it as an MP4 and try again.')); }; v.src = url;
});

const isWide = (a: Saved<Asset>) => new Promise<boolean>((ok) => { const url = file(`/assets/${a.id}`); if (a.type.startsWith('video/')) { const v = document.createElement('video'); v.onloadedmetadata = () => ok(v.videoWidth > v.videoHeight); v.onerror = () => ok(false); v.src = url; } else { const i = new Image(); i.onload = () => ok(i.naturalWidth > i.naturalHeight); i.onerror = () => ok(false); i.src = url; } });

/** Your own clip: cut it into pieces, caption each one, and cover any of them with a picture while the voice goes on. */
export function MyVideoPage() {
  const { data: brand, error: bad } = useData<Brand | null>('/brand'), [clip, setClip] = useState<Clip>(), [shown, setShown] = useState<Shown[]>(), { busy, error, run } = useAction();
  const open = (b: Blob, name: string) => run('open', async () => {
    const total = await measure(b); if (total < 1.5) throw new Error('That video is too short. Use one of at least two seconds.'); if (total > 600) throw new Error('Use a video of up to ten minutes.');
    const { soundOf } = await import('../local/hear.ts'), sound = await soundOf(b, 24_000); setClip({ asset: await add(name, b), blob: b, total, sound });
  });
  const pick = (files: File[]) => run('pics', async () => setShown(await bring(files)));
  const lead = 'Use any video or photos, with every caption look and design. Nobody has to talk in it.';
  if (brand === undefined) return <Page title="Your own *video*"><Waiting error={bad} /></Page>;
  if (!brand) return <Page title="Your own *video*" lead={lead}><div className="empty"><h2>Set up your business first</h2><p>The video then carries your name and colors.</p><a className="btn main" href="#brand">Set it up</a></div></Page>;
  if (shown) return <Worded first={shown} brand={brand} again={() => setShown(undefined)} />;
  if (clip) return <Cutter key={clip.asset.id} clip={clip} brand={brand} again={() => setClip(undefined)} words={() => { setShown([{ asset: clip.asset, blob: clip.blob, seconds: clip.total, text: '' }]); setClip(undefined); }} />;
  return <Page title="Your own *video*" lead={lead}><div className="bring">
    <section><i className="top"><Reel at="niche/advice" /></i><h2>A video of someone talking</h2><p>We write the captions from what they say. Any clip up to ten minutes.</p><label className="btn main">{busy === 'open' ? 'Opening it' : 'Choose a video'}<input type="file" className="hide" aria-label="Choose a video" accept={VIDEO} disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f, f.name); }} /></label></section>
    <section><i className="top"><Reel at="niche/travel" /></i><h2>Photos or clips, with your words</h2><p>Type what each one should say. Good for products, places and clips without talking. A made voice can read it.</p><label className="btn main">{busy === 'pics' ? 'Opening them' : 'Choose photos or clips'}<input type="file" multiple className="hide" aria-label="Choose photos or clips" accept={MEDIA} disabled={!!busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void pick(f); }} /></label></section>
    <Camera onDone={(b) => void open(b, `me-on-camera.${b.type.includes('mp4') ? 'mp4' : 'webm'}`)} waiting={busy === 'open'} /></div><Problem>{error}</Problem></Page>;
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
  return <section><i className="top"><Reel at="design/desk-note" /></i><h2>Film yourself</h2><p>Write what you want to say and read it next to the lens.</p>
    {on ? <><div className="camera"><video ref={(v) => { if (v && v.srcObject !== on) v.srcObject = on; }} muted autoPlay playsInline />{words.trim() && <p>{words}</p>}{state === 'count' && <b role="status">{left}</b>}</div><div className="acts">{state === 'rec' ? <Button kind="main" onClick={() => rec.current?.stop()}>Stop filming</Button> : <Button kind="main" disabled={state === 'count'} onClick={roll}>Start filming</Button>}{state === '' && <Button onClick={() => close()}>Turn the camera off</Button>}{state === 'rec' && <span className="live" role="status">Filming</span>}</div></>
      : <><Field label="Your words"><textarea rows={4} maxLength={1200} value={words} onChange={(e) => setWords(e.target.value)} placeholder="Hi, I am Sam. We built this because..." /></Field><Button kind="main" busy={waiting} onClick={() => void start()}>Open my camera</Button></>}
    <Problem>{error}</Problem></section>;
}

function Cutter({ clip, brand, again, words: typed }: { clip: Clip; brand: Brand; again: () => void; /** Type the words, when nobody talks. */ words: () => void }) {
  const [pieces, setPieces] = useState<Piece[]>(() => even(clip.total, 4)), [covers, setCovers] = useState<Saved<Asset>[]>([]), [k, setLook] = useState<Look>(() => from(guessPreset(`${brand.what} ${brand.offer}`))), [faces, setFaces] = useState<Seen[]>(), [ending, setEnding] = useState(true), [end, setEnd] = useState({ text: brand.action || `Meet *${brand.name}.*`, small: brand.website || brand.name });
  const [at, setAt] = useState(0), [note, setNote] = useState(''), [now, setNow] = useState(0), [language, setLanguage] = useState('english'), [past, setPast] = useState<Piece[][]>([]), { busy, error, run } = useAction(), video = useRef<HTMLVideoElement>(null), quit = useRef<AbortController>(null);
  useEffect(() => () => quit.current?.abort(), []);
  const src = useMemo(() => file(`/assets/${clip.asset.id}`), [clip]), title = clip.asset.name.replace(/\.[^.]+$/, '');
  // The last card has its own two lines below, so a design only fills in its first one.
  const setK = (next: Look) => { if (next.end !== k.end) setEnd({ ...end, text: next.end }); setLook(next); };
  const { cards, panel } = useAgent(pieces, brand, k, setK), film = useMemo(() => filmOf({ ...k, end: ending ? end.text : '' }, brand, { clip: clip.asset.id, pieces, title, voice: '', faces, cards, small: end.small }), [clip, pieces, k, ending, end, brand, faces, cards, title]);
  // The looks are shown on their own video.
  const [sample, setSample] = useState<string>(); useEffect(() => { let live = true; void import('../local/long.ts').then(({ stillOf }) => stillOf({ file: clip.blob as File, total: clip.total, w: 720, h: 1280 }, Math.min(1, clip.total / 2))).then((url) => { if (live) setSample(url); }).catch(() => {}); return () => { live = false; }; }, [clip]);
  // A card never covers a face, so the first design looks for it.
  useEffect(() => { if (!k.template || faces) return; const stop = new AbortController(); void import('../local/long.ts').then(async ({ findSpeaker }) => { const v = video.current, f = await findSpeaker({ file: clip.blob as File, total: clip.total, w: v?.videoWidth || 720, h: v?.videoHeight || 1280 }, 0, clip.total, stop.signal).catch(() => ({ faces: [] })); if (!stop.signal.aborted) setFaces(f.faces); }); return () => stop.abort(); }, [k.template, faces, clip]);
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
    await call(`/films/${id}`, 'PUT', { ...was, ...filmOf({ ...k, end: ending ? end.text : '' }, brand, { clip: clip.asset.id, pieces, title, voice, faces, cards, small: end.small }) }); go(`films/${id}`);
  });
  return <Page title="Your own *video*" lead={`${clock(clip.total)} long. The film is now ${clock(lasts(pieces) + (ending ? 3 : 0))}.`} action={<Button onClick={again}>Use another video</Button>}>
    <div className="editor real"><section className="left"><Player film={film} brand={styled(brand, film)} format={format('reel')} assets={[clip.asset, ...covers]} scene={at} onScene={setAt} /><p className="dim">The preview shows the cuts and captions. The finished video has the sound.</p></section>
      <div className="right">
        <section className="source"><h2>Cut it</h2><video ref={video} src={src} controls playsInline preload="metadata" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} />
          <div className="tape" aria-hidden="true">{pieces.map((p, i) => <i key={i} style={{ left: `${(p.from / clip.total) * 100}%`, width: `${((p.to - p.from) / clip.total) * 100}%` }} />)}<b style={{ left: `${(now / clip.total) * 100}%` }} /></div>
          <div className="acts"><Button onClick={cut}>Cut here</Button>{clip.sound && <Button busy={busy === 'pauses'} onClick={() => void auto('pauses')}>Cut out the pauses</Button>}<Button onClick={() => { setNote(''); recut(even(clip.total, 4)); }}>Cut every 4 seconds</Button>{past.length > 0 && <Button kind="quiet" onClick={() => { setPieces(past.at(-1)!); setPast(past.slice(0, -1)); setAt(0); }}>Undo</Button>}</div>
          {clip.sound && <div className="acts"><Button kind="main" busy={busy === 'words'} onClick={() => void auto('words')}>Write captions from what I say</Button><label className="keep">Spoken in <select value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label></div>}
          <div className="acts"><span className="dim">Nobody talks in it?</span><Button kind="quiet" onClick={typed}>Type the words instead</Button></div>
          {note && <p role="status" className="dim">{note}</p>}<Problem>{error}</Problem></section>
        <Looks k={k} setK={setK} brand={brand} ending={false} {...(sample ? { still: sample } : {})} />
        {panel}<Designs k={k} setK={setK} brand={brand} still={sample} />
        <label className="check"><input type="checkbox" checked={k.shape} onChange={(e) => setK({ ...k, shape: e.target.checked })} />Change the captions with the script: numbers get big, steps get counted, questions stand out</label>
        <label className="check"><input type="checkbox" checked={k.shape && k.stand} disabled={!k.shape} onChange={(e) => setK({ ...k, stand: e.target.checked })} />Put big words behind me, where there is room above my head</label>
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
