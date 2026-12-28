import { arrivePaid } from './ticket.ts';
import './zod.ts';
import { startStudio } from './local/app.ts';
import { access, arrive, confirmCode, leaving, signInPaid, unlock } from './trial.ts';
import { SHELL } from './shell.ts';
import '@fontsource/outfit/600.css'; import '@fontsource/outfit/800.css'; import '@fontsource/inter/400.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/700.css'; import '@fontsource/anton/400.css'; import '@fontsource/montserrat/800.css'; import '@fontsource/caveat/700.css';
import '@fontsource/instrument-serif/400.css'; import '@fontsource/instrument-serif/400-italic.css'; import '@fontsource/jetbrains-mono/700.css'; import '@fontsource/space-grotesk/700.css'; import '@fontsource/sora/800.css'; import '@fontsource/bricolage-grotesque/800.css'; import '@fontsource/space-mono/700.css';
import '@fontsource-variable/geist';
import './styles.css';
import './live.css';
import './studio.css';

document.documentElement.classList.add('fd');
const show = (title: string, text: string) => { document.getElementById('root')!.innerHTML = `<main class="only"><h1>${title}</h1><p>${text}</p></main>`; };
const open = (take = false): Promise<void> => startStudio(take).then(async (ok) => {
  if (ok) { await import('./main.tsx'); return; }
  show('Your studio is open in another tab', 'Use it here, and the other tab will step aside. Your saved work comes with you.');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn main'; b.textContent = 'Use it here'; b.onclick = () => { b.disabled = true; void open(true); }; document.querySelector('.only')!.append(b);
}, (e) => { console.error(e); show('The studio could not start', 'Use a recent version of Chrome, Edge, Safari or Firefox, and reload this page.'); });
/** Shown when the trial is over, or to someone who paid for a video and signs in with that email. */
function gate(g: { state: 'bought' | 'over' | 'offline'; payUrl: string }) {
  if (g.state === 'offline') return show('We could not check your access', 'Check your connection and reload this page.');
  if (g.state === 'bought') show('Welcome back', 'Use the email you paid with, and we send you a code.');
  else show('Your free trial has ended', 'Your work is still saved in this browser. Once you have paid, sign in to get back in.');
  // The front door: a film playing on one side, one way in on the other.
  const box = document.querySelector('.only')!, stage = document.createElement('aside'), side = document.createElement('div');
  side.className = 'door-form'; side.append(...box.childNodes); box.classList.add('door'); box.append(side, stage);
  side.insertAdjacentHTML('afterbegin', '<a class="door-name" href="/"><i></i>GetFilmdesk <span>× PlugMySite</span></a>');
  stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = '<div class="door-phone"><video src="/demo/juniper/clip.mp4" poster="/demo/juniper/1.jpg" muted autoplay loop playsinline></video></div><ul><li>Pick your line of work</li><li>Change the words, watch the film change</li><li>Download it and post it</li></ul>';
  const add = (html: string, onsubmit: (f: HTMLFormElement, say: (m: string) => void) => void) => {
    const f = document.createElement('form'); f.innerHTML = html + '<p role="alert"></p>';
    f.onsubmit = (e) => { e.preventDefault(); const say = (m: string) => { f.querySelector('[role=alert]')!.textContent = m; }; say(''); onsubmit(f, say); };
    side.append(f);
  };
  const value = (f: HTMLFormElement, n: string) => f.elements.namedItem(n) as HTMLInputElement;
  if (g.state === 'over') { const pay = document.createElement('a'); pay.className = 'btn main'; pay.href = g.payUrl || '/#contact'; pay.textContent = g.payUrl ? 'Pay for access' : 'Ask us for access'; side.append(pay); }
  if (g.state !== 'bought') side.insertAdjacentHTML('beforeend', `<a class="btn plain" href="https://plugmysite.com/filmdesk">Sign in or create account</a>`); side.querySelector<HTMLElement>('a[href$="/filmdesk"]')?.addEventListener('click', leaving);
  const bought = document.createElement('details'); bought.className = 'door-paid'; bought.open = g.state === 'bought'; bought.innerHTML = '<summary>Bought a video or the Business pack?</summary>';
  add('<label class="field"><span class="lab">The email you paid with</span><input name="email" type="email" required maxlength="120" autocomplete="email"></label><label class="field" hidden><span class="lab">The 6 numbers we sent you</span><input name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label><button class="btn plain" type="submit">Email me a code</button>', (f, say) => {
    const code = value(f, 'code'), email = value(f, 'email'), btn = f.querySelector('button')!, asked = !code.closest('label')!.hidden; btn.disabled = true;
    void (asked ? confirmCode(email.value, '', code.value) : signInPaid(email.value)).then((r) => { btn.disabled = false; if (!r.ok) return say(r.error); if (asked) { history.replaceState(null, '', '/studio'); location.reload(); return; } email.readOnly = true; code.closest('label')!.hidden = false; code.required = true; code.focus(); btn.textContent = 'Open my studio'; });
  });
  bought.append(side.lastElementChild!); side.append(bought);
  if (g.state === 'over') add('<label class="field"><span class="lab">Have a code?</span><input name="code" maxlength="60" placeholder="FD-" autocomplete="off"></label><button class="btn plain" type="submit">Use this code</button>', (f, say) => void unlock(value(f, 'code').value).then(() => location.reload(), (x: Error) => say(x.message)));
}
arrivePaid();
// Someone who paid without an account comes in with a code. The menu's place is held for everyone else while the studio gets ready, so opening it does not flash an empty page.
const bought = () => location.hash === '#bought' && access().again;
if (!bought()) document.getElementById('root')!.innerHTML = SHELL;
void arrive().then((g) => {
  if (g.state !== 'open') return gate(g);
  if (bought()) return gate({ state: 'bought', payUrl: '' });
  // Signing in comes back to the start page. Someone who typed their website before that goes on to their ad, and someone who picked a film goes on to that film.
  if (sessionStorage.getItem('site') && /^#?(home)?$/.test(location.hash)) location.replace('#films/site');
  else if (sessionStorage.getItem('ad-next') && /^#?(home)?$/.test(location.hash)) location.replace('#films/real');
  return open();
});
