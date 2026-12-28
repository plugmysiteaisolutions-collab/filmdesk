import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { lasts } from '../../src/core/cuts.ts';
import { format } from '../../src/core/formats.ts';
import { guessPreset } from '../../src/core/presets.ts';
import type { Scene } from '../../src/core/schema.ts';
import { styled } from '../../src/core/styles.ts';
import type { Seen } from '../../src/core/talk.ts';
import { type TrickId, withTrick } from '../../src/core/tricks.ts';
import { VOICES } from '../../src/core/voice.ts';
import { linesOf, PICS, tooMuch, worded } from '../../src/core/worded.ts';
import { type Asset, type Brand, call, file, go, type Reviewed, type Saved, useAction } from './api.ts';
import { Designs, filmOf, from, type Look, Looks, useAgent } from './Look.tsx';
import { TrickPick } from './Graphic.tsx';
import { MEDIA, readable } from './photo.ts';
import { Player } from './Preview.tsx';
import { Button, Page, Pick, Problem } from './ui.tsx';
import { wav } from './wav.ts';

/** One photo or clip, and the words that go over it. */
export type Shown = { asset: Saved<Asset>; blob: Blob; seconds: number; text: string; /** Wider than it is tall, so it is shown whole. */ wide?: boolean; face?: { top: number; bottom: number } | null };
const add = (name: string, b: Blob) => call<Saved<Asset>>(`/assets?name=${encodeURIComponent(name)}`, 'POST', b), still = (s: Shown) => !s.asset.type.startsWith('video/');
const long = (id: string) => new Promise<{ seconds: number; w: number; h: number }>((ok, fail) => { const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; const done = () => ok({ seconds: Number.isFinite(v.duration) ? v.duration : 4, w: v.videoWidth, h: v.videoHeight }); v.onloadedmetadata = done; v.onerror = () => fail(new Error('Your browser cannot open one of those videos. Save it as an MP4 and try again.')); v.src = file(`/assets/${id}`); });
const isWide = (a: Saved<Asset>) => new Promise<boolean>((ok) => { const i = new Image(); i.onload = () => ok(i.naturalWidth > i.naturalHeight); i.onerror = () => ok(false); i.src = file(`/assets/${a.id}`); });
/** Stands for a picture without a face, so another picture's face does not count for it. */
const CLEAR = { top: 0.36, bottom: 0.4 };
export async function bring(files: File[]): Promise<Shown[]> {
  if (files.length > PICS) throw new Error(`Use up to ${PICS} photos or clips.`); const out: Shown[] = [];
  for (const raw of files) { const f = await readable(raw), asset = await add(f.name, f); out.push({ asset, blob: f, seconds: asset.type.startsWith('video/') ? (await long(asset.id)).seconds : 0, text: '', wide: !asset.type.startsWith('video/') && (await isWide(asset)) }); } return out;
}

