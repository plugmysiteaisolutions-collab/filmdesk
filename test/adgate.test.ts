import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const box = new Map<string, string>(), DAY = 864e5, plan = vi.fn<() => Promise<Response>>();
beforeEach(() => { vi.resetModules(); box.clear(); vi.useFakeTimers({ now: new Date('2027-01-01') }); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }); plan.mockImplementation(async () => new Response(JSON.stringify({ price: '', payUrl: '', ad: { price: '$49', url: '' } }))); vi.stubGlobal('fetch', plan); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const load = () => import('../web/src/ticket.ts');

describe('one payment, one website', () => {
  it('is locked until it is paid for, and for every other website after', async () => {
    const t = await load(); await expect(t.needAd('https://a.com')).rejects.toThrow(/One payment makes one website/);
    t.keepTicket('AD-1'); expect(await t.adGate('https://a.com')).toBe('locked'); t.spent('https://www.a.com/shop'); await t.needAd('a.com'); expect(await t.adGate('https://b.com')).toBe('locked');
  });
  it('gives nothing away when the price cannot be checked', async () => { const t = await load(); plan.mockImplementation(async () => { throw new Error('offline'); }); expect(await t.adGate('https://a.com')).toBe('unknown'); await expect(t.needAd('https://a.com')).rejects.toThrow(/could not check/); await expect(t.needAd('')).rejects.toThrow(); });
  it('ends after two weeks, and trying again does not make it longer', async () => {
    const t = await load(); t.keepTicket('AD-1'); const end = t.spent('a.com'); vi.setSystemTime(Date.now() + 10 * DAY); expect(t.spent('a.com')).toBe(end); vi.setSystemTime(Date.now() + 5 * DAY); expect(t.covered('a.com')).toBe(false); expect(t.ticketFor('a.com')).toBe('');
    t.keepTicket('AD-1'); expect(t.spent('a.com')).toBe(end); expect(t.covered('a.com')).toBe(false); t.keepTicket('AD-2'); expect(t.spent('a.com')).toBeGreaterThan(end); expect(t.covered('a.com')).toBe(true);
  });
});
