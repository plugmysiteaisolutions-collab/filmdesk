import { describe, expect, it } from 'vitest';
import { makeCode } from '../src/site/access.ts';
import { items, read, research } from '../src/site/research.ts';

const env = { ACCESS_SECRET: 'x'.repeat(32), MONID_API_KEY: 'test-key' }, code = makeCode(5, env.ACCESS_SECRET);
const found = { data: { videos: [{ title: 'Latte art', url: 'https://example.com/a', playCount: '1200' }, { title: 'Bad link', url: 'javascript:alert(1)' }] } };
const send = (async () => new Response(JSON.stringify({ status: 'COMPLETED', output: found }))) as typeof fetch;
const write = async () => 'Five ideas';

describe('research', () => {
  it('is for paid people only, and the lab for the team', async () => {
    expect((await research({ action: 'search', business: 'coffee' }, env, send, write)).status).toBe(402);
    expect((await research({ action: 'lab', prompt: 'hi', code }, env, send, write)).status).toBe(403);
  });
  it('searches what the business and goal call for, on free endpoints only', async () => {
    const sent: { endpoint: string; input: { query: string } }[] = [], asked: string[] = [];
    const planner = async (system: string, prompt: string) => { asked.push(prompt); return system.includes('JSON array') ? 'Here: [{"platform":"youtube","query":"afternoon coffee deal"},{"platform":"paid","query":"x"}]' : 'Five ideas'; };
    const r = await research({ action: 'search', business: 'coffee shop', want: 'fill slow afternoons', code }, env, (async (_: unknown, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return send(''); }) as typeof fetch, planner);
    expect(sent.map((x) => [x.endpoint, x.input.query])).toEqual([['/free/youtube/search', 'afternoon coffee deal']]);
    expect(asked.every((p) => p.includes('fill slow afternoons'))).toBe(true);
    expect(r.body).toEqual({ searches: [{ platform: 'youtube', query: 'afternoon coffee deal', why: '', items: items(found) }], cares: 'Five ideas', questions: [], story: 'local', action: '', week: [] });
    expect(items(found).map((x) => x.url)).toEqual(['https://example.com/a', '']);
    expect(items(found)[0]!.views).toBe(1200);
  });
  it('keeps the good days of a week and drops the rest', () => {
    const w = read('Here: {"story":"food","week":[{"hook":"Still sleepy at 3?","shots":[{"seconds":"3","film":"the pour"}]},{"why":"no hook"}]}');
    expect([w.story, w.week.length, w.week[0]!.shots[0]]).toEqual(['food', 1, { seconds: 3, film: 'the pour', text: '' }]);
    expect(read('not json').cares).toBe('not json');
  });
  it('stays off without a key', async () => expect((await research({ action: 'search', business: 'coffee', code }, { ACCESS_SECRET: env.ACCESS_SECRET }, send, write)).status).toBe(503));
});
