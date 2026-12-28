import { apart } from '../local/whose.ts';
import { useEffect, useState } from 'react';
import { type Card } from '../../../src/core/cards.ts';
import { LONGEST, MOST, pickLines, PLACES, REVIEW_CHANNELS, reviewCard, reviewDays, reviewFilm, type Said, shown } from '../../../src/core/reviews.ts';
import { type Brand, call, CHANNELS, day, file, iso, type Options, type RenderRow, type Saved, useAction, useData } from '../api.ts';
import { Frame } from '../Preview.tsx';
import { PostIt, TakeIt } from '../Share.tsx';
import { Reel, Reels, Way } from '../Peek.tsx';
import { Button, Field, Page, Pick, PickMany, Problem, Waiting } from '../ui.tsx';
import { cardPng, CardStyles, CardView } from './Cards.tsx';
import { useSize } from '../quality.tsx';
import { useNamed } from '../named.tsx';

export function AutomationsPage({ id, options }: { id: string; options: Options }) {
  if (id === 'reviews') return <Reviews options={options} />;
  return <Page title="Give it one thing, get *a set of posts*" lead="You see every one before it is posted.">
    <ul className="haves">
      <Way to="#films/site" name="Website to ad" text="Type your website. Get an ad from your own pictures and words, to check and change." small="Opens Website to ad" look={<Reels at={['niche/shop', 'niche/software', 'niche/homes']} />} wide />
      <Way to="#automations/reviews" name="Reviews to posts" text="Paste your reviews. Get a video, a picture and a caption for each, on your calendar." small={`Up to ${MOST} reviews at a time`} look={<Reel at="niche/food" />} />
      <Way to="#films/clips" name="Long video into clips" text="Bring a talk, a podcast or a webinar. Get short videos with captions, in a look made for your trade." small="Up to an hour of video" look={<Reel at="niche/podcast" />} />
      <Way to="#films/workflows" name="A film for your job" text="Answer a few questions and get a video, a caption and a shot list." small="Opens Workflows" look={<Reel at="niche/trades" />} />
      <Way to="#calendar" name="Plan my posts" text="Get weeks of post ideas for your trade, and keep the ones you like." small="Opens the calendar" look={<Reel at="design/stat-cards" />} />
    </ul></Page>;
}

type Made = { made: { name: string; filmId: string; cardId: string; posts: number }[]; note: string };
type Draft = Omit<Said, 'mayUse'> & { mayUse: boolean };
type Kept = { list: Draft[]; tone: Card['tone']; every: '7' | '14'; channels: string[] };
const KEY = apart('filmdesk.reviews'), empty = (): Draft => ({ text: '', name: '', from: 'google', line: '', mayUse: false });
const kept = (): Kept => { const base: Kept = { list: [empty()], tone: 'light', every: '7', channels: ['instagram', 'facebook'] }; try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>; return { ...base, ...v, list: Array.isArray(v.list) && v.list.length ? v.list.slice(0, MOST).map((r) => ({ ...empty(), ...r })) : base.list }; } catch { return base; } };
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return iso(d); };
const short = (d: string) => day(d, { month: 'long', day: 'numeric' });

