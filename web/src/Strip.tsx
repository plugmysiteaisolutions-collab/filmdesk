import { useEffect, useMemo, useRef, useState } from 'react';
import { ADS } from '../../src/core/realads.ts';
import { templateOf } from '../../src/core/talk.ts';
import { clipUrl, Quiet, still } from './Filmed.tsx';
import { DESIGN_ADS, NEW_ADS, NICHE_ADS, WAY_ADS } from './Graphic.tsx';
import { stillOf } from './Preview.tsx';

type Item = { id: string; name: string; note: string; src: string; poster: string };
const light = (from: string, id: string) => { const at = `/films/light/${from}/${id.slice(id.indexOf('-') + 1)}`; return { src: `${at}.mp4`, poster: `${at}.webp` }; };
export const STORY_ADS = ADS.filter((a) => !a.look && !a.design && !a.way);
const KINDS: { id: string; name: string; ads: Item[] }[] = [
  { id: 'niche', name: 'By business', ads: NICHE_ADS.map((a) => ({ id: a.id, name: a.name, note: a.look!.shows, ...light('niche', a.id) })) },
  { id: 'design', name: 'Designs', ads: DESIGN_ADS.map((a) => ({ id: a.id, name: a.name, note: templateOf(a.design!)!.group, ...light('design', a.id) })) },
  { id: 'way', name: 'Effects', ads: WAY_ADS.map((a) => ({ id: a.id, name: a.name, note: a.way!.group, ...light('way', a.id) })) },
  { id: 'story', name: 'Stories', ads: STORY_ADS.map((a) => { const src = clipUrl(a.shots.at(-1)!.id); return { id: a.id, name: a.name, note: 'Tells a story', src, poster: stillOf(src) }; }) },
];
/** What people share most right now. These stand first, and are also among the effects. */
const NEWEST = KINDS.find((k) => k.id === 'way')!.ads.slice(0, NEW_ADS.length), isNew = (id: string) => NEWEST.some((a) => a.id === id);
export const EVERY_AD = KINDS.flatMap((k) => k.ads.map((a) => a.id));

/** Every finished ad in one row that scrolls sideways. A press puts that ad in the editor under it. `first` names a group of designs to show before the others. */
export function AdStrip({ picked, onPick, first }: { picked: string; onPick: (ad: string) => void; first?: string | undefined }) {
  const [kind, setKind] = useState('all'), lead = useRef(picked).current, row = useRef<HTMLUListElement>(null), [ends, setEnds] = useState({ left: true, right: false });
  const ads = useMemo(() => (kind === 'new' ? NEWEST : [...(kind === 'all' ? NEWEST : []), ...KINDS.filter((k) => kind === 'all' || k.id === kind).flatMap((k) => (k.id === 'design' ? [...k.ads].sort((a, b) => Number(b.note === first) - Number(a.note === first)) : k.ads)).filter((a) => kind !== 'all' || !isNew(a.id))]).sort((a, b) => (kind === 'all' ? Number(b.id === lead) - Number(a.id === lead) : 0)), [kind, first]);
  const look = () => { const r = row.current; if (r) setEnds({ left: r.scrollLeft < 4, right: r.scrollLeft + r.clientWidth > r.scrollWidth - 4 }); };
  const slide = (by: number) => row.current!.scrollBy({ left: by * row.current!.clientWidth * 0.8, behavior: still() ? 'auto' : 'smooth' });
  // The picked ad is brought into the row without moving the page.
  useEffect(() => { const r = row.current!, on = r.querySelector<HTMLElement>('[aria-pressed=true]'); r.scrollLeft = on ? on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2 : 0; look(); }, [kind]);
  useEffect(() => { const o = new ResizeObserver(look); o.observe(row.current!); return () => o.disconnect(); }, []);
  return <section className="strip" aria-label="Pick an ad">
    <div className="striptop"><div className="ntabs" role="group" aria-label="Kind of ad">{[{ id: 'all', name: 'All', ads: EVERY_AD }, { id: 'new', name: 'New', ads: NEWEST }, ...KINDS].map((k) => <button key={k.id} type="button" aria-pressed={k.id === kind} onClick={() => setKind(k.id)}>{k.name} <small>{k.ads.length}</small></button>)}</div>
      <div className="slide"><button type="button" aria-label="Earlier ads" disabled={ends.left} onClick={() => slide(-1)}>←</button><button type="button" aria-label="More ads" disabled={ends.right} onClick={() => slide(1)}>→</button></div></div>
    <ul ref={row} onScroll={look}>{ads.map((a, i) => <li key={a.id}><button type="button" aria-pressed={a.id === picked} title={a.note} onClick={() => onPick(a.id)}><Quiet src={a.src} poster={a.poster} now={i < 12} />{isNew(a.id) && <em>New</em>}<b>{a.name}</b></button></li>)}</ul></section>;
}
