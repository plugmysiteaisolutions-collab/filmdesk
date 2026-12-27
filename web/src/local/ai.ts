import type { SiteReport } from '../../../src/core/sitecheck.ts';

/** Stands in for the AI writer, the website reader and the webhooks on the live site. The built-in templates write everything there, so nobody is billed for tokens. */
export class AiError extends Error {}
const off = (): never => { throw new AiError('AI writing is not part of the free studio. Use the built-in drafts, or ask us to write it with you.'); };
export const writeFilm = off, writePlan = off, writeCampaign = off, writeAd = off, reviseScene = off, brandFromSite = off, explainResults = off, languageModel = off, metered = off;
export const PROVIDERS: never[] = [];
export const envChoice = () => null;

export async function checkSite(url: string): Promise<SiteReport> {
  const r = await fetch(`/api/site?url=${encodeURIComponent(url)}`).catch(() => null), d = await r?.json().catch(() => null) as (SiteReport & { error?: string }) | null;
  if (!r?.ok || !d) throw new Error(d?.error ?? 'We could not read that site. You can fill in the details yourself.'); return d;
}
export const readSite = off;
export async function fetchPicture(url: string): Promise<Uint8Array> {
  const r = await fetch(`/api/site-picture?url=${encodeURIComponent(url)}`).catch(() => null); if (r?.ok) return new Uint8Array(await r.arrayBuffer());
  throw new Error(((await r?.json().catch(() => null)) as { error?: string } | null)?.error ?? 'We could not load that picture.');
}
export class Hooks { get() { return null; } save() { return null; } link() { return ''; } opens() { return false; } async send() {} }

/** Customers' clips are only taken where there is a server. */
export const videoSeconds = async (_: string) => 0;
