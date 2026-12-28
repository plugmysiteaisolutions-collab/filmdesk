import { useEffect, useMemo, useState } from 'react';
import { format } from '../../../src/core/formats.ts';
import { lastSaid } from '../../../src/core/realads.ts';
import { ANGLES, type AngleId, baseFor, draftPitch, ENOUGH, type GoalId, GOALS, judge, linkFor, type Pitch, Pitch as Shape, type PitchAd, PitchAsk, pitchCard, pitchFilm, rowsOfPitch, SAMPLE } from '../../../src/core/pitch.ts';
import { Brand as Business } from '../../../src/core/schema.ts';
import { styled } from '../../../src/core/styles.ts';
import { type Brand, call, type Campaign, cash, go, type Saved, useAction, useData } from '../api.ts';
import { CLIPS, clipUrl } from '../Filmed.tsx';
import { Pictures, Player, stillOf } from '../Preview.tsx';
import { Button, copy, Field, Page, Pick, Problem, Waiting } from '../ui.tsx';
import { CardStyles, CardView } from './Cards.tsx';
import { handOver } from './RealAds.tsx';

const SAME = Object.fromEntries(CLIPS.map((s) => [s.id, s.id])), DRAFT = 'ads.draft';
const kept = (): PitchAsk => { try { return PitchAsk.parse(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')); } catch { return SAMPLE; } };

/** The offer on one side and its ads on the other, from the first second. The ads follow every word that is typed. */
export function AdsPage() {
  const brand = useData<Brand | null>('/brand'), list = useData<Saved<Pitch>[]>('/pitches'), old = useData<Saved<Campaign>[]>('/campaigns');
  const own = brand.data; if (own === undefined || !list.data) return <Page title="Ad *campaigns*"><Waiting error={brand.error || list.error} /></Page>;
  return <Page title="Turn one offer into *a set of ads*" lead="Say what you sell and who buys it. You get up to five ads that open in different ways and ask for the same thing, so you can see which one brings customers.">
    {list.data.length > 0 && <section><h2>Your campaigns</h2><ul className="pitches">{list.data.map((p) => <li key={p.id}><a href={`#ads/${p.id}`}><Thumbs p={p} brand={own} /><b>{p.name}</b><span className="dim">{p.ads.length} ads for {GOALS[p.ask.goal].name.toLowerCase()}</span></a></li>)}</ul></section>}
    <Builder own={own} />
    {!!old.data?.length && <section><h2>Earlier campaigns</h2><ul className="rows">{old.data.map((c) => <li key={c.id}><a href={`#campaigns/${c.id}`}>{c.name}</a></li>)}</ul></section>}
  </Page>;
}
const nobody = (name = '') => Business.parse({ name: name || 'Your business' });
const Thumbs = ({ p, brand }: { p: Pitch; brand: Brand | null }) => <span className="fan">{p.ads.slice(0, 3).map((a) => <img key={a.id} src={stillOf(clipUrl(rowsOfPitch(a, baseFor(brand ?? nobody()))[0]!.shot.id))} alt="" />)}</span>;

function Builder({ own }: { own: Brand | null }) {
  const [a, set] = useState(kept), [name, setName] = useState(''), { busy, error, run } = useAction(), goal = GOALS[a.goal];
  const up = (x: Partial<PitchAsk>) => { const next = { ...a, ...x }; set(next); try { sessionStorage.setItem(DRAFT, JSON.stringify(next)); } catch { /* It then lasts until the page closes. */ } };
  const brand = useMemo(() => own ?? nobody(name.trim()), [own, name]);
  // An empty box shows the sample's words, so the ads never have holes in them.
  const shown = useMemo(() => draftPitch(brand, { ...a, sell: a.sell.trim() || SAMPLE.sell, who: a.who.trim() || SAMPLE.who, pain: a.pain.trim() || SAMPLE.pain, gain: a.gain.trim() || SAMPLE.gain }), [a, brand]);
  const box = (key: 'sell' | 'who' | 'pain' | 'gain' | 'deal' | 'proof', label: string, max: number, hint?: string) => <Field label={label} {...(hint ? { hint } : {})}><input maxLength={max} required={!['deal', 'proof'].includes(key)} value={a[key]} onFocus={(e) => { if (a[key] === SAMPLE[key]) e.target.select(); }} onChange={(e) => up({ [key]: e.target.value })} /></Field>;
  return <section className="pitch"><form className="flow" onSubmit={(e) => { e.preventDefault(); void run('save', async () => { if (!own) await call('/brand', 'PUT', Business.parse({ name: name.trim(), what: a.sell.trim() })); const p = await call<Saved<Pitch>>('/pitches', 'POST', a); sessionStorage.removeItem(DRAFT); go(`ads/${p.id}`); }); }}>
    <Pick label="What do you want more of?" options={(Object.keys(GOALS) as GoalId[]).map((id) => ({ id, name: GOALS[id].name }))} value={a.goal} onChange={(id) => up({ goal: id })} />
    {!own && <Field label="Your business name"><input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field>}
    {box('sell', 'What do you sell?', 48)}{box('who', 'Who buys it?', 36)}{box('pain', 'What are they tired of?', 40, 'Finish the sentence: tired of …')}{box('gain', 'What do they get instead?', 40, 'Finish the sentence: they get …')}
    {box('deal', 'Your offer, if you have one', 44, 'A free first visit, a trial, a price. It becomes an ad of its own.')}{box('proof', 'One true fact people can trust, if you have one', 80, 'Only something you can show. It becomes an ad of its own.')}
    <Field label={goal.link} hint={a.goal === 'calls' ? 'It is shown at the end of every ad.' : 'Shown at the end of every ad. Each ad gets its own link, so you can tell them apart.'}><input maxLength={200} inputMode={a.goal === 'calls' ? 'tel' : 'url'} placeholder={goal.sample} value={a.link} onChange={(e) => up({ link: e.target.value })} /></Field>
    <Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Keep this campaign</Button></form>
    <AdSet p={shown} brand={brand} /></section>;
}

/** One ad at a time: its video, its picture and its words. */
function AdSet({ p, brand, onWords }: { p: Pitch; brand: Brand; onWords?: (id: AngleId, x: Partial<PitchAd>) => void }) {
  const [picked, pick] = useState<AngleId>(p.ads[0]!.id), ad = p.ads.find((a) => a.id === picked) ?? p.ads[0]!, base = baseFor(brand), film = useMemo(() => pitchFilm(ad, brand, SAME), [ad, brand]), [at, setAt] = useState(0), card = useMemo(() => pitchCard(ad, brand), [ad, brand]), link = linkFor(p, ad.id, brand.website);
  const editVideo = () => { const rows = rowsOfPitch(ad, base); handOver({ ad: base, id: 'ready', name: brand.name, rows, spare: [], mine: {}, runs: {}, design: '', style: ANGLES[ad.id].style, niche: '', tint: ANGLES[ad.id].accent, product: undefined, end: ad.end, bye: lastSaid(ad.end), title: `${p.name}: ${ANGLES[ad.id].name.toLowerCase()}`.slice(0, 120) }); go('films/real'); };
  const editCard = () => { const id = `new-${card.template}`; try { sessionStorage.setItem(`card.${id}`, JSON.stringify(card)); } catch { /* The layout then opens with its own words. */ } go(`cards/${id}`); };
  const words = (key: 'text' | 'headline', label: string, max: number) => <div className="copybox"><Field label={label}>{key === 'text' ? <textarea rows={3} maxLength={max} readOnly={!onWords} value={ad[key]} onChange={(e) => onWords?.(ad.id, { text: e.target.value })} /> : <input maxLength={max} readOnly={!onWords} value={ad[key]} onChange={(e) => onWords?.(ad.id, { headline: e.target.value })} />}</Field><Button kind="quiet" onClick={(e) => void copy(ad[key], e.currentTarget)}>Copy</Button></div>;
  return <div className="adset"><CardStyles />
    <ul className="angles" aria-label="Your ads">{p.ads.map((a) => <li key={a.id}><button type="button" aria-pressed={a.id === ad.id} onClick={() => { pick(a.id); setAt(0); }}><img src={stillOf(clipUrl(rowsOfPitch(a, base)[0]!.shot.id))} alt="" /><b>{ANGLES[a.id].name}</b></button></li>)}</ul>
    <p className="dim">{ANGLES[ad.id].why}</p>
    <div className="pair"><figure><Pictures.Provider value={clipUrl}><Player key={ad.id} film={film} brand={styled(brand, film)} format={format('reel')} assets={CLIPS} scene={at} onScene={setAt} /></Pictures.Provider><Button kind="main" onClick={editVideo}>Finish the video</Button></figure>
      <div className="flow"><figure><CardView card={card} brand={brand} label={`Picture ad: ${ad.card.lines[0]?.replaceAll('*', '')}`} /><Button onClick={editCard}>Finish the picture</Button></figure>{words('text', 'Text over the ad', 500)}{words('headline', 'Headline', 60)}
        {link && <div className="copybox"><Field label={p.ask.goal === 'calls' ? 'Number or link' : 'Link for this ad'}><input readOnly value={link} /></Field><Button kind="quiet" onClick={(e) => void copy(link, e.currentTarget)}>Copy</Button></div>}</div></div></div>;
}

export function AdPage({ id }: { id: string }) {
  const { data, error, set } = useData<Saved<Pitch>>(`/pitches/${id}`), { data: brand } = useData<Brand | null>('/brand'), [dirty, setDirty] = useState(false), act = useAction();
  // Changes keep themselves a moment after the last one.
  useEffect(() => { if (!dirty || !data) return; const wait = setTimeout(() => { setDirty(false); const { id: _i, version: _v, updatedAt: _u, ...x } = data; void act.run('save', () => call(`/pitches/${id}`, 'PUT', Shape.parse(x))); }, 500); return () => clearTimeout(wait); }, [data, dirty]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data || brand === undefined) return <Page title="Ad campaign"><Waiting error={error} /></Page>;
  const p = data, b = brand ?? nobody(), goal = GOALS[p.ask.goal], v = judge(p), change = (key: AngleId, x: Partial<PitchAd>) => { set({ ...p, ads: p.ads.map((a) => (a.id === key ? { ...a, ...x } : a)) }); setDirty(true); };
  const button = `${goal.button}`, where: [string, string[]][] = [
    ['Instagram and Facebook', [`In Meta Ads Manager, make one campaign. Choose the goal ${goal.meta}.`, 'Choose the area and the people. Add every ad except “Looked and left” to the same group, so they compete fairly.', `Paste the text, the headline and that ad’s own link. Choose the button “${button}”.`, 'Make a second group for people who visited your site, and put “Looked and left” there.']],
    ['TikTok', [`In TikTok Ads Manager, choose ${goal.meta === 'Sales' ? 'Sales' : 'Lead generation'}.`, 'Upload the videos. Use the headline as the ad text, because the space is short.', `Paste the ad’s own link and choose “${button}”.`]],
    ['YouTube', ['In Google Ads, make a Demand Gen campaign.', 'Add the videos, then the headline and the text. Keep the text to 90 characters here.', 'Paste the ad’s own link.']],
  ];
  return <Page title={p.name} lead={`${p.ads.length} ads for ${p.ask.who}. They all ask for the same thing: ${goal.name.toLowerCase()}.`} action={<Button kind="danger" onClick={() => { if (confirm(`Delete "${p.name}"? This cannot be undone.`)) void act.run('delete', async () => { await call(`/pitches/${id}`, 'DELETE'); go('ads'); }); }}>Delete</Button>}>
    <Problem>{act.error}</Problem><AdSet p={p} brand={b} onWords={change} />
    <section><h2>What people see after the tap</h2><p className="dim">The page has to say what the ad said. Put these words at the top of the page your link opens.</p><article className="mock landing"><div><h3>{p.page.headline}</h3><p>{p.page.intro}</p><ul>{p.page.points.map((x) => <li key={x}>{x}</li>)}</ul><span className="btn main">{p.page.button}</span></div></article><Button kind="quiet" onClick={(e) => void copy([p.page.headline, p.page.intro, ...p.page.points, p.page.button].join('\n'), e.currentTarget)}>Copy these words</Button></section>
    <section><h2>Where to run them</h2><div className="places">{where.map(([name, steps]) => <details key={name}><summary>{name}</summary><ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol></details>)}</div><p className="dim">You pay the app for showing the ads. GetFilmdesk takes no part of that, and nothing goes out until you press the button there.</p></section>
    <section><h2>Which one works</h2><p className="verdict" role="status">{v.say}</p><div className="scroll"><table className="tally"><thead><tr><th>Ad</th><th className="n">Spent</th><th className="n">Clicks</th><th className="n">{goal.name}</th><th className="n">Cost for one</th></tr></thead><tbody>{p.ads.map((a) => <tr key={a.id} className={v.best === a.id ? 'best' : undefined}><th scope="row">{ANGLES[a.id].name}</th>{(['spend', 'clicks', 'leads'] as const).map((k) => <td key={k} className="n"><input type="number" min={0} step={k === 'spend' ? '0.01' : '1'} inputMode="decimal" aria-label={`${ANGLES[a.id].name}: ${k === 'spend' ? 'spent' : k === 'leads' ? goal.name : 'clicks'}`} placeholder="0" value={a[k] || ''} onChange={(e) => change(a.id, { [k]: Math.max(0, Number(e.target.value) || 0) })} /></td>)}<td className="n"><b>{v.cost[a.id] === undefined ? 'Not yet' : cash(v.cost[a.id]!)}</b></td></tr>)}</tbody></table></div><p className="dim">Copy the numbers from the app where you run the ads. We name a winner only when the best ad has at least {ENOUGH} {goal.counts} and is clearly cheaper.</p></section>
  </Page>;
}
