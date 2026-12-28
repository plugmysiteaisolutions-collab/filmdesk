import { useCallback, useEffect, useState } from 'react';
import type { Check } from '../../src/core/checks.ts';
import type { analyse } from '../../src/core/analysis.ts';
import type { PlanItem } from '../../src/core/draft.ts';
import type { Format } from '../../src/core/formats.ts';
import type { Brand, Film, Post, Result, Saved } from '../../src/core/schema.ts';
import type { SiteReport } from '../../src/core/sitecheck.ts';
import type { Campaign, CampaignAsk } from '../../src/core/campaign.ts';
import type { Client, Deal, GrowthPlan, pipeline, Stage } from '../../src/core/growth.ts';
import type { Area, QUESTIONS, Size, Solution } from '../../src/core/solutions.ts';
import type { Growth } from '../../src/server/growth.ts';
import type { Autopilot } from '../../src/server/autopilot.ts';
import type { Hook } from '../../src/server/hooks.ts';
import type { Blueprint } from '../../src/core/blueprint.ts';
import type { Weekly } from '../../src/core/autopilot.ts';
import type { Structure } from '../../src/core/structures.ts';
import type { Card, Template } from '../../src/core/cards.ts';
import type { Play, Playbook, Tool } from '../../src/core/playbooks.ts';
import type { Asset, Render, Studio } from '../../src/server/service.ts';

export type { Area, Campaign, CampaignAsk, Client, Deal, GrowthPlan, Size, Solution, Stage };
export type { Blueprint };
export type RunView = ReturnType<Autopilot['get']>;
export type RunsPage = { runs: RunView[]; blueprints: Saved<Blueprint>[]; weekly: ReturnType<Autopilot['weekly']>; starter: Weekly; hook: Hook | null };
export type ClientView = ReturnType<Growth['client']>;
export type Pipeline = ReturnType<typeof pipeline> & { clients: Deal[]; check: { on: boolean; link: string } };
export type { Card, Play, Playbook, Template, Tool };
export type { Asset, Brand, Check, Film, Format, PlanItem, Post, Result, Saved, Structure };
export type Reviewed = { film: Saved<Film>; checks: Check[]; score: number };
export type RenderRow = Omit<Saved<Render>, 'film' | 'brand'>;
export type CalendarPost = Saved<Post> & { link: string; clicks: number };
export type Site = Omit<SiteReport, 'text'>;
export type Home = ReturnType<Studio['home']>;
export type Analysis = ReturnType<typeof analyse> & { posts: { id: string; title: string; channel: Post['channel']; date: string; linkClicks: number; latest: Result | null }[] };
export type Options = { personal: boolean; structures: Structure[]; templates: Template[]; playbooks: Playbook[]; toolbox: Tool[]; formats: Format[]; visuals: Record<string, string>; industries: { id: string; name: string }[]; areas: Record<Area, { name: string; about: string }>; sizes: Record<Size, { name: string; about: string }>; solutions: Solution[]; questions: typeof QUESTIONS; stages: Record<Stage, string>; providers: { id: string; name: string; keyHint: string; example: string }[]; mcp: string };

/** Where the pages send their requests. On getfilmdesk.com the studio runs inside the visitor's own browser, so there is no server to call. */
export type Backend = { live: boolean; fetch: (path: string, init: RequestInit) => Promise<Response>; file: (path: string) => string; trouble?: { tell: (text: string) => void }; backup?: () => Promise<Blob>; restore?: (f: File) => Promise<void> };
export let backend: Backend = { live: false, fetch: (path, init) => fetch(`/api${path}`, init), file: (path) => `/api${path}` };
export const useBackend = (b: Backend) => { backend = b; };
export const studioName = () => (backend.live ? 'GetFilmdesk Studio' : 'Plug Studio');
/** The address of a picture, video or text file. */
export const file = (path: string) => backend.file(path);

export class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }
/** `client` reads or writes in one client's studio while another one is open. */
export async function call<T>(path: string, method = 'GET', body?: unknown, client = ''): Promise<T> {
  const raw = body instanceof Blob;
  const r = await backend.fetch(path, { method, headers: { ...(client ? { 'x-client': client } : {}), ...(body === undefined && method === 'GET' ? {} : { 'content-type': raw ? 'application/octet-stream' : 'application/json' }) }, body: raw ? body : body === undefined ? undefined : JSON.stringify(body) }).catch(() => { throw new ApiError('We could not reach the studio. Check that it is running.', 0); });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && path !== '/login') window.dispatchEvent(new Event('signed-out')); throw new ApiError(data.error ?? 'Something went wrong.', r.status); }
  return data as T;
}
export function useData<T>(path: string) {
  const [data, set] = useState<T>(), [error, setError] = useState('');
  const load = useCallback(() => call<T>(path).then((d) => { set(d); setError(''); }, (e: Error) => setError(e.message)), [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, load, set };
}
/** Runs one action at a time and keeps its error next to the button that caused it. */
export function useAction() {
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const run = async (name: string, f: () => Promise<unknown>) => { if (busy) return; setBusy(name); setError(''); try { await f(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); } };
  return { busy, error, run, setError };
}
export const go = (to: string) => { location.hash = to; };
export const CHANNELS: Record<Post['channel'], string> = { x: 'X', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', linkedin: 'LinkedIn', google: 'Google Business', website: 'Website', email: 'Email', whatsapp: 'WhatsApp', 'in-store': 'In store' };
export const day = (d: string, o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, o);
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const num = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });
export const pct = (n: number | null) => (n === null ? 'No data' : `${(n * 100).toFixed(n < 0.1 ? 1 : 0)}%`);
export const cash = (n: number | null) => (n === null ? 'No data' : n.toLocaleString(undefined, { maximumFractionDigits: n < 100 ? 2 : 0 }));
export const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const price = (i: { once: number | null; monthly: number | null; free?: boolean }) => (i.free ? 'Free setup' : [i.once !== null ? usd(i.once) : '', i.monthly !== null ? `${usd(i.monthly)} a month` : ''].filter(Boolean).join(' + ') || 'Price agreed first');
export const secs = (f: Film) => Math.round(f.scenes.reduce((n, s) => n + s.seconds, 0) * 10) / 10;
