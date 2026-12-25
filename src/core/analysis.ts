import type { Film, Post, Result, Saved } from './schema.ts';
import { structure } from './structures.ts';

export type Row = { post: Saved<Post>; film?: Saved<Film>; results: Result[]; linkClicks: number };
export type Totals = ReturnType<typeof totals>;
const rate = (a: number, b: number) => (b > 0 ? a / b : null);
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2) : null; };

/** Each saved result is that post's running total on that date, so the newest one is the current picture. */
export const latest = (results: Result[]) => [...results].sort((a, b) => a.date.localeCompare(b.date)).at(-1);

export function totals(rows: Row[]) {
  const t = { posts: 0, views: 0, clicks: 0, leads: 0, sales: 0, revenue: 0, spend: 0, held3s: 0, completed: 0, engaged: 0 };
  for (const r of rows) {
    const x = latest(r.results); if (!x && !r.linkClicks) continue;
    t.posts++; t.clicks += Math.max(x?.clicks ?? 0, r.linkClicks);
    if (!x) continue;
    t.views += x.views; t.leads += x.leads; t.sales += x.sales; t.revenue += x.revenue; t.spend += x.spend;
    t.held3s += x.held3s; t.completed += x.completed; t.engaged += x.saves + x.shares + x.comments;
  }
  return { ...t, holdRate: rate(t.held3s, t.views), finishRate: rate(t.completed, t.views), clickRate: rate(t.clicks, t.views), leadRate: rate(t.leads, t.clicks),
    costPerLead: t.spend > 0 ? rate(t.spend, t.leads) : null, returnOnSpend: t.spend > 0 ? rate(t.revenue, t.spend) : null };
}

export type Finding = { kind: 'win' | 'fix' | 'next' | 'data'; title: string; detail: string; postId?: string };
const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`;
const MIN_VIEWS = 100;

/**
 * Compares a business only with its own past posts. There are no invented industry averages here,
 * and it says so when there is too little data to conclude anything.
 */
export function analyse(rows: Row[]) {
  const all = totals(rows), findings: Finding[] = [];
  const judged = rows.flatMap((r) => { const x = latest(r.results); return x && x.views >= MIN_VIEWS ? [{ ...r, x, hold: x.held3s ? x.held3s / x.views : null, click: Math.max(x.clicks, r.linkClicks) / x.views }] : []; });
  if (judged.length < 4) findings.push({ kind: 'data', title: 'Not enough posts to compare yet', detail: `${judged.length} of the 4 posts needed have at least ${MIN_VIEWS} views. Treat anything below as a hint.` });

  const holds = judged.flatMap((j) => (j.hold === null ? [] : [j.hold])), midHold = median(holds), midClick = median(judged.map((j) => j.click));
  if (judged.length >= 4) for (const j of judged) {
    if (midHold && j.hold !== null && j.hold < midHold * 0.75) findings.push({ kind: 'fix', postId: j.post.id, title: `Weak opening: ${j.post.title}`, detail: `${pct(j.hold)} stayed past 3 seconds. Your usual is ${pct(midHold)}. Keep the film and test a new first line.` });
    else if (midHold && midClick && j.hold !== null && j.hold >= midHold && j.click < midClick * 0.6) findings.push({ kind: 'fix', postId: j.post.id, title: `Good watch, few clicks: ${j.post.title}`, detail: `People stayed, but only ${pct(j.click)} clicked. Make the offer or the last scene clearer.` });
    if (midHold && j.hold !== null && j.hold > midHold * 1.25) findings.push({ kind: 'win', postId: j.post.id, title: `Strong opening: ${j.post.title}`, detail: `${pct(j.hold)} stayed past 3 seconds, against your usual ${pct(midHold)}. Reuse this first line in another format.` });
  }
  if (all.clicks >= 30 && all.leads === 0) findings.push({ kind: 'fix', title: 'Clicks are not becoming leads', detail: `${all.clicks} clicks and no leads recorded. Check that the page people land on matches the video and has one clear button.` });

  const byStory = [...Map.groupBy(judged.filter((j) => j.film), (j) => j.film!.brief.structure)].map(([id, js]) => {
    const t = totals(js); return { id, name: structure(id).name, posts: js.length, views: t.views, holdRate: t.holdRate, clickRate: t.clickRate, leads: t.leads, costPerLead: t.costPerLead };
  }).sort((a, b) => b.leads / b.posts - a.leads / a.posts || (b.clickRate ?? 0) - (a.clickRate ?? 0));
  const byChannel = [...Map.groupBy(judged, (j) => j.post.channel)].map(([id, js]) => {
    const t = totals(js); return { id, posts: js.length, views: t.views, holdRate: t.holdRate, clickRate: t.clickRate, leads: t.leads, costPerLead: t.costPerLead };
  }).sort((a, b) => b.leads / b.posts - a.leads / a.posts || (b.clickRate ?? 0) - (a.clickRate ?? 0));

  const best = byStory.find((s) => s.posts >= 2 && s.leads > 0);
  if (best && byStory.length > 1) findings.push({ kind: 'next', title: `Make another "${best.name}"`, detail: `It brings the most leads per post so far: ${best.leads} from ${best.posts} posts.` });
  if (!rows.length) findings.push({ kind: 'next', title: 'Plan your first posts', detail: 'Add posts to the calendar, then record how they did here.' });
  else if (rows.every((r) => !r.results.length)) findings.push({ kind: 'next', title: 'Record your first results', detail: 'Copy the numbers from each app about a week after posting.' });
  return { totals: all, findings, byStory, byChannel };
}

/** Accepts a spreadsheet export. Unknown columns are ignored and named back to the person. */
export function parseResultsCsv(text: string) {
  const alias: Record<string, keyof Result> = { post: 'postId', postid: 'postId', id: 'postId', date: 'date', views: 'views', plays: 'views', impressions: 'views', held3s: 'held3s', '3secondviews': 'held3s', '3secondplays': 'held3s', completed: 'completed', completions: 'completed', likes: 'likes', comments: 'comments', saves: 'saves', saved: 'saves', shares: 'shares', clicks: 'clicks', linkclicks: 'clicks', leads: 'leads', sales: 'sales', purchases: 'sales', revenue: 'revenue', spend: 'spend', amountspent: 'spend' };
  const rows: string[][] = [[]]; let cell = '', quoted = false;
  for (let k = 0; k < text.length; k++) {
    const c = text[k]!;
    if (quoted) { if (c === '"' && text[k + 1] === '"') { cell += '"'; k++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1)!.push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1)!.push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1)!.push(cell);
  const head = (rows.shift() ?? []).map((h) => h.replace(/^\uFEFF/, '').trim()), keys = head.map((h) => alias[h.toLowerCase().replace(/[^a-z0-9]/g, '')]);
  return {
    ignored: head.filter((h, k) => h && !keys[k]), hasPost: keys.includes('postId'), hasDate: keys.includes('date'),
    rows: rows.filter((r) => r.some((c) => c.trim())).map((r) => Object.fromEntries(r.flatMap((c, k) => { const key = keys[k]; if (!key) return []; const v = c.trim(); return [[key, key === 'postId' || key === 'date' ? v : Number(v.replace(/[$€£,\s]/g, '') || 0)]]; }))),
  };
}
