import './zod.ts';
import { startStudio } from './local/app.ts';
import { arrive, confirmCode, signUp, unlock } from './trial.ts';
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
/** Nothing in the studio loads until the person has left an email and phone and has time left. */
function gate(g: { state: 'signup' | 'over' | 'offline'; payUrl: string }) {
  if (g.state === 'offline') return show('We could not check your access', 'Check your connection and reload this page.');
  if (g.state === 'signup') show('Your first film, today', 'Seven free days. No password: we email you a code.');
  else show('Your free trial has ended', 'Your work is still saved in this browser. Once you have paid, sign in below to get back in.');
  // Filmdesk's own front door: a film playing on one side, the two short steps on the other.
  const box = document.querySelector('.only')!, stage = document.createElement('aside'), side = document.createElement('div');
  side.className = 'door-form'; side.append(...box.childNodes); box.classList.add('door'); box.append(side, stage);
  side.insertAdjacentHTML('afterbegin', '<a class="door-name" href="/"><i></i>Filmdesk</a>');
  side.insertAdjacentHTML('beforeend', '<p><a href="https://plugmysite.com/filmdesk">Want the website, bookings and payments too? Sign up on PlugMySite</a></p>');
  stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = '<div class="door-phone"><video src="/demo/juniper/clip.mp4" poster="/demo/juniper/1.jpg" muted autoplay loop playsinline></video></div><ul><li>Pick your line of work</li><li>Change the words, watch the film change</li><li>Download it and post it</li></ul>';
  const add = (html: string, onsubmit: (f: HTMLFormElement, say: (m: string) => void) => void) => {
    const f = document.createElement('form'); f.innerHTML = html + '<p role="alert"></p>';
    f.onsubmit = (e) => { e.preventDefault(); const say = (m: string) => { f.querySelector('[role=alert]')!.textContent = m; }; say(''); onsubmit(f, say); };
    side.append(f);
  };
  const value = (f: HTMLFormElement, n: string) => f.elements.namedItem(n) as HTMLInputElement;
  if (g.state === 'over') { const pay = document.createElement('a'); pay.className = 'btn main'; pay.href = g.payUrl || '/#contact'; pay.textContent = g.payUrl ? 'Pay for access' : 'Ask us for access'; side.append(pay); }
  add('<div data-step="1"><label class="field"><span class="lab">Email</span><input name="email" type="email" maxlength="120" autocomplete="email" required></label><label class="field"><span class="lab">Phone number</span><input name="phone" type="tel" maxlength="30" autocomplete="tel" required></label>'
    + '<label class="ok"><input name="ok" type="checkbox" required><span>I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>, and Filmdesk (PlugMySite) may contact me by email, phone call or text. Reply STOP to stop texts.</span></label></div>'
    + '<div data-step="2" hidden><p class="door-sent"></p><label class="field"><span class="lab">6-number code</span><input name="pin" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label></div>'
    + '<button class="btn main" type="submit">Email me a code</button><button class="link" type="button" hidden>Send a new code</button>', (f, say) => {
    const b = f.querySelector<HTMLButtonElement>('button[type=submit]')!, again = f.querySelector<HTMLButtonElement>('button[type=button]')!, one = f.querySelector<HTMLElement>('[data-step="1"]')!, two = f.querySelector<HTMLElement>('[data-step="2"]')!;
    const email = value(f, 'email').value, phone = value(f, 'phone').value, waiting = !two.hidden;
    again.onclick = () => { two.hidden = true; again.hidden = true; one.hidden = false; value(f, 'pin').required = false; value(f, 'pin').value = ''; b.textContent = 'Email me a code'; say(''); };
    b.disabled = true;
    void (waiting ? confirmCode(email, phone, value(f, 'pin').value) : signUp(email, phone, value(f, 'ok').checked)).then((r) => {
      if (r.ok && waiting) return location.reload();
      b.disabled = false;
      if (r.ok) { one.hidden = true; two.hidden = false; again.hidden = false; f.querySelector('.door-sent')!.textContent = `We emailed a code to ${email}. It works for 10 minutes; check spam too.`; value(f, 'pin').required = true; value(f, 'pin').focus(); b.textContent = 'Open my studio'; return; }
      if (r.over && g.state === 'signup') return gate({ state: 'over', payUrl: g.payUrl });
      say(r.error);
    });
  });
  if (g.state === 'over') add('<label class="field"><span class="lab">Have a code?</span><input name="code" maxlength="60" placeholder="FD-" autocomplete="off"></label><button class="btn plain" type="submit">Use this code</button>', (f, say) => void unlock(value(f, 'code').value).then(() => location.reload(), (x: Error) => say(x.message)));
}
void arrive().then((g) => (g.state === 'open' ? open() : gate(g)));
