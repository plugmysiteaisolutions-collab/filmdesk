import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import handler from '../src/site/api.ts';

const ask = async (method: string, url: string, headers: Record<string, string>) => {
  const req = Object.assign(Readable.from([]), { method, url, headers: { host: 'getfilmdesk.com', ...headers } }), set: Record<string, string> = {}; let body = '';
  const res = { statusCode: 200, setHeader: (k: string, v: string) => { set[k.toLowerCase()] = v; }, end: (b?: string) => { body = b ?? ''; } };
  await handler(req as never, res as never); return { status: res.statusCode, set, body };
};
describe('the phone apps', () => {
  it('may ask the website for things', async () => {
    for (const origin of ['https://localhost', 'capacitor://localhost']) {
      const first = await ask('OPTIONS', '/api/unlock', { origin }), plan = await ask('GET', '/api/plan', { origin });
      expect([first.status, first.set['access-control-allow-origin'], first.set['access-control-allow-headers']]).toEqual([204, origin, 'content-type']);
      expect([plan.status, plan.set['access-control-allow-origin']]).toEqual([200, origin]);
      expect((await ask('GET', '/api/site', { origin })).status).toBe(400);
    }
  });
  it('does not open the door to other websites', async () => {
    for (const origin of ['https://example.com', 'http://localhost', 'https://localhost.example.com', 'null']) {
      const r = await ask('GET', '/api/site', { origin }); expect([r.status, r.set['access-control-allow-origin']]).toEqual([403, undefined]);
    }
  });
});
