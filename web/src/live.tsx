import './zod.ts';
import { startStudio } from './local/app.ts';
import { arrive, signUp, unlock } from './trial.ts';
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
  if (g.state === 'signup') show('Start your 7 free days', 'Leave your email and phone number, and the studio opens straight away. No password.');
  else show('Your free trial has ended', 'Your work is still saved in this browser. Once you have paid, enter your email and phone below to get back in.');
  // Both sides of the house on one screen: what makes the films, and what runs the business behind them.
  const box = document.querySelector('.only')!, both = document.createElement('aside'), side = document.createElement('div');
  side.className = 'join-form'; side.append(...box.childNodes); box.classList.add('join'); box.append(both, side);
  both.innerHTML = '<p class="join-title">Make it with Filmdesk.<br>Run it with PlugMySite.</p>'
    + '<section><h2>Filmdesk</h2><p>Your videos and posts</p><ul><li>Launch films, memes and posts</li><li>Built scene by scene, with voiceover</li><li>Made in your browser</li></ul></section>'
    + '<section><h2>PlugMySite</h2><p>Your business online</p><ul><li>Websites</li><li>Payments and online booking</li><li>Business software and AI assistants</li></ul><a href="https://plugmysite.com" target="_blank" rel="noopener">See PlugMySite</a></section>';
  const add = (html: string, onsubmit: (f: HTMLFormElement, say: (m: string) => void) => void) => {
    const f = document.createElement('form'); f.innerHTML = html + '<p role="alert"></p>';
    f.onsubmit = (e) => { e.preventDefault(); const say = (m: string) => { f.querySelector('[role=alert]')!.textContent = m; }; say(''); onsubmit(f, say); };
    side.append(f);
  };
  const value = (f: HTMLFormElement, n: string) => f.elements.namedItem(n) as HTMLInputElement;
  if (g.state === 'over') { const pay = document.createElement('a'); pay.className = 'btn main'; pay.href = g.payUrl || '/#contact'; pay.textContent = g.payUrl ? 'Pay for access' : 'Ask us for access'; side.append(pay); }
  add('<label class="field"><span class="lab">Email</span><input name="email" type="email" maxlength="120" autocomplete="email" required></label><label class="field"><span class="lab">Phone number</span><input name="phone" type="tel" maxlength="30" autocomplete="tel" required></label>'
    + '<label class="ok"><input name="ok" type="checkbox" required><span>I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>, and Filmdesk (PlugMySite) may contact me by email, phone call or text. Reply STOP to stop texts.</span></label>'
    + `<button class="btn ${g.state === 'signup' ? 'main' : 'plain'}" type="submit">${g.state === 'signup' ? 'Start my 7 free days' : 'Open my studio'}</button>`
    + '<small>We keep these to run your access and contact you.</small>', (f, say) => {
    const b = f.querySelector('button')!; b.disabled = true;
    void signUp(value(f, 'email').value, value(f, 'phone').value, value(f, 'ok').checked).then((r) => {
      if (r.ok) return location.reload();
      if (r.over && g.state === 'signup') return gate({ state: 'over', payUrl: g.payUrl });
      b.disabled = false; say(r.error);
    });
  });
  if (g.state === 'over') add('<label class="field"><span class="lab">Have a code?</span><input name="code" maxlength="60" placeholder="FD-" autocomplete="off"></label><button class="btn plain" type="submit">Use this code</button>', (f, say) => void unlock(value(f, 'code').value).then(() => location.reload(), (x: Error) => say(x.message)));
}
void arrive().then((g) => (g.state === 'open' ? open() : gate(g)));
