import './zod.ts';
import { TrialLine } from './pages/Plan.tsx';
import { Autocomplete } from './Autocomplete.tsx';
import { AdPage, AdsPage } from './pages/Ads.tsx';
import { AiVideoPage } from './pages/AiVideo.tsx';
import { AutomationsPage } from './pages/Automations.tsx';
import { Workflows } from './pages/Workflows.tsx';
import { AskSignUp } from './AskSignUp.tsx';
import { AccountMenu, AccountPage } from './pages/Account.tsx';
import { ClipsPage } from './pages/Clips.tsx';
import { MyVideoPage } from './pages/MyVideo.tsx';
import { RealAdsPage } from './pages/RealAds.tsx';
import { SiteAdPage } from './pages/SiteAd.tsx';
import { StoriesPage } from './pages/Stories.tsx';
import '@fontsource/outfit/600.css'; import '@fontsource/outfit/800.css'; import '@fontsource/inter/400.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/700.css'; import '@fontsource/anton/400.css'; import '@fontsource/montserrat/800.css'; import '@fontsource/caveat/700.css';
import '@fontsource/instrument-serif/400.css'; import '@fontsource/instrument-serif/400-italic.css'; import '@fontsource/jetbrains-mono/700.css'; import '@fontsource/space-grotesk/700.css'; import '@fontsource/sora/800.css'; import '@fontsource/bricolage-grotesque/800.css'; import '@fontsource/space-mono/700.css';
import './styles.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { SHELL } from './shell.ts';
import { land, place, TopBar } from './Way.tsx';
import { backend, call, go, type Options, studioName, useAction } from './api.ts';
import { Button, Field, Problem, Waiting } from './ui.tsx';
import { StageStyles } from './Preview.tsx';
import { HomePage } from './pages/Home.tsx';
import { ReachPage } from './pages/Reach.tsx';
import { FilmsPage, NewFilmPage } from './pages/Films.tsx';
import { EditorPage } from './pages/Editor.tsx';
import { CalendarPage } from './pages/Calendar.tsx';
import { ResultsPage } from './pages/Results.tsx';
import { BrandPage } from './pages/Brand.tsx';
import { CampaignPage, CampaignsPage } from './pages/Campaigns.tsx';
import { ClientPage, ClientsPage } from './pages/Clients.tsx';
import { AutopilotPage, NewRunPage, RunPage } from './pages/Autopilot.tsx';
import { AgencyClientPage, AgencyPage, AnswerPage, ReportPage, ReviewPage, WhoseStudio } from './pages/Agency.tsx';
import { ServicesPage } from './pages/Services.tsx';
import { SolutionsPage } from './pages/Solutions.tsx';
import { OrderDeskPage, OrdersPage } from './pages/Orders.tsx';
import { ConnectPage } from './pages/Connect.tsx';
import { PersonalPage } from './pages/Personal.tsx';
import { CardPage, CardsPage } from './pages/Cards.tsx';
import { PlaybookPage, PlaybooksPage } from './pages/Playbooks.tsx';
import { DeskPage, HelpPage, SettingsPage } from './pages/Desk.tsx';
import { Icon } from './Icon.tsx';
import { proof } from './trial.ts';
import { SharedPage } from './pages/Shared.tsx';

const NAV = [['Sell', [['home', 'Overview'], ['clients', 'Clients'], ['orders', 'Film orders'], ['solutions', 'Solutions']]], ['Create', [['autopilot', 'Autopilot'], ['automations', 'Automations'], ['films/site', 'Website to ad'], ['films/real', 'Real footage ad'], ['films/mine', 'Your own video'], ['films/clips', 'Long video into clips'], ['films/workflows', 'Workflows'], ['films/stories', 'Scene by scene'], ['films', 'Films'], ['cards', 'Posts and memes']]], ['Plan', [['playbooks', 'Playbooks'], ['reach', 'Get seen'], ['ads', 'Ad campaigns'], ['campaigns', 'Campaigns'], ['calendar', 'Calendar'], ['results', 'Results']]], ['Set up', [['brand', 'Company'], ['connect', 'Connect']]]] as const;
/** On the public site the studio belongs to the visitor, so making things comes first. */
const FRONT = [['home', 'Start', 'Start'], ['video', 'AI video', ''], ['films/site', 'Website to ad', ''], ['films/real', 'Real footage ad', 'Ads'], ['ads', 'Ad campaign', ''], ['films/mine', 'Your own video', 'My video'], ['films', 'Films', 'Films'], ['cards', 'Posts and memes', '']] as const;
const LIVE_NAV = [['More ways', [['films/clips', 'Long video into clips'], ['automations', 'Automations'], ['films/workflows', 'Workflows'], ['films/stories', 'Scene by scene']]], ['Plan', [['reach', 'Get seen'], ['playbooks', 'Playbooks'], ['calendar', 'Calendar'], ['results', 'Results']]], ['For agencies', [['clients', 'Clients']]], ['Your business', [['brand', 'Details and look'], ['services', 'Services'], ['settings', 'Plan and saving']]]] as const;

