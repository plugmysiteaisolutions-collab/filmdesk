/** Where the studio is running: on getfilmdesk.com, or inside the phone app, which carries the same pages with it. */
export const APP = import.meta.env.VITE_APP === '1';
/** The website. The app's own address is not one that anyone else can open. */
export const SITE: string = APP ? (import.meta.env.VITE_SITE ?? 'https://getfilmdesk.com') : (globalThis.location?.origin ?? '');
export const HERE = APP ? 'on this phone' : 'in this browser';