function Reviews({ options }: { options: Options }) {
  const { brand: b, error: bad, naming, ready } = useNamed('It goes on every post.'), [k, set] = useState(kept), [step, setStep] = useState<'paste' | 'choose' | 'approve'>('paste'), [start, setStart] = useState(tomorrow), [missing, setMissing] = useState(''), [done, setDone] = useState<Made>(), [quality, sizes] = useSize(), { busy, error, run } = useAction();
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* Kept for this visit only. */ } }, [k]);
  useEffect(() => { scrollTo(0, 0); }, [step, done]);
  const up = (i: number, x: Partial<Draft>) => { setMissing(''); set((now) => ({ ...now, list: now.list.map((r, n) => (n === i ? { ...r, ...x } : r)) })); };
  const title = 'Reviews to posts', lead = <>Real reviews only, word for word. <a href="#automations">All automations</a></>;
  if (!b) return <Page title={title} lead={lead}><Waiting error={bad} /></Page>;
  const sells = `${b.what} ${b.offer}`;
  if (done) return <Page title="Your review posts" lead="Nothing is posted until you post it."><Ready made={done} brand={b} again={() => { set({ ...k, list: [empty()] }); setDone(undefined); setStep('paste'); }} /></Page>;

  if (step === 'paste') {
    const next = () => {
      const bad = k.list.findIndex((r) => !r.text.trim() || !r.name.trim() || !r.mayUse || r.text.trim().length < 12);
      if (bad >= 0) { const r = k.list[bad]!, at = k.list.length > 1 ? `Review ${bad + 1}: ` : ''; return setMissing(at + (!r.text.trim() ? 'Paste the review first.' : r.text.trim().length < 12 ? 'That review is too short to use.' : !r.name.trim() ? 'Add who wrote it.' : 'Tick the box to confirm you may use this review.')); }
      set({ ...k, list: k.list.map((r) => { const lines = pickLines(r.text, sells); return { ...r, line: lines.includes(r.line) ? r.line : lines[0] ?? '' }; }) }); setStep('choose');
    };
    // Their words as they type them, so the page shows what comes out before anything is made.
    const now = k.list.at(-1)!, line = pickLines(now.text, sells)[0] || 'Your customer’s own words go here';
    return <Page title={title} lead={lead}><div className="aside-look"><form className="flow narrow" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
      {k.list.map((r, i) => <fieldset key={i} className="flow tight said"><legend>{k.list.length > 1 ? `Review ${i + 1}` : 'The review'}</legend>
        <Field label="Paste one review" hint="Copy it exactly as the customer wrote it."><textarea rows={4} maxLength={1500} value={r.text} onChange={(e) => up(i, { text: e.target.value })} /></Field>
        <div className="grid"><Field label="Who wrote it" hint="First name and initial is enough."><input maxLength={30} autoComplete="off" value={r.name} onChange={(e) => up(i, { name: e.target.value })} /></Field>
          <Field label="Where it was posted"><select value={r.from} onChange={(e) => up(i, { from: e.target.value as Draft['from'] })}><option value="google">Google</option><option value="facebook">Facebook</option><option value="yelp">Yelp</option><option value="message">Email or message</option><option value="other">Somewhere else</option></select></Field></div>
        <label className="check"><input type="checkbox" checked={r.mayUse} onChange={(e) => up(i, { mayUse: e.target.checked })} />This is a real review and I may use it in my marketing.</label>
        {k.list.length > 1 && <div><Button kind="quiet" onClick={() => { setMissing(''); set({ ...k, list: k.list.filter((_, n) => n !== i) }); }}>Remove this review</Button></div>}</fieldset>)}
      <Problem>{missing}</Problem>
      <div className="acts"><Button kind="main" type="submit">Choose the words</Button>{k.list.length < MOST && <Button onClick={() => set({ ...k, list: [...k.list, empty()] })}>Add another review</Button>}</div>
    </form><figure><Frame scene={reviewFilm({ ...now, text: now.text || line, name: now.name || 'Their name', line, mayUse: true }, b, k.tone).scenes[0]!} brand={b} format={options.formats.find((f) => f.id === 'reel')!} /><figcaption className="dim">The start of the video</figcaption></figure></div></Page>;
  }
  if (step === 'choose') return <Page title="Choose the words" lead="We picked a part of each review. Pick another if you like it better. You can choose a different part, but not change what they said.">
    <div className="flow narrow">{k.list.map((r, i) => { const lines = pickLines(r.text, sells), at = r.line ? r.text.indexOf(r.line) : -1; return <section key={i} className="flow tight said"><h2>{r.name}</h2>
      <p className="whole">{at < 0 ? r.text : <>{r.text.slice(0, at)}<mark>{r.line}</mark>{r.text.slice(at + r.line.length)}</>}</p>
      {lines.length > 1 ? <div><Button onClick={() => up(i, { line: lines[(lines.indexOf(r.line) + 1) % lines.length]! })}>Use another part</Button></div> : <p className="hint">{lines.length ? 'This is the only part that fits.' : `We could not find a part under ${LONGEST} characters. Go back and use another review.`}</p>}</section>; })}
      <div className="acts"><Button kind="main" disabled={k.list.some((r) => !r.line)} onClick={() => setStep('approve')}>See the posts</Button><Button onClick={() => setStep('paste')}>Back</Button></div></div></Page>;

  const reel = options.formats.find((f) => f.id === 'reel')!, every = Number(k.every) as 7 | 14, n = k.list.length, posts = n * 2 * k.channels.length, days = start ? { from: reviewDays({ start, everyDays: every }, 0).video, to: reviewDays({ start, everyDays: every }, n - 1).picture } : null;
  const make = () => run('make', async () => { await ready(); const made = await call<Made>('/reviews/make', 'POST', { reviews: k.list, tone: k.tone, start, everyDays: every, channels: k.channels, quality }); set({ ...k, list: [empty()] }); setDone(made); });
  return <Page title="See the posts" lead="Each review becomes a video and a picture. You can change the caption when you post."><CardStyles />
    <form className="flow" onSubmit={(e) => { e.preventDefault(); void make(); }}>
      {k.list.map((r, i) => { const said = { ...r, mayUse: true as const }, card = reviewCard(said, b, k.tone); return <section key={i} className="flow tight"><h2>{r.name}</h2><div className="pairs"><figure><Frame scene={reviewFilm(said, b, k.tone).scenes[0]!} brand={b} format={reel} /><figcaption>Video</figcaption></figure><figure><CardView card={card} brand={b} /><figcaption>Picture</figcaption></figure><div><b>Caption</b><p className="whole">{card.caption}</p>{shown(r) !== r.line && <p className="hint">The dots show that the sentence goes on.</p>}</div></div></section>; })}
      <Pick label="Colors" options={[{ id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }, { id: 'bold', name: 'Bold' }]} value={k.tone} onChange={(tone) => set({ ...k, tone })} />
      <PickMany label="Post to" options={REVIEW_CHANNELS.map((c) => ({ id: c, name: CHANNELS[c] }))} value={k.channels} onChange={(channels) => set({ ...k, channels })} />
      <Pick label="One review every" options={[{ id: '7', name: 'Week' }, { id: '14', name: 'Two weeks' }]} value={k.every} onChange={(e) => set({ ...k, every: e })} />
      <div className="inline"><Field label="First post on"><input type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></Field></div>
      {days && <p className="note">{n} {n === 1 ? 'video and 1 picture' : `videos and ${n} pictures`}, planned as {posts} {posts === 1 ? 'post' : 'posts'} from {short(days.from)} to {short(days.to)}. Nothing is posted until you post it.</p>}
      {sizes}{naming && <div className="inline">{naming}</div>}
      <Problem>{error}</Problem><div className="acts"><Button kind="main" type="submit" busy={!!busy} disabled={!k.channels.length}>Make my posts</Button><Button onClick={() => setStep('choose')}>Back</Button></div>
    </form></Page>;
}

