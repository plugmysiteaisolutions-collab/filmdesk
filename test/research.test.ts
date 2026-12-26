import { describe, expect, it } from 'vitest';
import { makeCode } from '../src/site/access.ts';
import { items, research } from '../src/site/research.ts';

const env = { ACCESS_SECRET: 'x'.repeat(32), MONID_API_KEY: 'test-key' }, code = makeCode(5, env.ACCESS_SECRET);
const found = { data: { videos: [{ title: 'Latte art', url: 'https://example.com/a', playCount: '1200' }, { title: 'Bad link', url: 'javascript:alert(1)' }] } };
const send = (async () => new Response(JSON.stringify({ status: 'COMPLETED', output: found }))) as typeof fetch;
const write = async () => 'Five ideas';

describe('research', () => {
  it('is for paid people only, and the lab for the team', async () => {
    expect((await research({ action: 'search', query: 'coffee' }, env, send, write)).status).toBe(402);
    expect((await research({ action: 'lab', prompt: 'hi', code }, env, send, write)).status).toBe(403);
  });
  it('calls only a free endpoint and returns safe links', async () => {
    let sent = '';
    const r = await research({ action: 'search', platform: 'youtube', query: 'coffee', code }, env, (async (_: unknown, init?: RequestInit) => { sent = String(init?.body); return send(''); }) as typeof fetch, write);
    expect(JSON.parse(sent).endpoint).toBe('/free/youtube/search');
    expect(r.body).toEqual({ items: items(found), ideas: 'Five ideas' });
    expect(items(found).map((x) => x.url)).toEqual(['https://example.com/a', '']);
    expect(items(found)[0]!.views).toBe(1200);
  });
  it('stays off without a key', async () => expect((await research({ action: 'search', query: 'coffee', code }, { ACCESS_SECRET: env.ACCESS_SECRET }, send, write)).status).toBe(503));
});