function SignIn({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState(''), { busy, error, run } = useAction();
  return <main className="signin"><form onSubmit={(e) => { e.preventDefault(); void run('in', async () => { await call('/login', 'POST', { key }); onDone(); }); }}><Logo /><h1>Win, serve and grow every kind of business</h1><Field label="Access key" hint="It starts with ps_. The person who set up the studio has it."><input type="password" autoComplete="current-password" required autoFocus value={key} onChange={(e) => setKey(e.target.value)} /></Field><Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Sign in</Button></form></main>;
}
const Logo = () => <span className="logo"><svg viewBox={backend.live ? '8 3 16 26' : '0 0 32 32'} width={backend.live ? 15 : 30} height={backend.live ? 24 : 30} aria-hidden="true">{backend.live ? <rect x="9" y="4" width="14" height="24" rx="3" fill="#e8622c" /> : <><rect width="32" height="32" rx="9" fill="#0b543b" /><path d="M12 9v14l11-7z" fill="#a3e635" /></>}</svg>{studioName()}</span>;

/** The public menu. On a phone it is a small bar with the four main places, and the rest opens above it. */
function LiveNav({ at }: { at: string }) {
  const [open, set] = useState(false), here = (k: string) => (at === k ? 'page' as const : undefined); useEffect(() => set(false), [at]);
  useEffect(() => { if (!open) return; const key = (e: KeyboardEvent) => e.key === 'Escape' && set(false); addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [open]);
  return <nav className={`nav${open ? ' open' : ''}`} aria-label="Main"><a className="home" href="/" aria-label="GetFilmdesk front page"><Logo /></a><WhoseStudio />
    <div className="links"><div>{FRONT.map(([k, n, short]) => <a key={k} href={`#${k}`} className={short ? undefined : 'extra-link'} aria-current={here(k)}><Icon of={k} /><span className="long">{n}</span>{short && <span className="short">{short}</span>}</a>)}{proof().pass && <a className="extra-link" href="https://plugmysite.com/portal" title="Back to PlugMySite"><Icon of="dashboard" /><span className="long">My dashboard</span></a>}</div>
      <div>{LIVE_NAV.map(([group, list]) => { const inside = list.some(([k]) => k === at); return <details key={`${group}${inside}`} open={inside || undefined}><summary>{group}</summary><div>{list.map(([k, n]) => <a key={k} href={`#${k}`} aria-current={here(k)}>{n}</a>)}</div></details>; })}</div></div>
    <a className="btn main" href="#help">Have us make it</a><button type="button" className={`menu-btn${FRONT.some(([k, , short]) => short && k === at) ? '' : ' here'}`} aria-expanded={open} onClick={() => set(!open)}>{open ? 'Close' : 'More'}</button></nav>;
}

/** Whether the new page has its content, and the pictures at the top of it. */
const settled = () => { const m = document.querySelector('main'); return !!m && !m.querySelector('.wait') && [...m.querySelectorAll('img')].every((i) => i.complete || i.getBoundingClientRect().top > innerHeight); };
/** Going to another page: the old one stays on screen until the new one is ready, for at most half a second, so nobody sees a half-built page. */
function turnTo(change: () => void) {
  if (!document.startViewTransition || document.hidden) return change();
  const t = document.startViewTransition(async () => { change(); for (const end = Date.now() + 500; Date.now() < end && !settled(); ) await new Promise((r) => setTimeout(r, 12)); });
  // A quick second press ends the first change early. That is fine.
  t.ready.catch(() => undefined); t.finished.catch(() => undefined);
}

function App() {
  const [hash, setHash] = useState(location.hash.slice(1) || 'home'), [options, setOptions] = useState<Options>(), [state, setState] = useState<'checking' | 'in' | 'out'>('checking'), [error, setError] = useState(''), [trouble, setTrouble] = useState('');
  useEffect(() => { if (backend.trouble) backend.trouble.tell = setTrouble; }, []);
  const start = () => call<Options>('/options').then((o) => { setOptions(o); setState('in'); }, (e: { status: number; message: string }) => { setState('out'); if (e.status !== 401) setError(e.message); });
  useEffect(() => { void start(); let was = location.hash.slice(1) || 'home'; const h = () => { const to = location.hash.slice(1) || 'home', y = place(was, to, scrollY); was = to; turnTo(() => { flushSync(() => setHash(to)); land(y); }); }, out = () => setState('out'); addEventListener('hashchange', h); addEventListener('signed-out', out); return () => { removeEventListener('hashchange', h); removeEventListener('signed-out', out); }; }, []);
  if (state === 'checking') return backend.live ? <div dangerouslySetInnerHTML={{ __html: SHELL }} /> : <Waiting />;
  if (state === 'out' || !options) return <><SignIn onDone={() => void start()} />{error && <Problem>{error}</Problem>}</>;
  const [page = 'home', id = '', sub = ''] = hash.split('/'), spot = page === 'films' && ['stories', 'workflows', 'real', 'mine', 'clips', 'site'].includes(id) ? `${page}/${id}` : page;
  // Someone outside the studio sees only the work and who sent it.
  if (backend.live && page === 'review') return <><StageStyles /><ReviewPage key={id} packed={id} /></>;
  return <><StageStyles /><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('main')?.focus(); }}>Skip to content</a>
    <Autocomplete />{backend.live ? <LiveNav at={spot} /> : <nav className="nav" aria-label="Main"><Logo /><div className="links">{[...NAV, ...(options.personal ? [['Me', [['personal', 'My videos']]] as const] : [])].map(([group, list]) => <div key={group}><span>{group}</span>{list.map(([k, n]) => <a key={k} href={`#${k}`} aria-current={spot === k ? 'page' : undefined}>{n}</a>)}</div>)}</div><Button kind="quiet" className="out" onClick={() => void call('/logout', 'POST').finally(() => { go('home'); setState('out'); })}>Sign out</Button></nav>}{trouble && <p className="trouble" role="alert">{trouble}</p>}{backend.live && <TrialLine />}
    {backend.live && <><TopBar at={hash} /><AccountMenu at={hash} /><AskSignUp /></>}
    {backend.live && page === 'services' ? <ServicesPage /> : backend.live && page === 'answer' ? <AnswerPage key={id} packed={id} /> : backend.live && page === 'clients' && sub === 'report' ? <ReportPage id={id} /> : backend.live && page === 'clients' && id ? <AgencyClientPage key={id} id={id} /> : backend.live && (page === 'clients' || page === 'autopilot') ? <AgencyPage /> : page === 'ads' && id ? <AdPage key={id} id={id} /> : page === 'ads' || (backend.live && page === 'campaigns' && (!id || id === 'new')) ? <AdsPage /> : backend.live && page === 'video' ? <AiVideoPage bought={id === 'bought'} /> : backend.live && page === 'account' ? <AccountPage /> : page === 'autopilot' && ['new', 'blueprint'].includes(id) ? <NewRunPage key={hash} options={options} /> : page === 'autopilot' && id ? <RunPage key={id} id={id} options={options} /> : page === 'autopilot' ? <AutopilotPage options={options} /> : page === 'films' && id === 'stories' ? <StoriesPage /> : page === 'films' && id === 'real' ? <RealAdsPage key={sub} start={sub} /> : page === 'films' && id === 'site' ? <SiteAdPage /> : page === 'films' && id === 'mine' ? <MyVideoPage /> : page === 'films' && id === 'clips' ? <ClipsPage /> : page === 'films' && id === 'workflows' ? <Workflows id={sub} options={options} /> : page === 'films' && id === 'new' ? <NewFilmPage options={options} /> : page === 'films' && id ? <EditorPage key={id} id={id} options={options} /> : page === 'films' ? <FilmsPage options={options} /> : page === 'clients' && id ? <ClientPage key={id} id={id} options={options} /> : page === 'clients' ? <ClientsPage options={options} /> : page === 'solutions' ? <SolutionsPage options={options} /> : page === 'campaigns' && id && id !== 'new' ? <CampaignPage key={id} id={id} options={options} /> : page === 'campaigns' ? <CampaignsPage key={hash} options={options} fresh={id === 'new'} /> : page === 'orders' && id ? <OrderDeskPage key={id} code={id} /> : page === 'orders' ? <OrdersPage /> : page === 'calendar' ? <CalendarPage options={options} /> : page === 'results' ? <ResultsPage /> : page === 'personal' && options.personal ? <PersonalPage /> : page === 'brand' ? <BrandPage options={options} /> : page === 'connect' && !backend.live ? <ConnectPage options={options} /> : page === 'reach' ? <ReachPage /> : page === 'automations' ? <AutomationsPage key={id} id={id} options={options} /> : page === 'cards' && id ? <CardPage key={id.startsWith('new-') ? id : 'one'} id={id} options={options} /> : page === 'cards' ? <CardsPage options={options} /> : page === 'playbooks' && id ? <PlaybookPage key={id} id={id} options={options} /> : page === 'playbooks' ? <PlaybooksPage options={options} /> : page === 'shared' ? <SharedPage key={hash} packed={hash.slice(7)} options={options} /> : page === 'help' && backend.live ? <HelpPage key={hash} about={id} /> : page === 'settings' && backend.live ? <SettingsPage /> : backend.live ? <DeskPage options={options} /> : <HomePage options={options} />}</>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
