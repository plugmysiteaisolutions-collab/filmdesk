import { useState } from 'react';
import { type Area, backend, go, type Options, price, type Size } from '../api.ts';
import { Button, Page, Pick } from '../ui.tsx';

export function SolutionsPage({ options }: { options: Options }) {
  const [size, setSize] = useState<Size | 'all'>('all'), [chosen, setChosen] = useState<string[]>([]), list = options.solutions.filter((s) => size === 'all' || s.sizes.includes(size));
  return <Page title="What you can *offer*" lead="Everything you can offer, by what it does for the customer." action={<Button kind="main" disabled={!chosen.length} onClick={() => go(`campaigns/new/${chosen.join(',')}`)}>{chosen.length ? `Make a campaign with ${chosen.length}` : 'Tick some to make a campaign'}</Button>}>
    <Pick label="Business size" options={[{ id: 'all' as const, name: 'Every size' }, ...Object.entries(options.sizes).map(([id, s]) => ({ id: id as Size, name: s.name }))]} value={size} onChange={setSize} />
    {(Object.keys(options.areas) as Area[]).map((a) => <section key={a} className="area"><header><h2>{options.areas[a].name}</h2><p className="dim">{options.areas[a].about}</p></header>
      <ul className="offers">{list.filter((s) => s.area === a).map((s) => <li key={s.id}><label><input type="checkbox" checked={chosen.includes(s.id)} disabled={!chosen.includes(s.id) && chosen.length >= 6} onChange={(e) => setChosen(e.target.checked ? [...chosen, s.id] : chosen.filter((x) => x !== s.id))} /><b>{s.name}</b></label><p>{s.what}</p><p className="dim">{s.outcome}</p><span className="price">{price(s)}{s.days ? <small>{s.days} {s.days === 1 ? 'day' : 'days'}</small> : null}</span></li>)}</ul></section>)}
    <p className="dim">{backend.live ? 'Prices are examples. Agree yours with each client before you send a plan.' : 'Prices follow plugmysite.com as of December 25, 2026. Change them in src/core/solutions.ts.'}</p>
  </Page>;
}
