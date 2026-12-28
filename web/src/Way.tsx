import { useEffect, useState } from 'react';
import { backend } from './api.ts';

const LISTS: Record<string, string> = { cards: 'Posts and memes', films: 'Films', playbooks: 'Playbooks', automations: 'Automations', autopilot: 'Autopilot', ads: 'Ad campaigns', campaigns: 'Campaigns', clients: 'Clients', orders: 'Film orders' };
/** The films/… addresses that are places in the menu and not somebody's film. */
const PLACES = ['stories', 'workflows', 'real', 'mine', 'clips', 'site'];
/** The page one step up from this one, or nothing on the start page. */
export function above(hash: string): { to: string; name: string } | null {
  const [page = 'home', id = '', sub = ''] = hash.split('/');
  if (page === 'home' || !page) return null;
  if (page === 'films' && id === 'workflows' && sub) return { to: 'films/workflows', name: 'Workflows' };
  if (id && LISTS[page] && !(page === 'films' && PLACES.includes(id))) return { to: page, name: LISTS[page] };
  return { to: 'home', name: 'Start' };
}

/** The bar at the top of every studio page. The way back is always in the same corner. */
export function TopBar({ at }: { at: string }) {
  const up = above(at), [moved, setMoved] = useState(false);
  useEffect(() => { const h = () => setMoved(scrollY > 8); h(); addEventListener('scroll', h, { passive: true }); return () => removeEventListener('scroll', h); }, []);
  return <div className={`topbar${moved ? ' moved' : ''}`}>{up && <a className="back" href={`#${up.to}`}><span aria-hidden="true">←</span>{up.name}</a>}</div>;
}

const spots = new Map<string, number>();
/** Keeps the place in a long list, so coming back from one item lands where the person left. */
export function place(from: string, to: string, y: number) { spots.set(from, y); return above(from)?.to === to ? spots.get(to) ?? 0 : 0; }
/** Lists load after the page changes, so this waits a moment for the page to be long enough. */
export function land(y: number) {
  scrollTo(0, y); if (!y) return;
  const end = Date.now() + 900, again = () => { if (Math.abs(scrollY - y) < 2 || Date.now() > end) return; scrollTo(0, y); requestAnimationFrame(again); }; requestAnimationFrame(again);
}
if (backend.live && typeof history !== 'undefined') history.scrollRestoration = 'manual';
