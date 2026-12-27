import { expect, it, vi } from 'vitest';
import { buy } from '../src/site/api.ts';
import { receipt, SOLD } from '../src/site/checkout.ts';
import { includes, PACKAGES } from '../src/core/shop.ts';
import { head } from '../scripts/pages.ts';
import { readFileSync } from 'node:fs';

const env = { STUDIO_SIGNIN_URL: 'https://plugmysite.com', ACCESS_SECRET: 'a'.repeat(32) }, who = { kind: 'order', name: 'Sam', email: 'sam@example.com', text: 'Short, $149.' };
const net = (page: unknown, status = 200) => vi.fn(async (u: unknown, _?: RequestInit) => (String(u).includes('/api/contact') ? Response.json({ ok: true }) : Response.json(page as object, { status })));
const ok = 'https://checkout.stripe.com/c/pay/cs_live_x';

it('saves the order first, then opens the payment page for the film that was chosen', async () => {
  const send = net({ url: ok }), r = await buy({ ...who, item: 'short', price: 1 }, env, send as never); expect(r.status).toBe(200); expect(r.body).toMatchObject({ url: ok, code: expect.stringMatching(/^FD-[0-9A-F]{6}$/) });
  expect(String(send.mock.calls[0]![0])).toContain('/api/contact'); const [to, ask] = send.mock.calls[1]!; expect(String(to)).toBe('https://plugmysite.com/api/filmdesk/checkout'); expect(JSON.parse(String(ask!.body))).toEqual({ item: 'short', code: (r.body as { code: string }).code, email: who.email, name: who.name, back: 'https://getfilmdesk.com' });
});
it('does not write to the inbox again when someone tries to pay a second time', async () => { const send = net({ url: ok }); expect((await buy({ ...who, item: 'launch', order: 'FD-ABC123' }, env, send as never)).body).toEqual({ code: 'FD-ABC123', url: ok }); expect(send).toHaveBeenCalledTimes(1); });
it('keeps the order when cards cannot be taken, and never sends anyone to another site', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const send of [net({ error: 'off' }, 503), net({ url: 'https://evil.example/pay' }), net({ url: 'javascript:alert(1)' }), net({})]) expect(await buy({ ...who, item: 'short' }, env, send as never)).toMatchObject({ status: 200, body: { url: '' } });
  expect((await buy({ ...who, item: 'short' }, {}, net({ url: ok }) as never)).body).toMatchObject({ url: '' });
});
it('sells only films with a fixed price', async () => { expect(SOLD).toEqual(['ad', 'short', 'launch', 'campaign']); for (const item of ['custom', 'free', undefined]) expect((await buy({ ...who, item }, env, net({ url: ok }) as never)).status).toBe(400); });
it('says paid only when PlugMySite says so', async () => {
  const session = 'cs_live_abcdefghijkl'; expect(await receipt(session, env, net({ paid: true, item: 'short', code: 'FD-ABC123', amount: 14900 }) as never)).toEqual({ paid: true, item: 'short', code: 'FD-ABC123', amount: 14900 });
  expect(await receipt(session, env, net({ paid: 'yes' }) as never)).toMatchObject({ paid: false }); const never = net({ paid: true }); expect(await receipt('made up', env, never as never)).toMatchObject({ paid: false }); expect(never).not.toHaveBeenCalled(); vi.spyOn(console, 'error').mockImplementation(() => {}); expect(await receipt(session, env, net({}, 500) as never)).toBeNull();
});
it('includes everything in the price', () => { for (const p of PACKAGES) expect(includes(p).join(' ')).not.toMatch(/extra|\+\$/i); });
it('says what the business deal is: two videos, and three months in the studio without our mark', () => { const p = PACKAGES.find((x) => x.id === 'short')!, said = includes(p).join('. '); expect(p.price).toBe(149); expect(said).toContain('2 videos from our collection'); expect(said).toContain('Three months in the studio, with every template, slide design, effect and caption style'); expect(said).toContain('No GetFilmdesk mark'); expect(said).toContain('your $149 counts toward it'); expect(includes(PACKAGES.find((x) => x.id === 'ad')!).join('. ')).toContain('Two weeks in the studio, with every template, slide design, effect and caption style'); });
it('counts visits on every page without what comes after # or ?', () => {
  expect(head('/about', 'About')).toContain('/count.js'); const run = new Function('location', 'window', 'document', readFileSync('web/public/count.js', 'utf8')), win = {} as { vaq?: IArguments[] }, added: { src: string }[] = [], doc = { createElement: () => ({}), head: { appendChild: (s: { src: string }) => added.push(s) } };
  run({ hostname: 'localhost' }, win, doc); expect(added).toHaveLength(0); run({ hostname: 'getfilmdesk.com' }, win, doc); expect(added[0]!.src).toBe('/_vercel/insights/script.js');
  const [name, clean] = [...win.vaq![0]!] as [string, (e: object) => object]; expect(name).toBe('beforeSend'); expect(clean({ type: 'pageview', url: 'https://getfilmdesk.com/?paid=cs_live_1#build-abc' })).toEqual({ type: 'pageview', url: 'https://getfilmdesk.com/' });
});
