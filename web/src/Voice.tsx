import { useEffect, useRef, useState } from 'react';
import { lineFor, OWN, VOICES } from '../../src/core/voice.ts';
import { type Asset, backend, call, type Film, file, type Saved, useAction } from './api.ts';
import { Button, Pick, Problem } from './ui.tsx';

const RATE = 24_000, MINE = 'mine';
/** Any recording a browser can open, as plain sound, so every part of the studio can read it. */
async function toWav(b: Blob): Promise<Blob> {
  const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await b.arrayBuffer()).catch(() => { throw new Error('That file has no sound we can open. Use an MP3, M4A, WAV or video file.'); });
  if (sound.duration > 180) throw new Error('Use a recording of up to three minutes.');
  const n = sound.length, out = new DataView(new ArrayBuffer(44 + n * 2)), tag = (at: number, t: string) => [...t].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0))), sides = Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i));
  tag(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); tag(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, RATE, true); out.setUint32(28, RATE * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); tag(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sides.reduce((v, s) => v + s[i]!, 0) / sides.length)) * 32767, true);
  return new Blob([out.buffer], { type: 'audio/wav' });
}
const keep = async (b: Blob) => (await call<Saved<Asset>>('/assets?name=voiceover.wav', 'POST', await toWav(b))).id;

type Stage = { scenes?: Film['scenes']; run: number };
/**
 * Who speaks in the film: nobody, a made voice, or the customer. `stage` plays the preview while the sound plays or is recorded,
 * with the scenes as long as the voice needs them.
 */
export function VoicePicker({ film, at, value, onChange, stage }: { film: Film; at: number; value: string; onChange: (voice: string, /** They chose to speak themselves, even before there is a recording. */ mine: boolean) => void; stage: (s: Stage) => void }) {
  const own = value.startsWith(OWN) ? value.slice(OWN.length) : '', [mine, setMine] = useState(!!own), [left, setLeft] = useState(0), [state, setState] = useState<'' | 'count' | 'rec' | 'play'>(''), [note, setNote] = useState(''), { busy, error, run } = useAction(), stop = useRef<() => void>(() => {}), runs = useRef(0);
  useEffect(() => () => stop.current(), []);
  const start = (scenes?: Film['scenes']) => stage({ scenes, run: ++runs.current }), finish = () => { stop.current(); stop.current = () => {}; setState(''); setNote(''); stage({ run: 0 }); };
  const hear = () => run('hear', async () => {
    const audio = new AudioContext(), quit = new AbortController(); stop.current = () => { quit.abort(); void audio.close().catch(() => {}); };
    try {
      const { soundtrack, voiced } = await import('./local/film.ts'), { scenes, talk } = await voiced(film.scenes, value, async (id) => (await fetch(file(`/assets/${id}`))).blob(), (done, total, what) => setNote(total === 100 ? `${what}, ${done}%` : what), quit.signal);
      setNote('Mixing the sound'); await new Promise((r) => setTimeout(r, 30)); const node = audio.createBufferSource(); node.buffer = soundtrack(film.style, scenes, talk, true); node.connect(audio.destination); await audio.resume(); quit.signal.throwIfAborted();
      node.onended = finish; setNote(''); setState('play'); start(scenes); node.start();
    } catch (e) { if (quit.signal.aborted) return; finish(); throw e; }
  });
  const record = () => run('record', async () => {
    const mic = await navigator.mediaDevices?.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => null); if (!mic) throw new Error('We could not use your microphone. Allow it for this site in your browser, or upload a recording.');
    const rec = new MediaRecorder(mic), parts: Blob[] = [], total = film.scenes.reduce((n, s) => n + s.seconds, 0); let live = true, wait: () => void = () => {}, timer = 0;
    stop.current = () => { live = false; clearTimeout(timer); wait(); if (rec.state !== 'inactive') rec.stop(); mic.getTracks().forEach((t) => t.stop()); };
    const pause = (ms: number) => new Promise<void>((ok) => { wait = ok; timer = window.setTimeout(ok, ms); });
    setState('count'); for (let k = 3; k > 0 && live; k--) { setLeft(k); await pause(800); } if (!live) return;
    rec.ondataavailable = (e) => parts.push(e.data); const ended = new Promise((ok) => { rec.onstop = ok; }); rec.start(); setState('rec'); start(); await pause(total * 1000 + 400); if (rec.state !== 'inactive') rec.stop(); await ended;
    const all = live; stop.current(); finish(); if (!all && !parts.length) return; onChange(OWN + (await keep(new Blob(parts, { type: rec.mimeType }))), true);
  });
  const words = (state === 'rec' || state === 'count') && film.scenes[state === 'count' ? 0 : Math.min(at, film.scenes.length - 1)];
  return <fieldset className="voice"><Pick label="Voiceover" options={[{ id: '', name: 'No voice' }, ...VOICES, { id: MINE, name: 'My own voice' }]} value={mine ? MINE : value} onChange={(v) => { finish(); setMine(v === MINE); onChange(v === MINE ? '' : v, v === MINE); }} />
    {mine && <><p className="dim">Press record and read along while the film plays. Your recording stays with your films{backend.live ? ', on this computer' : ''}. Wear headphones or keep the room quiet.</p>
      {words && <div className="prompter" role="status">{state === 'count' ? <b>{left}</b> : <span className="live">Recording</span>}<p>{lineFor(words) || 'Say nothing here.'}</p></div>}
      <div className="acts">{state === 'count' || state === 'rec' ? <Button kind="danger" onClick={() => stop.current()}>{state === 'rec' ? 'Stop and keep it' : 'Cancel'}</Button> : <><Button kind={own ? 'plain' : 'main'} busy={busy === 'record'} onClick={() => void record()}>{own ? 'Record again' : 'Record my voice'}</Button><label className="btn plain">{busy === 'up' ? 'Adding' : 'Upload a recording'}<input type="file" className="hide" aria-label="Upload a recording" accept="audio/*,video/mp4,video/webm,video/quicktime" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void run('up', async () => onChange(OWN + (await keep(f)), true)); }} /></label></>}</div></>}
    {!!value && (own || backend.live) && state !== 'rec' && state !== 'count' && <div className="acts"><Button onClick={() => (state === 'play' || busy === 'hear' ? finish() : void hear())}>{state === 'play' || busy === 'hear' ? 'Stop' : 'Watch it with the voice'}</Button>{note && <span role="status" className="dim">{note}</span>}</div>}
    {!!value && !own && <p className="dim">The first time, the voice is downloaded, about 90 MB. It then works on your own {backend.live ? 'computer' : 'machine'}, free of charge.</p>}
    <Problem>{error}</Problem></fieldset>;
}
