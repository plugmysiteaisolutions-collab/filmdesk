import { createContext, useContext } from 'react';
import { includes, type Join, type Make, makeBrand, makeFilm, type OrderAsk, quote, Shop } from '../../../src/core/shop.ts';
import { pack } from '../../../src/core/pack.ts';
import { sendLead } from '../lead.ts';
import type { ShopDesk } from '../../../src/server/shop.ts';

export type Info = ReturnType<ShopDesk['info']>;
export type OrderView = ReturnType<ShopDesk['public']>;
export type Membership = ReturnType<ShopDesk['membership']>;
export type Uploads = { logo?: string; picture?: string };
/** A copy without a server, for showing the site to someone. Nothing is sent from it. */
export const SHOWING = import.meta.env.MODE === 'show';
/** getfilmdesk.com: the pages run in the browser, and requests go to the team's inbox. */
export const LIVE = import.meta.env.MODE === 'live';

async function ask<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(`/shop${path}`, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => { throw new Error('We could not reach the site. Check your connection and try again.'); });
  const data = await r.json().catch(() => ({})); if (!r.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.'); return data as T;
}
/** Where a customer's clips are shown from, and what they are, for the drawn previews. */
export const clipAssets = (make: Make) => make.clips.map((c) => ({ id: c.id, type: 'video/mp4' })) as never[];
export const clipFile = (code: string, make: Make, id: string) => { const i = make.clips.findIndex((c) => c.id === id); return i < 0 ? '' : `/shop/orders/${code}/files/own/clip${i}`; };
export async function sendClip(code: string, file: File): Promise<OrderView> {
  const r = await fetch(`/shop/orders/${encodeURIComponent(code)}/clips?name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'content-type': file.type.startsWith('video/') ? file.type : 'video/mp4' }, body: file }).catch(() => { throw new Error('The upload stopped. Check your connection and try again.'); });
  const data = await r.json().catch(() => ({})); if (!r.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.'); return data as OrderView;
}
export const dropClip = (code: string, id: string) => ask<OrderView>(`/orders/${encodeURIComponent(code)}/clips/remove`, { id });
const kept = new Map<string, OrderView>();
const local = {
  info: async (): Promise<Info> => { const { name, email, extraShape, extraOpening, packages, plans } = Shop.parse({}); return { name, email, extraShape, extraOpening, packages, plans }; },
  join: async (_: Join) => ({ ok: true, name: '' }),
  member: async (_: string): Promise<Membership> => { throw new Error('Member links work on the real site.'); },
  create: async (o: OrderAsk): Promise<OrderView> => {
    const shop = Shop.parse({}), p = shop.packages.find((x) => x.id === o.package)!, code = 'example'; kept.set(code, { code, status: 'review', created: new Date().toISOString(), make: o.make, film: makeFilm(o.make), brand: makeBrand(o.make), package: { name: p.name, includes: includes(p, o.make.formats.length, o.openings), rounds: p.rounds, days: p.days }, openings: o.openings, credits: 0, price: quote(shop, p, o.make.formats.length, o.openings).total, quoted: !p.from, note: '', requests: [], roundsLeft: p.rounds, approvedBy: '', approvedAt: '', paidAt: '', payUrl: '', board: null, videos: [], revision: '1' }); return kept.get(code)!;
  },
  order: async (code: string): Promise<OrderView> => { const o = kept.get(code); if (!o) throw new Error('Make a film first. This copy of the site does not keep orders.'); return o; },
  change: async (code: string, c: { make?: Make; text?: string }): Promise<OrderView> => { const o = await local.order(code), make = c.make ?? o.make, n = { ...o, make, film: makeFilm(make), brand: makeBrand(make), requests: [...o.requests, { at: new Date().toISOString(), text: c.text || 'Changed the words or the look' }], roundsLeft: Math.max(0, o.roundsLeft - 1) }; kept.set(code, n); return n; },
  approve: async (code: string, name: string): Promise<OrderView> => { const n = { ...(await local.order(code)), status: 'approved' as const, approvedBy: name, approvedAt: new Date().toISOString() }; kept.set(code, n); return n; },
};
const live = {
  join: (a: Join) => ask<{ ok: boolean; name: string }>('/members', a), member: (code: string) => ask<Membership>(`/members/${encodeURIComponent(code)}`),
  info: () => ask<Info>('/info'), create: (o: OrderAsk, uploads: Uploads) => ask<OrderView>('/orders', { ...o, uploads }), order: (code: string) => ask<OrderView>(`/orders/${encodeURIComponent(code)}`),
  change: (code: string, c: { make?: Make; text?: string; uploads?: Uploads }) => ask<OrderView>(`/orders/${encodeURIComponent(code)}/changes`, c), approve: (code: string, name: string, revision: string, price: number) => ask<OrderView>(`/orders/${encodeURIComponent(code)}/approve`, { name, revision, price }),
};
/** The order in words, with a link that opens the same film again. */
async function inWords(o: OrderAsk, pay: boolean) {
  const shop = Shop.parse({}), p = shop.packages.find((x) => x.id === o.package)!, first = `${p.name}, ${p.from ? 'from ' : ''}${money(p.price)}. ${pay ? 'Went to the payment page. It is paid once a payment with this reference shows up.' : 'Asked for the free storyboard first. Not paid.'}`, who = { kind: 'order', name: o.contact.name, email: o.contact.email, phone: o.contact.phone, company: o.make.name }, files = o.make.logo || o.make.picture ? 'They have a logo or screen picture ready. Ask for it by email.' : '';
  if (p.ads) return { ...who, text: [first, ...o.ads.map((id, i) => `Ad ${i + 1}: ${location.origin}/studio#films/real/${id}`), `Size: ${o.make.formats.join(', ')}. Colors: ${o.make.colors.primary}, ${o.make.colors.accent}.`, `Sells: ${o.make.what || 'not said'}`, o.make.website && `Website: ${o.make.website}`, o.make.facts[0] && `Can prove: ${o.make.facts[0]}`, o.make.claim && `Main line: ${o.make.claim}`, o.make.action && `People should: ${o.make.action}`, files, o.notes && `Notes: ${o.notes}`].filter(Boolean).join('\n').slice(0, 3700) };
  const film = makeFilm(o.make), link = `${location.origin}/#build-${await pack({ ...o.make, logo: '', picture: '' })}`;
  const text = [first, `Shapes: ${o.make.formats.join(', ')}. Openings: ${o.openings}.`, files, o.notes ? `Notes: ${o.notes}` : '', `Lines: ${film.scenes.map((s) => s.headline.replaceAll('*', '')).join(' / ')}`].filter(Boolean).join('\n').slice(0, 1900);
  return { ...who, text: link.length < 1850 ? `${text}\n\nOpen this film: ${link}` : text };
}
/** Saves the order and gives back its reference, and where to pay for it when cards can be taken. */
export async function checkout(o: OrderAsk, order: string): Promise<{ code: string; url: string }> {
  const r = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...(await inWords(o, true)), item: o.package, order }) }).catch(() => { throw new Error('We could not reach the site. Check your connection and try again.'); });
  const d = (await r.json().catch(() => ({}))) as { code?: string; url?: string; error?: string }; if (!r.ok || !d.code) throw new Error(d.error ?? 'Your order did not go through. Please try again in a minute.'); return { code: d.code, url: d.url ?? '' };
}
/** Sends the whole order as a request. The link in it opens the same film again, on this site or in the owner's studio. */
const online: typeof live = { ...local,
  create: async (o) => ({ ...(await local.create(o)), code: await sendLead(await inWords(o, false)) }),
  join: async (a) => { await sendLead({ kind: 'plan', name: a.name, email: a.email, company: a.business, text: `Plan: ${a.plan}\n${a.need || 'No note.'}` }); return { ok: true, name: a.name }; },
};
export const site: typeof live = LIVE ? online : SHOWING ? local : live;
export const InfoContext = createContext<Info>(null!);
export const useInfo = () => useContext(InfoContext);
/** The one-page copy from `npm run show` carries its pictures inside the page. */
const packed = (globalThis as { DEMO?: Record<string, string> }).DEMO;
export const demo = (id: string, file: string) => packed?.[`${id}/${file}`] ?? `${import.meta.env.BASE_URL}demo/${id}/${file}`;
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Makes a picture small enough to send, and keeps see-through logos see-through. */
export async function shrink(file: File, max = 1600): Promise<string> {
  const img = await createImageBitmap(file).catch(() => { throw new Error('We could not open that picture. Use a PNG or JPG file.'); }), k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); return file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png');
}
