import './zod.ts';
import { startStudio } from './local/app.ts';
import './live.css';

document.documentElement.classList.add('fd');
startStudio().then((ok) => { if (ok) return import('./main.tsx'); document.getElementById('root')!.innerHTML = '<main class="only"><h1>Your studio is open in another tab</h1><p>Go back to that tab, or close it and reload this page.</p></main>'; return undefined; }, (e) => { console.error(e); document.getElementById('root')!.innerHTML = '<main class="only"><h1>The studio could not start</h1><p>Use a recent version of Chrome, Edge, Safari or Firefox, and reload this page.</p></main>'; });