function Ready({ made, brand, again }: { made: Made; brand: Brand; again: () => void }) {
  const { data, load } = useData<RenderRow[]>('/renders'), cards = useData<Saved<Card>[]>('/cards'), { error, run } = useAction();
  const of = (id: string) => data?.find((r) => r.filmId === id), moving = made.made.map((m) => of(m.filmId)).filter((r) => r?.status === 'running' || r?.status === 'waiting');
  useEffect(() => { if (!moving.length) return; const t = setInterval(() => void load(), 1500); return () => clearInterval(t); }, [load, moving.length]);
  const failed = made.made.some((m) => of(m.filmId)?.status === 'failed'), count = made.made.length;
  return <div className="flow"><CardStyles />
    <p className="note" role="status">{moving.length ? `Making your ${count === 1 ? 'video' : 'videos'}: ${count - moving.length} of ${count} ready. Keep this page open.` : made.note || (failed ? 'A video could not be made. Your words and dates are saved.' : 'Your review posts are ready, and on your calendar.')}</p><Problem>{error}</Problem>
    {made.made.map((m) => { const r = of(m.filmId), c = cards.data?.find((x) => x.id === m.cardId), video = r?.files.find((f) => f.endsWith('.mp4')), url = video && file(`/renders/${r!.id}/${video}`), name = m.name.replace(/[^\w]+/g, '-').toLowerCase() || 'customer';
      return <section key={m.filmId} className="flow tight"><h2>{m.name}</h2><div className="pairs">
        <figure>{url ? <video src={url} poster={file(`/renders/${r!.id}/cover.jpg`)} controls playsInline /> : <p className="wait">{r?.status === 'failed' ? r.note : r?.status === 'running' ? `Making it now${r.total ? `, ${Math.round((r.done / r.total) * 100)}%` : ''}` : r ? 'Next in line' : 'No video yet'}</p>}
          <figcaption className="acts">{url && <TakeIt made={r} onAgain={() => void load()} name={`review-${name}.mp4`} caption={c?.caption ?? ''} get={() => fetch(url).then((x) => x.blob())} />}{r?.status === 'failed' && <Button onClick={() => void run('again', async () => { await call('/renders', 'POST', { filmId: m.filmId, format: 'reel', look: 'motion', quality: r.quality, music: true }); await load(); })}>Try again</Button>}<a className="btn quiet" href={`#films/${m.filmId}`}>Edit video</a></figcaption></figure>
        {c && <figure><CardView card={c} brand={brand} /><figcaption className="acts"><PostIt name={`review-${name}.png`} caption={c.caption} get={() => cardPng(c, brand, (a) => file(`/assets/${a}`))} /><a className="btn quiet" href={`#cards/${c.id}`}>Edit picture</a></figcaption></figure>}</div></section>; })}
    <div className="acts"><a className="btn main" href="#calendar">See them on the calendar</a><Button onClick={again}>Add more reviews</Button></div></div>;
}