/** Any photos or clips with typed words: every caption look, every design, and a made voice when wanted. */
export function Worded({ first, brand, again, naming, ready }: { first: Shown[]; brand: Brand; again: () => void; /** Asks for the name when nobody has given it yet. */ naming?: ReactNode; ready?: () => Promise<void> }) {
  const [list, setList] = useState(first), [k, setK] = useState<Look>(() => from(guessPreset(`${brand.what} ${brand.offer}`))), [voice, setVoice] = useState(''), [at, setAt] = useState(0), [trick, setTrick] = useState<TrickId | null>(null), [note, setNote] = useState(''), { busy, error, run } = useAction(), quit = useRef<AbortController>(null);
  useEffect(() => () => quit.current?.abort(), []);
  const pics = useMemo(() => list.map((s) => ({ id: s.asset.id, still: still(s), seconds: s.seconds, text: s.text, wide: !!s.wide })), [list]), plan = useMemo(() => worded(pics), [pics]);
  const faced = (pieces: ReturnType<typeof worded>['pieces']): Seen[] => pieces.flatMap((p) => { const f = list.find((s) => s.asset.id === p.pic!.id)?.face; return f === undefined ? [] : [{ at: (p.from + p.to) / 2, ...(f ?? CLEAR) }]; });
  const { cards, panel } = useAgent(plan.pieces, brand, k, setK);
  const tricked = (f: ReturnType<typeof filmOf>) => (trick ? { ...f, scenes: f.scenes.map((s) => (s.visual === 'footage' ? { ...s, items: withTrick(s.items, trick) } : s)) } : f);
  const make = (pieces: typeof plan.pieces, sound: string) => tricked(filmOf({ ...k, stand: false }, brand, { clip: list[0]!.asset.id, pieces, title: '', voice: sound, made: !!sound, faces: faced(pieces), cards }));
  const wrong = tooMuch(plan.pieces), film = useMemo(() => (wrong ? null : make(plan.pieces, '')), [plan, k, brand, list, wrong, cards, trick]); // eslint-disable-line react-hooks/exhaustive-deps
  // Cards keep clear of faces, so the first design looks for them.
  const next = k.template ? list.find((s) => s.face === undefined && !s.wide) : undefined;
  useEffect(() => {
    if (!next) return; const stop = new AbortController();
    void (async () => {
      const { faceOn, findSpeaker } = await import('./local/long.ts'); let face: Shown['face'] = null;
      try { if (still(next)) face = await faceOn(file(`/assets/${next.asset.id}`)); else { const { w, h } = await long(next.asset.id), seen = (await findSpeaker({ file: next.blob as File, total: next.seconds, w, h }, 0, Math.min(20, next.seconds), stop.signal)).faces; if (seen.length) face = { top: Math.min(...seen.map((s) => s.top)), bottom: Math.max(...seen.map((s) => s.bottom)) }; } } catch { /* Without a face the design uses its usual places. */ }
      if (!stop.signal.aborted) setList((now) => now.map((s) => (s.asset.id === next.asset.id ? { ...s, face } : s)));
    })();
    return () => stop.abort();
  }, [next?.asset.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // The looks are shown on their own first picture.
  const one = list[0]!, [sample, setSample] = useState<string>(); useEffect(() => { let live = true; if (still(one)) setSample(file(`/assets/${one.asset.id}`)); else void long(one.asset.id).then(async ({ w, h }) => { const { stillOf } = await import('./local/long.ts'), url = await stillOf({ file: one.blob as File, total: one.seconds, w, h }, Math.min(1, one.seconds / 2)); if (live) setSample(url); }).catch(() => {}); return () => { live = false; }; }, [one.asset.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (i: number, text: string) => { setList(list.map((s, n) => (n === i ? { ...s, text } : s))); see(i); }, see = (i: number) => setAt(Math.max(0, plan.pieces.findIndex((p) => p.pic!.id === list[i]!.asset.id)));
  const more = (files: File[]) => run('more', async () => { if (list.length + files.length > PICS) throw new Error(`Use up to ${PICS} photos or clips.`); setList([...list, ...(await bring(files))]); });
  const finish = () => run('make', async () => {
    await ready?.(); const stop = (quit.current = new AbortController()).signal; let { pieces } = plan, sound = '';
    try {
      const said = pics.map((p) => linesOf(p.text)), all = said.flat();
      if (voice && all.length) {
        const { narrate } = await import('./local/voice.ts'), spoken = await narrate(all.map((l) => ({ voice: l.replaceAll('*', ''), headline: '', sub: '', visual: 'words' }) as unknown as Scene), voice, false, (n, of, what) => setNote(of === 100 ? `${what}, ${n}%` : what), stop); let q = 0;
        const made = worded(pics, said.map((l) => l.map(() => spoken[q++] ?? null))), over = tooMuch(made.pieces); if (over) throw new Error(over); pieces = made.pieces; if (made.sound) sound = (await add('voiceover.wav', wav(made.sound))).id;
      }
      stop.throwIfAborted(); const { film: { id, updatedAt: _u, ...was } } = await call<Reviewed>('/films', 'POST', { structure: 'founder-launch', formats: ['reel'], ai: false });
      await call(`/films/${id}`, 'PUT', { ...was, ...make(pieces, sound) }); go(`films/${id}`);
    } catch (e) { if (!stop.aborted) throw e; } finally { setNote(''); }
  });
  const f = format('reel'), words = list.some((s) => linesOf(s.text).length);
  return <Page title="Photos and clips with your words" lead={`About ${Math.round(lasts(plan.pieces) + (k.end.trim() ? 3 : 0))} seconds long.`} action={<Button onClick={again}>Start over</Button>}>
    <div className="editor real"><section className="left">{film && <Player film={film} brand={styled(brand, film)} format={f} assets={list.map((s) => s.asset)} scene={Math.min(at, film.scenes.length - 1)} onScene={setAt} />}<p className="dim">{voice ? 'The words follow the voice in the finished video.' : 'The words come up at the pace people read.'}</p></section>
      <div className="right">
        <fieldset className="shots"><legend>Your pictures and words</legend><p className="dim">Write as much as you like for each one. Long text becomes several captions. Put *stars* around words to highlight them.</p>
          <ol>{list.map((s, i) => <li key={s.asset.id}><button type="button" className="shotpic" aria-label={`Show picture ${i + 1}`} onClick={() => see(i)}>{still(s) ? <img src={file(`/assets/${s.asset.id}`)} alt="" /> : <video src={`${file(`/assets/${s.asset.id}`)}#t=0.1`} muted playsInline preload="metadata" />}</button><div><b>{i + 1}. {still(s) ? 'Photo' : `Clip, ${Math.round(s.seconds)} seconds`}</b>
            <textarea rows={3} maxLength={900} aria-label={`Words for picture ${i + 1}`} value={s.text} placeholder="No words, just the picture" onFocus={() => see(i)} onChange={(e) => change(i, e.target.value)} />
            <div className="acts">{i > 0 && <Button kind="quiet" onClick={() => { const n = [...list]; n.splice(i - 1, 0, ...n.splice(i, 1)); setList(n); setAt(0); }}>Move up</Button>}{list.length > 1 && <Button kind="quiet" onClick={() => { setList(list.filter((_, n) => n !== i)); setAt(0); }}>Remove</Button>}</div></div></li>)}</ol>
          <div className="acts"><label className="btn plain">{busy === 'more' ? 'Adding them' : 'Add photos or clips'}<input type="file" multiple className="hide" aria-label="Add photos or clips" accept={MEDIA} disabled={!!busy} onChange={(e) => { const x = [...(e.target.files ?? [])]; e.target.value = ''; if (x.length) void more(x); }} /></label></div></fieldset>
        <div className="field"><span className="lab">Effect on every picture</span><TrickPick hint label="Effect on every picture" value={trick} onPick={setTrick} /></div>
        <Pick label="Voice" options={[{ id: '', name: 'No voice' }, ...VOICES]} value={voice as (typeof VOICES)[number]['id'] | ''} onChange={setVoice} />
        {voice && <p className="dim">A made voice reads your words. The first time it is downloaded, about 90 MB. The file and the post say it is an AI voice.</p>}
        <Looks k={k} setK={setK} brand={brand} music {...(sample ? { still: sample } : {})} />
        {panel}<Designs k={k} setK={setK} brand={brand} still={sample} />
        <label className="check"><input type="checkbox" checked={k.shape} onChange={(e) => setK({ ...k, shape: e.target.checked })} />Change the captions with the script: numbers get big, steps get counted, questions stand out</label>
        {wrong && <p className="note fix" role="status">{wrong}</p>}{note && <p className="note" role="status">{note}. Keep this page open.</p>}<Problem>{error}</Problem>
        {naming}<div className="acts"><Button kind="main" busy={busy === 'make'} disabled={!!wrong} onClick={() => void finish()}>Make this video</Button>{busy === 'make' && voice && <Button onClick={() => quit.current?.abort()}>Stop</Button>}{!words && <span className="dim">Without words it is a plain slideshow.</span>}</div>
        <p className="dim">Next you choose the size and quality, and download it. You can record your own voice there. Only use pictures you may use.</p>
      </div></div></Page>;
}
