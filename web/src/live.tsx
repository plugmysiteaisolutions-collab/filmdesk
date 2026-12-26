import './zod.ts';
import { startStudio } from './local/app.ts';
import './live.css';

document.documentElement.classList.add('fd');
const show = (title: string, text: string) => { document.getElementById('root')!.innerHTML = `<main class="only"><h1>${title}</h1><p>${text}</p></main>`; };
const open = (take = false): Promise<void> => startStudio(take).then(async (ok) => {
  if (ok) { await import('./main.tsx'); return; }
  show('Your studio is open in another tab', 'Use it here, and the other tab will step aside. Your saved work comes with you.');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn main'; b.textContent = 'Use it here'; b.onclick = () => { b.disabled = true; void open(true); }; document.querySelector('.only')!.append(b);
}, (e) => { console.error(e); show('The studio could not start', 'Use a recent version of Chrome, Edge, Safari or Firefox, and reload this page.'); });
void open();
