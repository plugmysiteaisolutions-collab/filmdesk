import './zod.ts';
import { StoriesPage } from './pages/Stories.tsx';
import '@fontsource/outfit/600.css'; import '@fontsource/outfit/800.css'; import '@fontsource/inter/400.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/700.css'; import '@fontsource/anton/400.css'; import '@fontsource/montserrat/800.css'; import '@fontsource/caveat/700.css';
import '@fontsource/instrument-serif/400.css'; import '@fontsource/instrument-serif/400-italic.css'; import '@fontsource/jetbrains-mono/700.css'; import '@fontsource/space-grotesk/700.css'; import '@fontsource/sora/800.css'; import '@fontsource/bricolage-grotesque/800.css'; import '@fontsource/space-mono/700.css';
import './styles.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { call, go, type Options, useAction } from './api.ts';
import { Button, Field, Problem, Waiting } from './ui.tsx';
import { StageStyles } from './Preview.tsx';
import { HomePage } from './pages/Home.tsx';
import { FilmsPage, NewFilmPage } from './pages/Films.tsx';
import { EditorPage } from './pages/Editor.tsx';
import { CalendarPage } from './pages/Calendar.tsx';
import { ResultsPage } from './pages/Results.tsx';
import { BrandPage } from './pages/Brand.tsx';
import { CampaignPage, CampaignsPage } from './pages/Campaigns.tsx';
import { ClientPage, ClientsPage } from './pages/Clients.tsx';
import { AutopilotPage, NewRunPage, RunPage } from './pages/Autopilot.tsx';
import { SolutionsPage } from './pages/Solutions.tsx';
import { OrderDeskPage, OrdersPage } from './pages/Orders.tsx';
import { ConnectPage } from './pages/Connect.tsx';
import { PersonalPage } from './pages/Personal.tsx';

const NAV = [['Sell', [['home', 'Overview'], ['clients', 'Clients'], ['orders', 'Film orders'], ['solutions', 'Solutions']]], ['Market', [['autopilot', 'Autopilot'], ['campaigns', 'Campaigns'], ['films', 'Films'], ['calendar', 'Calendar'], ['results', 'Results']]], ['Set up', [['brand', 'Company'], ['connect', 'Connect']]]] as const;

function SignIn({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState(''), { busy, error, run } = useAction();
  return <main className="signin"><form onSubmit={(e) => { e.preventDefault(); void run('in', async () => { await call('/login', 'POST', { key }); onDone(); }); }}><Logo /><h1>Win, serve and grow every kind of business</h1><Field label="Access key" hint="It starts with ps_. The person who set up the studio has it."><input type="password" autoComplete="current-password" required autoFocus value={key} onChange={(e) => setKey(e.target.value)} /></Field><Problem>{error}</Problem><Button type="submit" kind="main" busy={!!busy}>Sign in</Button></form></main>;
}
const Logo = () => <span className="logo"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0b543b" /><path d="M12 9v14l11-7z" fill="#a3e635" /></svg>Plug Studio</span>;

function App() {
  const [hash, setHash] = useState(location.hash.slice(1) || 'home'), [options, setOptions] = useState<Options>(), [state, setState] = useState<'checking' | 'in' | 'out'>('checking'), [error, setError] = useState('');
  const start = () => call<Options>('/options').then((o) => { setOptions(o); setState('in'); }, (e: { status: number; message: string }) => { setState('out'); if (e.status !== 401) setError(e.message); });
  useEffect(() => { void start(); const h = () => { setHash(location.hash.slice(1) || 'home'); scrollTo(0, 0); }, out = () => setState('out'); addEventListener('hashchange', h); addEventListener('signed-out', out); return () => { removeEventListener('hashchange', h); removeEventListener('signed-out', out); }; }, []);
  if (state === 'checking') return <Waiting />;
  if (state === 'out' || !options) return <><SignIn onDone={() => void start()} />{error && <Problem>{error}</Problem>}</>;
  const [page = 'home', id = ''] = hash.split('/');
  return <><StageStyles /><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('main')?.focus(); }}>Skip to content</a>
    <nav className="nav" aria-label="Main"><Logo /><div className="links">{[...NAV, ...(options.personal ? [['Me', [['personal', 'My videos']]] as const] : [])].map(([group, list]) => <div key={group}><span>{group}</span>{list.map(([k, n]) => <a key={k} href={`#${k}`} aria-current={page === k ? 'page' : undefined}>{n}</a>)}</div>)}</div><Button kind="quiet" className="out" onClick={() => void call('/logout', 'POST').finally(() => { go('home'); setState('out'); })}>Sign out</Button></nav>
    {page === 'autopilot' && ['new', 'blueprint'].includes(id) ? <NewRunPage key={hash} options={options} /> : page === 'autopilot' && id ? <RunPage key={id} id={id} options={options} /> : page === 'autopilot' ? <AutopilotPage options={options} /> : page === 'films' && id === 'stories' ? <StoriesPage /> : page === 'films' && id === 'new' ? <NewFilmPage options={options} /> : page === 'films' && id ? <EditorPage key={id} id={id} options={options} /> : page === 'films' ? <FilmsPage options={options} /> : page === 'clients' && id ? <ClientPage key={id} id={id} options={options} /> : page === 'clients' ? <ClientsPage options={options} /> : page === 'solutions' ? <SolutionsPage options={options} /> : page === 'campaigns' && id && id !== 'new' ? <CampaignPage key={id} id={id} options={options} /> : page === 'campaigns' ? <CampaignsPage key={hash} options={options} fresh={id === 'new'} /> : page === 'orders' && id ? <OrderDeskPage key={id} code={id} /> : page === 'orders' ? <OrdersPage /> : page === 'calendar' ? <CalendarPage options={options} /> : page === 'results' ? <ResultsPage /> : page === 'personal' && options.personal ? <PersonalPage /> : page === 'brand' ? <BrandPage options={options} /> : page === 'connect' ? <ConnectPage options={options} /> : <HomePage options={options} />}</>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
