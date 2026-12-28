import { analyse, latest, type Row } from './analysis.ts';
import { Brief, Film, Post, Result, Scene } from './schema.ts';

/** Made-up numbers that show what the Results page says once there are some. Always shown under the words "Example numbers". */
const POSTS = [
  ['Three questions before you buy', 'problem-solution', 'instagram', 2, 4200, 2300, 96, 9, 3, 420],
  ['How it works, in one minute', 'faq', 'facebook', 5, 1900, 870, 31, 2, 1, 140],
  ['Before and after', 'before-after', 'instagram', 9, 3600, 1750, 70, 6, 2, 280],
  ['A mistake we see every week', 'problem-solution', 'tiktok', 12, 5100, 2650, 88, 7, 2, 280],
  ['Meet the team', 'faq', 'facebook', 16, 1500, 390, 12, 0, 0, 0],
  ['What it costs, and why', 'before-after', 'instagram', 19, 2800, 1300, 22, 1, 0, 0],
] as const;
export function exampleResults(today: string) {
  const ago = (n: number) => new Date(Date.parse(`${today}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10), saved = { version: 1, updatedAt: '' };
  const rows: Row[] = POSTS.map(([title, structure, channel, days, views, held3s, clicks, leads, sales, revenue], i) => ({
    post: { ...Post.parse({ title, channel, date: ago(30 - days), status: 'posted' }), ...saved, id: `example-${i}` },
    film: { ...Film.parse({ title, brief: Brief.parse({ structure }), scenes: [Scene.parse({ id: 's1', role: 'Hook', headline: title, seconds: 5, visual: 'words' })] }), ...saved, id: `film-${i}` },
    results: [Result.parse({ postId: `example-${i}`, date: today, views, held3s, clicks, leads, sales, revenue })], linkClicks: 0,
  }));
  return { ...analyse(rows), posts: rows.map((r) => ({ id: r.post.id, title: r.post.title, channel: r.post.channel, date: r.post.date, linkClicks: 0, latest: latest(r.results) ?? null })) };
}
