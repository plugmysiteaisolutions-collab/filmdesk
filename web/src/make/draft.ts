import type { Make } from '../../../src/core/shop.ts';
import { THEMES } from '../../../src/core/shop.ts';
import type { Uploads } from './api.ts';

/** What the customer has filled in so far. It stays on this device until they send it. */
export type Draft = { make: Make; uploads: Uploads; pack: string; openings: number; budget: number; contact: { name: string; email: string; phone: string }; notes: string; /** Finished ads from the collection, for a package made of those. */ ads?: string[]; /** The reference of an order that is sent but not paid. */ order?: string; /** A member's private code. */ member: string };
export const blank = (): Draft => ({ make: { story: 'local', opening: 0, length: 'full', name: '', what: '', website: '', facts: [], claim: '', action: '', closing: '', colors: THEMES[0]!.colors, font: 'outfit', formats: ['reel'], edits: {}, logo: '', picture: '', clips: [] }, uploads: {}, pack: '', openings: 1, budget: 500, contact: { name: '', email: '', phone: '' }, notes: '', member: '' });
const KEY = 'film-draft'; let memory: Draft | null = null;
export function readDraft(): Draft { if (memory) return memory; try { const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Draft | null; if (d?.make) return (memory = { ...blank(), ...d, make: { ...blank().make, ...d.make } }); } catch { /* Private windows may refuse storage. The draft then lives until the page closes. */ } return blank(); }
export function keepDraft(d: Draft) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { try { localStorage.setItem(KEY, JSON.stringify({ ...d, uploads: {}, make: { ...d.make, logo: '', picture: '' } })); } catch { /* As above. */ } } }
export function dropDraft() { const { member } = readDraft(); memory = null; try { localStorage.removeItem(KEY); } catch { /* As above. */ } if (member) keepDraft({ ...blank(), member }); }
/** Starts from what they typed on the front page, and keeps anything they filled in before. A new story brings its own lines. */
/** Opens this ad in the studio next, even when signing in comes first and returns to the start page. */
export function openNext(ad: string) { sessionStorage.setItem('ad', ad); sessionStorage.setItem('ad-next', '1'); }
export function startFrom(m: Partial<Make>, pack: string, budget: number) { const d = readDraft(), other = m.story !== undefined && m.story !== d.make.story; keepDraft({ ...d, budget, pack: pack || d.pack, make: { ...d.make, ...(other || !d.make.name ? { ...m, opening: 0, edits: {} } : {}), name: m.name || d.make.name } }); }
