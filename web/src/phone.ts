import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { SITE } from './where.ts';

/**
 * What a browser does by itself and a phone app does not: reach the website, save files, share them and open links.
 * The pages stay the same. This is loaded before them, in the app only.
 */
const outside = (url: string) => void Browser.open({ url }).catch((e) => console.error(e));

// The studio's pages are in the app. Its few server functions are on the website.
const ask = window.fetch.bind(window);
window.fetch = async (to, init) => {
  const r = await ask(typeof to === 'string' && to.startsWith('/api/') ? SITE + to : to, init);
  // On an iPhone the app hands over its own films and sounds without a status, which reads as a failure. The file itself is there.
  if (r.status || r.type === 'opaque' || r.type === 'error') return r;
  const file = await r.blob(); return file.size ? new Response(file, { status: 200, headers: { 'content-type': file.type } }) : r;
};

/** Files cross to the phone as text, a piece at a time, so a long video does not fill the memory. The size divides by 3, so pieces join cleanly. */
const PIECE = 3 * 256 * 1024;
const base64 = (b: Blob) => new Promise<string>((ok, fail) => { const r = new FileReader(); r.onload = () => ok((r.result as string).split(',')[1] ?? ''); r.onerror = () => fail(r.error); r.readAsDataURL(b); });
export async function put(b: Blob, path: string, directory: Directory): Promise<string> {
  const { uri } = await Filesystem.writeFile({ path, directory, data: await base64(b.slice(0, PIECE)), recursive: true });
  for (let at = PIECE; at < b.size; at += PIECE) await Filesystem.appendFile({ path, directory, data: await base64(b.slice(at, at + PIECE)) });
  return uri;
}
const clean = (name: string) => name.replace(/[^\w.() -]+/g, '-').replace(/^\.+/, '').slice(-100) || 'file';
const KEEP = 'share';
const forShare = async (b: Blob, name: string) => put(b, `${KEEP}/${clean(name)}`, Directory.Cache);
// Copies made for sharing are only needed until the next start.
void Filesystem.rmdir({ path: KEEP, directory: Directory.Cache, recursive: true }).catch(() => { /* Nothing was shared last time. */ });

function say(text: string) {
  document.querySelector('.saved-note')?.remove();
  const p = document.createElement('p'); p.className = 'saved-note'; p.setAttribute('role', 'status'); p.textContent = text; document.body.append(p); setTimeout(() => p.remove(), 5000);
}
const stopped = (e: unknown) => /cancel/i.test((e as Error)?.message ?? '');

/** Keeps a file on the phone. Android gets it in Movies, Pictures or Documents. An iPhone asks where: Photos, Files or another app. */
async function save(url: string, name: string) {
  const b = await (await ask(url)).blob();
  if (Capacitor.getPlatform() === 'android') {
    const folder = b.type.startsWith('video/') ? 'Movies' : b.type.startsWith('image/') ? 'Pictures' : 'Documents', [, stem, ext = ''] = /^(.*?)(\.\w+)?$/.exec(clean(name))!;
    // The time keeps an earlier file with the same name.
    try { await put(b, `${folder}/GetFilmdesk/${stem}-${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}${ext}`, Directory.ExternalStorage); return say(`Saved in ${folder}, GetFilmdesk`); } catch (e) { console.error(e); }
  }
  await Share.share({ files: [await forShare(b, name)] });
}
const saving = (a: HTMLAnchorElement) => { if (!a.hasAttribute('download') || !/^(blob|data):/.test(a.href)) return false; const { href, download } = a; void save(href, download || 'file').catch((e) => { if (!stopped(e)) { console.error(e); say('It could not be saved. Check that your phone has room and try again.'); } }); return true; };
// Pages save by pressing a link they made and never showed, which a listener on the page would miss.
const press = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function () { if (!saving(this)) press.call(this); };
addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.('a'); if (!a) return; const to = a.getAttribute('href') ?? '';
  if (saving(a)) return e.preventDefault();
  if (to === '/') { e.preventDefault(); location.hash = 'home'; } else if (/^\/(?!\/)/.test(to)) { e.preventDefault(); outside(SITE + to); } else if (/^https?:/.test(to)) { e.preventDefault(); outside(to); }
}, true);
window.open = (to) => { const url = String(to ?? ''); if (/^https?:/.test(url)) outside(url); return null; };

const share = async (d?: ShareData) => {
  const files = await Promise.all((d?.files ?? []).map((f) => forShare(f, f.name)));
  await Share.share({ ...(d?.title ? { title: d.title } : {}), ...(d?.text ? { text: d.text } : {}), ...(d?.url ? { url: d.url } : {}), ...(files.length ? { files } : {}) }).catch((e) => { throw stopped(e) ? new DOMException('Not shared', 'AbortError') : e; });
};
if (Capacitor.isNativePlatform()) { Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true }); Object.defineProperty(navigator, 'share', { value: share, configurable: true }); }

// The back button on Android goes back a page, and leaves from the first one.
void App.addListener('backButton', ({ canGoBack }) => { if (canGoBack && !/^#?(home)?$/.test(location.hash)) history.back(); else void App.minimizeApp(); });
document.documentElement.classList.add('phone');
