/**
 * Whose work is open: your own, or one client's. Every client has a studio of their own in this browser, so one client's logo, words
 * and pictures never turn up in another's. Changing over reloads the page, which leaves nothing behind in memory.
 */
export const HOME = 'mine', CLIENT = /^c-[a-z0-9-]{8,60}$/;
const KEY = 'filmdesk.client';
const read = () => { try { const x = localStorage.getItem(KEY) ?? ''; return CLIENT.test(x) ? x : HOME; } catch { return HOME; } };
export const HERE: string = typeof localStorage === 'undefined' ? HOME : read();
export const studioOf = (client: string) => `c-${client}`;
export const clientHere = HERE === HOME ? '' : HERE.slice(2);
/** The name something is remembered under, apart for each client. */
export const apart = (key: string) => (HERE === HOME ? key : `${key}@${HERE}`);
export function openStudio(client: string, to = 'home', bring: Record<string, string> = {}) {
  try { if (client) localStorage.setItem(KEY, studioOf(client)); else localStorage.removeItem(KEY); sessionStorage.clear(); for (const [k, v] of Object.entries(bring)) sessionStorage.setItem(k, v); } catch { return; }
  history.replaceState(null, '', `${location.pathname}${location.search}#${to}`); location.reload();
}
