import '../zod.ts';
import '@fontsource-variable/archivo/wdth.css'; import '@fontsource-variable/geist'; import '@fontsource/instrument-serif/400.css'; import '@fontsource/instrument-serif/400-italic.css'; import '@fontsource/outfit/800.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/700.css'; import '@fontsource/anton/400.css'; import '@fontsource/montserrat/800.css'; import '@fontsource/caveat/700.css';
import './make.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FOOT } from '../../../src/core/guides.ts';
import { StageStyles } from '../Preview.tsx';
import './foot.css';
import { type Info, InfoContext, LIVE, SHOWING, site } from './api.ts';
import { BuildPage, MORE, MorePage, MOVED, SentPage, TITLES } from './Front.tsx';
import { FrontPage } from './Landing.tsx';
import { ChangePage, CreatePage } from './Create.tsx';
import { BuyPage, PaidPage, UnpaidPage } from './Buy.tsx';
import { HomePage } from './Home.tsx';
import { MemberPage } from './Member.tsx';
import { OrderPage } from './Order.tsx';

/** Someone back from the payment page. The payment number leaves the address at once, so it is not kept in the history. */
const back = LIVE ? new URLSearchParams(location.search).get('paid') ?? '' : ''; if (back) history.replaceState(null, '', location.pathname);

function App() {
  const [paid, setPaid] = useState(back);
  const [hash, setHash] = useState(location.hash.slice(1)), [info, setInfo] = useState<Info>(), [error, setError] = useState('');
  useEffect(() => { site.info().then((i) => { setInfo(i); if (!LIVE) document.title = `${i.name}: launch films for your business`; }, (e: Error) => setError(e.message)); const h = () => { setPaid(''); setHash(location.hash.slice(1)); }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  // A page opens at its top. Anything else in the address is a place on a page, which is there once the page has been drawn.
  const name = info?.name, whole = MORE.some((x) => x === hash), more = MOVED[hash] ?? MORE.find((x) => x === hash);
  useEffect(() => { if (!name) return; if (LIVE) document.title = more ? `${TITLES[more]} | ${name}` : `${name}: video ads made from your website, clips and photos`; scrollTo(0, 0); if (!hash || whole) return; const t = setTimeout(() => document.getElementById(hash)?.scrollIntoView(), 60); return () => clearTimeout(t); }, [name, hash]);
  if (error) return <main className="alone"><h1>We will be back soon.</h1><p>{error}</p></main>; if (!info) return <p className="alone" role="status">Loading</p>;
  // Links use a dash. The studio's own links use a slash, and both work.
  const [, page = '', id = ''] = hash.match(/^([a-z]+)(?:[/-](.*))?$/) ?? [];
  if (LIVE) document.documentElement.classList.add('fd');
  return <InfoContext value={info}><StageStyles /><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('main')?.focus(); }}>Skip to content</a>
    <header className="top"><a className="brand" href="#"><i aria-hidden="true" />{info.name}</a><nav aria-label="Main">{LIVE ? <><a href="#ads">Ads</a><a href="#yours">Your video</a><a href="#prices">Prices</a><a href="#questions">Questions</a></> : <><a href="#examples">Examples</a><a href="#prices">Prices</a></>}</nav>{LIVE ? <a className="btn dark" href="/studio">Open the studio</a> : page !== 'create' && page !== 'change' && <a className="btn main" href="#create">Make yours</a>}</header>
    {LIVE && paid ? <PaidPage session={paid} onLeave={() => setPaid('')} /> : page === 'pay' && LIVE ? <UnpaidPage code={id} /> : page === 'create' && LIVE ? <BuyPage key={hash} from={id} /> : page === 'create' ? <CreatePage key={hash} from={id} /> : page === 'change' ? <ChangePage key={id} code={id} /> : page === 'member' ? <MemberPage key={id} code={id} /> : page === 'order' ? <OrderPage key={id} code={id} /> : page === 'build' ? <BuildPage key={id} packed={id} /> : page === 'sent' && LIVE ? <SentPage code={id} /> : LIVE ? (more ? <MorePage key={more} page={more} /> : <FrontPage />) : <HomePage />}
    {LIVE ? <footer className="foot"><nav aria-label="All pages">{FOOT.map(([title, links]) => <div key={title}><b>{title}</b><ul>{links.map(([to, name]) => <li key={to}><a href={to}>{name}</a></li>)}</ul></div>)}</nav><p className="footmark"><strong>{info.name}</strong><span>Made by <a href="https://plugmysite.com">PlugMySite</a>{info.email && <> <a href={`mailto:${info.email}`}>{info.email}</a></>}</span></p></footer>
      : <footer><span>{info.name}</span>{SHOWING && <span>This is a copy for looking around. It does not send or keep orders.</span>}{info.email && <a href={`mailto:${info.email}`}>{info.email}</a>}</footer>}</InfoContext>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
