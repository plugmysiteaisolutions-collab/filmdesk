import './zod.ts';
import { startStudio } from './local/app.ts';
import { arrive, unlock } from './trial.ts';
import '@fontsource/outfit/600.css'; import '@fontsource/outfit/800.css'; import '@fontsource/inter/400.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/700.css'; import '@fontsource/anton/400.css'; import '@fontsource/montserrat/800.css'; import '@fontsource/caveat/700.css';
import '@fontsource/instrument-serif/400.css'; import '@fontsource/instrument-serif/400-italic.css'; import '@fontsource/jetbrains-mono/700.css'; import '@fontsource/space-grotesk/700.css'; import '@fontsource/sora/800.css'; import '@fontsource/bricolage-grotesque/800.css'; import '@fontsource/space-mono/700.css';
import './styles.css';
import './live.css';

document.documentElement.classList.add('fd');
const show = (title: string, text: string) => { document.getElementById('root')!.innerHTML = `<main class="only"><h1>${title}</h1><p>${text}</p></main>`; };
const open = (take = false): Promise<void> => startStudio(take).then(async (ok) => {
  if (ok) { await import('./main.tsx'); return; }
  show('Your studio is open in another tab', 'Use it here, and the other tab will step aside. Your saved work comes with you.');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn main'; b.textContent = 'Use it here'; b.onclick = () => { b.disabled = true; void open(true); }; document.querySelector('.only')!.append(b);
}, (e) => { console.error(e); show('The studio could not start', 'Use a recent version of Chrome, Edge, Safari or Firefox, and reload this page.'); });
/** Nothing in the studio loads until the person is signed in and has time left. */
function gate(g: Exclude<Awaited<ReturnType<typeof arrive>>, { state: 'open' }>) {
  const a = (href: string, text: string, kind = 'btn main') => { const x = document.createElement('a'); x.className = kind; x.href = href; x.textContent = text; return x; };
  if (g.state === 'offline') return show('We could not check your account', 'Check your connection and reload this page.');
  if (g.state === 'signin') show('Sign in to use the studio', 'Make a free account with your name and phone number, and the studio is yours for 7 days.');
  else show('Your free trial has ended', 'Your work is still saved in this browser. Pay or ask us for access, then sign in again.');
  const box = document.querySelector('.only')!, acts = document.createElement('div'); acts.className = 'acts'; box.append(acts);
  if (g.state === 'signin') { acts.append(a(g.signin, 'Sign up or sign in'), a('/', 'See what it does', 'btn plain')); return; }
  acts.append(g.payUrl ? a(g.payUrl, 'Pay for access') : a('/#contact', 'Ask us for access'), a(g.signin, 'I have paid, sign in again', 'btn plain'));
  const f = document.createElement('form'); f.className = 'inline'; f.innerHTML = '<label class="field"><span class="lab">Have a code?</span><input name="code" maxlength="60" placeholder="FD-" autocomplete="off"></label><button class="btn plain" type="submit">Use this code</button><p role="alert"></p>';
  f.onsubmit = (e) => { e.preventDefault(); void unlock((f.elements.namedItem('code') as HTMLInputElement).value).then(() => location.reload(), (x: Error) => { f.querySelector('p')!.textContent = x.message; }); };
  box.append(f);
}
void arrive().then((g) => (g.state === 'open' ? open() : gate(g)));
