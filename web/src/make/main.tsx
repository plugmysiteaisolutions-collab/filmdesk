import '../zod.ts';
import '@fontsource-variable/archivo/wdth.css'; import '@fontsource-variable/geist'; import '@fontsource/instrument-serif/400.css'; import '@fontsource/instrument-serif/400-italic.css'; import '@fontsource/outfit/800.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/700.css'; import '@fontsource/anton/400.css'; import '@fontsource/montserrat/800.css'; import '@fontsource/caveat/700.css';
import './make.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { StageStyles } from '../Preview.tsx';
import { type Info, InfoContext, LIVE, SHOWING, site } from './api.ts';
import { BuildPage, FrontPage, SentPage } from './Front.tsx';
import { ChangePage, CreatePage } from './Create.tsx';
import { HomePage } from './Home.tsx';
import { MemberPage } from './Member.tsx';
import { OrderPage } from './Order.tsx';

function App() {
  const [hash, setHash] = useState(location.hash.slice(1)), [info, setInfo] = useState<Info>(), [error, setError] = useState('');
  useEffect(() => { site.info().then((i) => { setInfo(i); document.title = LIVE ? `${i.name}: video ads made from your website, clips and photos` : `${i.name}: launch films for your business`; }, (e: Error) => setError(e.message)); const h = () => { const to = location.hash.slice(1); setHash(to); scrollTo(0, 0); setTimeout(() => { if (to) document.getElementById(to)?.scrollIntoView(); }, 60); }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  if (error) return <main className="alone"><h1>We will be back soon.</h1><p>{error}</p></main>; if (!info) return <p className="alone" role="status">Loading</p>;
  // Links use a dash. The studio's own links use a slash, and both work.
  const [, page = '', id = ''] = hash.match(/^([a-z]+)(?:[/-](.*))?$/) ?? [];
  if (LIVE) document.documentElement.classList.add('fd');
  return <InfoContext value={info}><StageStyles /><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('main')?.focus(); }}>Skip to content</a>
    <header className="top"><a className="brand" href="#"><i aria-hidden="true" />{info.name}</a><nav aria-label="Main">{LIVE && <><a href="#ads">Ads</a><a href="#yours">Your video</a><a href="#memes">Memes</a><a href="#playbooks">Playbooks</a></>}<a href="#examples">{LIVE ? '3D films' : 'Examples'}</a><a href="#prices">Prices</a>{LIVE && <a href="#contact">Contact</a>}</nav>{LIVE ? <a className="btn main" href="/studio">Open the studio</a> : page !== 'create' && page !== 'change' && <a className="btn main" href="#create">Make yours</a>}</header>
    {page === 'create' ? <CreatePage key={hash} from={id} /> : page === 'change' ? <ChangePage key={id} code={id} /> : page === 'member' ? <MemberPage key={id} code={id} /> : page === 'order' ? <OrderPage key={id} code={id} /> : page === 'build' ? <BuildPage key={id} packed={id} /> : page === 'sent' && LIVE ? <SentPage code={id} /> : LIVE ? <FrontPage /> : <HomePage />}
    <footer><span>{info.name}</span>{SHOWING && <span>This is a copy for looking around. It does not send or keep orders.</span>}{LIVE && <><a href="/website-to-video-ad">Website to video ad</a><a href="/long-video-to-clips">Long video to clips</a><a href="/video-ad-templates">Video ad templates</a><a href="/startup-launch-video">Startup launch video</a><a href="/desk">Research (paid)</a><span>Made by <a href="https://plugmysite.com">PlugMySite</a></span><a href="/privacy">Privacy</a><a href="/terms">Terms</a></>}{info.email && <a href={`mailto:${info.email}`}>{info.email}</a>}</footer></InfoContext>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
