import { useEffect, useMemo, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import { adSheet, inkOn, landingPage } from '../../../src/core/landing.ts';
import { lastSaid } from '../../../src/core/realads.ts';
import { ANGLES, type AngleId, baseFor, budget, draftPitch, ENOUGH, type GoalId, GOALS, judge, linkFor, type Money, openers, type Pitch, Pitch as Shape, type PitchAd, PitchAsk, pitchCard, pitchFilm, replies, rowsOfPitch, SAMPLE, timeline } from '../../../src/core/pitch.ts';
import { Brand as Business } from '../../../src/core/schema.ts';
import { styled } from '../../../src/core/styles.ts';
import { zip } from '../../../src/core/zip.ts';
import { type Brand, call, type Campaign, cash, day, file, go, iso, type Saved, useAction, useData } from '../api.ts';
import { CLIPS, clipUrl } from '../Filmed.tsx';
import { Frame, Pictures, Player } from '../Preview.tsx';
import { Button, copy, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';
import { cardPng, CardStyles, CardView, saveAs } from './Cards.tsx';
import { handOver } from './RealAds.tsx';

const SAME = Object.fromEntries(CLIPS.map((s) => [s.id, s.id])), DRAFT = 'ads.draft', REEL = format('reel');
const kept = (): PitchAsk | null => { try { return PitchAsk.parse(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')); } catch { return null; } };
/** Starting points for six kinds of business. They hold no numbers and no offers, because those have to be the owner's own. */
const start = (goal: GoalId, sell: string, who: string, pain: string, gain: string): PitchAsk => ({ goal, sell, who, pain, gain, deal: '', proof: '', link: '' });
const STARTS: [string, PitchAsk][] = [
  ['Software', SAMPLE], ['Clinic', start('bookings', 'same-week appointments', 'busy parents', 'waiting weeks for a visit', 'an answer this week')], ['Home repair', start('calls', 'plumbing repairs', 'homeowners', 'waiting all day for a plumber', 'a clear arrival time')],
  ['Gym or coach', start('bookings', 'small group training', 'people with desk jobs', 'starting over every January', 'a plan that sticks')], ['Online shop', start('sales', 'everyday bags', 'people who commute', 'bags that fall apart', 'one bag for every day')], ['Agency', start('calls', 'monthly marketing', 'local shops', 'posting with no replies', 'inquiries you can answer')],
];

/** The offer on one side and its ads on the other, from the first second. The ads follow every word that is typed. */
export function AdsPage() {
  const brand = useData<Brand | null>('/brand'), list = useData<Saved<Pitch>[]>('/pitches'), old = useData<Saved<Campaign>[]>('/campaigns');
  const own = brand.data; if (own === undefined || !list.data) return <Page title="Ad *campaigns*"><Waiting error={brand.error || list.error} /></Page>;
  return <Page title="A whole campaign from *one offer*" lead="Up to five ads that open in different ways, the page they lead to, a budget, a day by day plan, and what to answer when people write.">
    {list.data.length > 0 && <section><h2>Your campaigns</h2><ul className="pitches">{list.data.map((p) => <li key={p.id}><a href={`#ads/${p.id}`}><span className="fan">{p.ads.slice(0, 3).map((a) => <First key={a.id} ad={a} brand={own ?? nobody()} />)}</span><b>{p.name}</b><span className="dim">{p.ads.length} ads for {GOALS[p.ask.goal].name.toLowerCase()}</span></a></li>)}</ul></section>}
    <Builder own={own} />
    {!!old.data?.length && <section><h2>Earlier campaigns</h2><ul className="rows">{old.data.map((c) => <li key={c.id}><a href={`#campaigns/${c.id}`}>{c.name}</a></li>)}</ul></section>}
  </Page>;
}
const nobody = (name = '') => Business.parse({ name: name || 'Your business' });
/** The first second of an ad, with its words on it. */
function First({ ad, brand }: { ad: PitchAd; brand: Brand }) { const film = useMemo(() => pitchFilm(ad, brand, SAME), [ad, brand]); return <Pictures.Provider value={clipUrl}><Frame scene={film.scenes[0]!} brand={styled(brand, film)} format={REEL} assets={CLIPS} playing={false} at={film.scenes[0]!.seconds - 0.4} /></Pictures.Provider>; }

function Builder({ own }: { own: Brand | null }) {
  const [a, set] = useState<PitchAsk>(() => kept() ?? (own?.what ? { ...SAMPLE, sell: own.what.split(/[,.]/)[0]!.trim().slice(0, 48), who: own.audience.slice(0, 36) || SAMPLE.who, deal: own.offer.slice(0, 44) } : SAMPLE)), [name, setName] = useState(''), { busy, error, run } = useAction(), goal = GOALS[a.goal];
  const up = (x: Partial<PitchAsk>) => { const next = { ...a, ...x }; set(next); try { sessionStorage.setItem(DRAFT, JSON.stringify(next)); } catch { /* It then lasts until the page closes. */ } };
  const brand = useMemo(() => own ?? nobody(name.trim()), [own, name]);
  // An empty box shows the sample's words, so the ads never have holes in them.
  const shown = useMemo(() => draftPitch(brand, { ...a, sell: a.sell.trim() || SAMPLE.sell, who: a.who.trim() || SAMPLE.who, pain: a.pain.trim() || SAMPLE.pain, gain: a.gain.trim() || SAMPLE.gain }), [a, brand]);
  const box = (key: 'sell' | 'who' | 'pain' | 'gain' | 'deal' | 'proof', label: string, max: number, hint?: string) => <Field label={label} {...(hint ? { hint } : {})}><input maxLength={max} required={!['deal', 'proof'].includes(key)} value={a[key]} onFocus={(e) => { if (STARTS.some(([, x]) => x[key] === a[key])) e.target.select(); }} onChange={(e) => up({ [key]: e.target.value })} /></Field>;
  return <section className="pitch"><form className="flow" onSubmit={(e) => { e.preventDefault(); void run('save', async () => { if (!own) await call('/brand', 'PUT', Business.parse({ name: name.trim(), what: a.sell.trim() })); const p = await call<Saved<Pitch>>('/pitches', 'POST', a); sessionStorage.removeItem(DRAFT); go(`ads/${p.id}`); }); }}>
    <div className="field"><span className="lab">Start from</span><div className="chips" role="group" aria-label="Start from">{STARTS.map(([n, x]) => <button key={n} type="button" className={`btn ${a.sell === x.sell ? 'main' : 'plain'}`} aria-pressed={a.sell === x.sell} onClick={() => up({ ...x, link: a.link, deal: x.deal || (a.deal === SAMPLE.deal ? '' : a.deal), proof: a.proof })}>{n}</button>)}</div></div>
    <Pick label="What do you want more of?" options={(Object.keys(GOALS) as GoalId[]).map((id) => ({ id, name: GOALS[id].name }))} value={a.goal} onChange={(id) => up({ goal: id })} />
    {!own && <Field label="Your business name"><input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field>}
    {box('sell', 'What do you sell?', 48)}{box('who', 'Who buys it?', 36)}{box('pain', 'What are they tired of?', 40, 'Finish the sentence: tired of …')}{box('gain', 'What do they get instead?', 40, 'Finish the sentence: they get …')}
    {box('deal', 'Your offer, if you have one', 44, 'A free first visit, a trial, a price. It becomes an ad of its own.')}{box('proof', 'One true fact people can trust, if you have one', 80, 'Only something you can show. It becomes an ad of its own.')}
    <Field label={goal.link} hint={a.goal === 'calls' ? 'It is shown at the end of every ad.' : 'Shown at the end of every ad. Each ad gets its own link, so you can tell them apart.'}><input maxLength={200} inputMode={a.goal === 'calls' ? 'tel' : 'url'} placeholder={goal.sample} value={a.link} onChange={(e) => up({ link: e.target.value })} /></Field>
    <Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Keep this campaign</Button><p className="dim">Next: the page behind the ads, a budget, a plan for each day, and answers to send.</p></form>
    <AdSet p={shown} brand={brand} /></section>;
}

/** Every ad at a glance, and the picked one the way people meet it: as a full-screen video and as a post in a feed. */
function AdSet({ p, brand, onWords }: { p: Pitch; brand: Brand; onWords?: (id: AngleId, x: Partial<PitchAd>) => void }) {
  const [picked, pick] = useState<AngleId>(p.ads[0]!.id), ad = p.ads.find((a) => a.id === picked) ?? p.ads[0]!, base = baseFor(brand), film = useMemo(() => pitchFilm(ad, brand, SAME), [ad, brand]), [at, setAt] = useState(0), card = useMemo(() => pitchCard(ad, brand), [ad, brand]), link = linkFor(p, ad.id, brand.website), goal = GOALS[p.ask.goal], other = openers(p.ask, ad.id);
  const editVideo = () => { const rows = rowsOfPitch(ad, base); handOver({ ad: base, id: 'ready', name: brand.name, rows, spare: [], mine: {}, runs: {}, design: '', style: ANGLES[ad.id].style, niche: '', tint: ANGLES[ad.id].accent, product: undefined, end: ad.end, bye: lastSaid(ad.end), title: `${p.name}: ${ANGLES[ad.id].name.toLowerCase()}`.slice(0, 120) }); go('films/real'); };
  const editCard = () => { const id = `new-${card.template}`; try { sessionStorage.setItem(`card.${id}`, JSON.stringify(card)); } catch { /* The layout then opens with its own words. */ } go(`cards/${id}`); };
  const words = (key: 'text' | 'headline', label: string, max: number) => <div className="copybox"><Field label={label}>{key === 'text' ? <textarea rows={3} maxLength={max} value={ad[key]} onChange={(e) => onWords?.(ad.id, { text: e.target.value })} /> : <input maxLength={max} value={ad[key]} onChange={(e) => onWords?.(ad.id, { headline: e.target.value })} />}</Field><Button kind="quiet" onClick={(e) => void copy(ad[key], e.currentTarget)}>Copy</Button></div>;
  return <div className="adset"><CardStyles />
    <ul className="angles" aria-label="Your ads">{p.ads.map((a) => <li key={a.id}><button type="button" aria-pressed={a.id === ad.id} onClick={() => { pick(a.id); setAt(0); }}><First ad={a} brand={brand} /><b>{ANGLES[a.id].name}</b></button></li>)}</ul>
    <p className="dim">{ANGLES[ad.id].why}</p>
    <div className="meet"><figure><figcaption>Reels, TikTok and Shorts</figcaption><Pictures.Provider value={clipUrl}><Player key={ad.id} film={film} brand={styled(brand, film)} format={REEL} assets={CLIPS} scene={at} onScene={setAt} /></Pictures.Provider><Button kind="main" onClick={editVideo}>Finish the video</Button></figure>
      <figure><figcaption>In the feed</figcaption><article className="feedpost"><header><i style={{ background: brand.colors.accent, color: inkOn(brand.colors.accent) }}>{brand.name.replaceAll('*', '')[0]!.toUpperCase()}</i><div><b>{brand.name.replaceAll('*', '')}</b><small>Sponsored</small></div></header><p>{ad.text}</p><CardView card={card} brand={brand} label={`Picture ad: ${ad.card.lines[0]?.replaceAll('*', '')}`} /><footer><b>{ad.headline}</b><span>{goal.button}</span></footer></article><Button onClick={editCard}>Finish the picture</Button></figure>
      {onWords && <div className="flow">{other.length > 1 && <div className="field"><span className="lab">First line</span><div className="openers" role="group" aria-label="First line">{[...new Set([ad.lines[0]!, ...other])].map((x) => <button key={x} type="button" aria-pressed={x === ad.lines[0]} onClick={() => { onWords(ad.id, { lines: [x, ...ad.lines.slice(1)] }); setAt(0); }}>{x.replaceAll('*', '')}</button>)}</div></div>}
        {words('text', 'Text over the ad', 500)}{words('headline', 'Headline', 60)}
        {link && <div className="copybox"><Field label={p.ask.goal === 'calls' ? 'Number or link' : 'Link for this ad'}><input readOnly value={link} /></Field><Button kind="quiet" onClick={(e) => void copy(link, e.currentTarget)}>Copy</Button></div>}</div>}</div></div>;
}

const PARTS = [['ads', 'The ads'], ['page', 'The page'], ['money', 'Budget and days'], ['answers', 'Answers'], ['results', 'Results']] as const;
type Part = (typeof PARTS)[number][0];
export function AdPage({ id }: { id: string }) {
  const { data, error, set } = useData<Saved<Pitch>>(`/pitches/${id}`), { data: brand } = useData<Brand | null>('/brand'), [dirty, setDirty] = useState(false), act = useAction(), [part, setPart] = useState<Part>('ads');
  // Changes keep themselves a moment after the last one.
  useEffect(() => { if (!dirty || !data) return; const wait = setTimeout(() => { setDirty(false); const { id: _i, version: _v, updatedAt: _u, ...x } = data; void act.run('save', () => call(`/pitches/${id}`, 'PUT', Shape.parse(x))); }, 500); return () => clearTimeout(wait); }, [data, dirty]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data || brand === undefined) return <Page title="Ad campaign"><Waiting error={error} /></Page>;
  const p: Saved<Pitch> = { ...data, money: Shape.shape.money.parse(data.money) }, b = brand ?? nobody(), goal = GOALS[p.ask.goal], v = judge(p), plan = budget(p), put = (x: Partial<Pitch>) => { set({ ...p, ...x }); setDirty(true); }, change = (key: AngleId, x: Partial<PitchAd>) => put({ ads: p.ads.map((a) => (a.id === key ? { ...a, ...x } : a)) }), site = landingPage(p, b), slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'campaign';
  const everything = () => act.run('zip', async () => {
    const pictures = await Promise.all(p.ads.map(async (a) => ({ name: `pictures/${a.id}.png`, body: new Uint8Array(await (await cardPng(pitchCard(a, b), b, (x) => file(`/assets/${x}`))).arrayBuffer()) })));
    const names = Object.fromEntries(p.ads.map((a) => [a.id, ANGLES[a.id].name])), links = Object.fromEntries(p.ads.map((a) => [a.id, linkFor(p, a.id, b.website)]));
    saveAs(new Blob([zip([...pictures, { name: 'ads.csv', body: `\ufeff${adSheet(p, names, links, plan.split)}` }, { name: 'page/index.html', body: site }, { name: 'answers.txt', body: replies(p, b).map((r) => `${r.when}\n${r.text}`).join('\n\n') }, { name: 'plan.txt', body: timeline(p, iso()).map((t) => `${t.date}  ${t.name}. ${t.todo}`).join('\n') }])], { type: 'application/zip' }), `${slug}.zip`);
  });
  return <Page title={p.name} lead={`${p.ads.length} ads for ${p.ask.who}. They all ask for the same thing: ${goal.name.toLowerCase()}.`} action={<><Button kind="danger" onClick={() => { if (confirm(`Delete "${p.name}"? This cannot be undone.`)) void act.run('delete', async () => { await call(`/pitches/${id}`, 'DELETE'); go('ads'); }); }}>Delete</Button><Button kind="main" busy={act.busy === 'zip'} onClick={() => void everything()}>Download the campaign</Button></>}>
    <div className="ntabs tabs" role="group" aria-label="Parts of the campaign">{PARTS.map(([k, n]) => <button key={k} type="button" aria-pressed={part === k} onClick={() => setPart(k)}>{n}</button>)}</div>
    <Problem>{act.error}</Problem>
    {part === 'ads' && <><AdSet p={p} brand={b} onWords={change} /><Where goal={p.ask.goal} /></>}
    {part === 'page' && <ThePage p={p} brand={b} site={site} put={put} slug={slug} />}
    {part === 'money' && <TheMoney p={p} put={put} />}
    {part === 'answers' && <section><h2>What to answer when they write</h2><p className="dim">People ask more than one business. Send the first one within minutes.</p><ol className="answers">{replies(p, b).map((r) => <li key={r.when}><b>{r.when}</b><p>{r.text}</p><Button kind="quiet" onClick={(e) => void copy(r.text, e.currentTarget)}>Copy</Button></li>)}</ol></section>}
    {part === 'results' && <section><h2>Which one works</h2><p className="verdict" role="status">{v.say}</p><div className="scroll"><table className="tally"><thead><tr><th>Ad</th><th className="n">Spent</th><th className="n">Clicks</th><th className="n">{goal.name}</th><th className="n">Cost for one</th></tr></thead><tbody>{p.ads.map((a) => <tr key={a.id} className={v.best === a.id ? 'best' : undefined}><th scope="row">{ANGLES[a.id].name}</th>{(['spend', 'clicks', 'leads'] as const).map((k) => <td key={k} className="n"><input type="number" min={0} step={k === 'spend' ? '0.01' : '1'} inputMode="decimal" aria-label={`${ANGLES[a.id].name}: ${k === 'spend' ? 'spent' : k === 'leads' ? goal.name : 'clicks'}`} placeholder="0" value={a[k] || ''} onChange={(e) => change(a.id, { [k]: Math.max(0, Number(e.target.value) || 0) })} /></td>)}<td className="n"><b className={plan.most && (v.cost[a.id] ?? 0) > plan.most ? 'late' : undefined}>{v.cost[a.id] === undefined ? 'Not yet' : cash(v.cost[a.id]!)}</b></td></tr>)}</tbody></table></div><p className="dim">Copy the numbers from the app where you run the ads. We name a winner only when the best ad has at least {ENOUGH} {goal.counts} and is clearly cheaper.{plan.most ? ` One ${goal.one} may cost you up to ${cash(plan.most)}.` : ''}</p></section>}
  </Page>;
}

/** The page the ads lead to, as a working file. Every word can be changed here. */
function ThePage({ p, brand, site, put, slug }: { p: Pitch; brand: Brand; site: string; put: (x: Partial<Pitch>) => void; slug: string }) {
  const pg = p.page, up = (x: Partial<Pitch['page']>) => put({ page: { ...pg, ...x } }), order = `https://plugmysite.com/websites?utm_source=filmdesk&utm_medium=studio&utm_campaign=landing-page`;
  return <section className="thepage"><div className="flow"><h2>The page has to say what the ad said</h2><Field label="Headline"><input maxLength={120} value={pg.headline} onChange={(e) => up({ headline: e.target.value })} /></Field><Field label="Under it"><textarea rows={3} maxLength={300} value={pg.intro} onChange={(e) => up({ intro: e.target.value })} /></Field><Field label="Reasons" hint="One on each line, up to four."><textarea rows={4} value={pg.points.join('\n')} onChange={(e) => up({ points: e.target.value.split('\n').slice(0, 4).map((x) => x.slice(0, 160)) })} /></Field><Field label="Button"><input maxLength={40} value={pg.button} onChange={(e) => up({ button: e.target.value })} /></Field>
    {!p.ask.link && !brand.website && <p className="note">The button has nowhere to go yet. Add your link when you make the campaign, or your website under Your business.</p>}
    <div className="acts"><Button kind="main" onClick={() => saveAs(new Blob([site], { type: 'text/html' }), `${slug}.html`)}>Download this page</Button><a className="btn plain" href={order} target="_blank" rel="noreferrer">Have PlugMySite put it online</a></div><p className="dim">It is one file that works on any web host.</p></div>
    <figure className="screen"><iframe title="The page behind the ads" sandbox="" srcDoc={site} /></figure></section>;
}

function TheMoney({ p, put }: { p: Pitch; put: (x: Partial<Pitch>) => void }) {
  const m = p.money, plan = budget(p), goal = GOALS[p.ask.goal], up = (x: Partial<Money>) => put({ money: { ...m, ...x } }), today = iso(), big = Math.max(...Object.values(plan.split).map((x) => x ?? 0), 0.01);
  const box = (k: 'daily' | 'days' | 'worth' | 'close', label: string, max: number, hint?: string) => <Field label={label} {...(hint ? { hint } : {})}><input type="number" min={k === 'days' ? 1 : 0} max={max} inputMode="decimal" placeholder="0" value={m[k] || ''} onChange={(e) => up({ [k]: Math.min(max, Math.max(k === 'days' ? 1 : 0, k === 'days' ? Math.round(Number(e.target.value)) || 1 : Number(e.target.value) || 0)) })} /></Field>;
  return <><section className="money2"><div className="flow"><h2>What you can spend</h2><div className="grid">{box('daily', 'Per day', 100_000)}{box('days', 'For how many days', 90)}{box('worth', 'What one customer brings you', 10_000_000, 'After your own costs.')}{p.ask.goal !== 'sales' && box('close', `Of ten ${goal.counts}, how many buy?`, 10)}</div><Field label="First day"><input type="date" value={m.start} onChange={(e) => up({ start: /^\d{4}-\d\d-\d\d$/.test(e.target.value) ? e.target.value : '' })} /></Field></div>
    <div className="budget"><p className="verdict" role="status">{plan.say}</p>{plan.total > 0 && <><dl className="facts"><div><dt>In all</dt><dd>{cash(plan.total)}</dd></div>{plan.most > 0 && <><div><dt>Most one {goal.one} may cost</dt><dd>{cash(plan.most)}</dd></div><div><dt>Pays for itself from</dt><dd>{plan.needs} {plan.needs === 1 ? goal.one : goal.counts}</dd></div></>}</dl><ul className="share">{p.ads.map((a) => <li key={a.id}><span>{ANGLES[a.id].name}</span><i><i style={{ width: `${((plan.split[a.id] ?? 0) / big) * 100}%` }} /></i><b>{plan.split[a.id] ? `${cash(plan.split[a.id]!)} a day` : 'Later'}</b></li>)}</ul></>}</div></section>
    <section><h2>Day by day</h2><ol className="days">{timeline(p, today).map((t) => <li key={t.name}><time dateTime={t.date}>{day(t.date, { weekday: 'short', month: 'short', day: 'numeric' })}</time><b>{t.name}</b><p>{t.todo}</p></li>)}</ol></section></>;
}

function Where({ goal: id }: { goal: GoalId }) {
  const goal = GOALS[id], button = goal.button, where: [string, string[]][] = [
    ['Instagram and Facebook', [`In Meta Ads Manager, make one campaign. Choose the goal ${goal.meta}.`, 'Choose the area and the people. Add every ad except “Looked and left” to the same group, so they compete fairly.', `Paste the text, the headline and that ad’s own link. Choose the button “${button}”.`, 'Make a second group for people who visited your site, and put “Looked and left” there.']],
    ['TikTok', [`In TikTok Ads Manager, choose ${goal.meta === 'Sales' ? 'Sales' : 'Lead generation'}.`, 'Upload the videos. Use the headline as the ad text, because the space is short.', `Paste the ad’s own link and choose “${button}”.`]],
    ['YouTube', ['In Google Ads, make a Demand Gen campaign.', 'Add the videos, then the headline and the text. Keep the text to 90 characters here.', 'Paste the ad’s own link.']],
  ];
  return <section><h2>Where to run them</h2><div className="places">{where.map(([name, steps]) => <details key={name}><summary>{name}</summary><ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol></details>)}</div><p className="dim">You pay the app for showing the ads. GetFilmdesk takes no part of that, and nothing goes out until you press the button there.</p></section>;
}
