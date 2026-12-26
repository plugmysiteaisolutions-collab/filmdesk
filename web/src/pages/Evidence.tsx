import market from '../../../src/core/market.json';

type Fact = { finding: string; source: string; url: string };
/** Published figures on how this kind of customer looks. Shown only where a source could be opened. */
export function Market({ group }: { group: string }) {
  const data = market as { all: Fact[]; groups: Record<string, Fact[]> }, facts = [...(data.groups[group] ?? []), ...data.all];
  if (!facts.length) return null;
  return <details className="more"><summary>What the market data says</summary><ul className="plain">{facts.map((f) => <li key={f.finding}>{f.finding} <a href={f.url} target="_blank" rel="noreferrer">{f.source}</a></li>)}</ul></details>;
}

/** What published data says about a short film's parts. Each line was checked against the page it links to. */
const FOUND: Array<[part: string, finding: string, source: string, url: string]> = [
  ['Opening', '90% of the effect an ad has on recall happens in its first 6 seconds.', 'TikTok’s own analysis, 2020. No sample size given.', 'https://ads.tiktok.com/business/library/TikTok_CreativeCodes_May2023.pdf'],
  ['What to open on', 'Launch videos that opened on a problem got 0.68 times the views of those that opened on the product in use.', 'Doomers, 3,154 launch videos on X, 2026. A pattern in the data, not a tested cause.', 'https://doomers.ai/guides/launch-video-hooks'],
  ['Captions', 'Captioned video ads were watched 12% longer on average.', 'Meta’s internal tests. No sample size given.', 'https://business.meta.com/news/updated-features-for-video-ads/?locale=en_US'],
];

export function Evidence() {
  return <details className="more"><summary>What the research says</summary><ul className="plain">{FOUND.map(([part, finding, source, url]) => <li key={part}><b>{part}.</b> {finding} <a href={url} target="_blank" rel="noreferrer">{source}</a></li>)}</ul>
    <p className="dim">We found no solid data for the “how it works” or “objections” scenes. These are guides, not promises about your results.</p></details>;
}
