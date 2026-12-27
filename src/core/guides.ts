/** The pages people can find on a search engine, linked from the front page. Their words are in `scripts/guides.ts`. */
type Link = [path: string, name: string];
const GROUPS: [heading: string, links: Link[]][] = [
  ['Make', [['/website-to-video-ad', 'Website to video ad'], ['/ai-video-ad-generator', 'AI video ad generator'], ['/photos-to-video', 'Photos to video'], ['/long-video-to-clips', 'Long video into clips'], ['/video-captions', 'Captions for videos'], ['/add-voiceover-to-video', 'Add a voiceover'], ['/text-behind-person-video', 'Text behind a person']]],
  ['Examples', [['/video-ads', 'Video ads'], ['/video-templates', 'Video templates'], ['/video-effects', 'Video effects'], ['/startup-launch-video', 'Startup launch video'], ['/product-demo-video', 'Product demo video']]],
  ['For social', [['/instagram-reel-ads', 'Instagram Reel ads'], ['/tiktok-video-ads', 'TikTok video ads'], ['/youtube-shorts-from-long-video', 'YouTube Shorts from a long video'], ['/customer-review-video', 'Customer review videos'], ['/business-memes', 'Memes for business']]],
];
export const GUIDE_LINKS: Link[] = [...GROUPS.flatMap(([, links]) => links), ['/about', 'About GetFilmdesk']];
export const TRADE_LINKS: Link[] = [['software', 'Software and AI'], ['coaches', 'Coaches and consultants'], ['podcasts', 'Podcasts and creators'], ['online-shops', 'Online shops'], ['real-estate', 'Real estate and rentals'], ['restaurants', 'Restaurants and cafés'], ['plumbers-and-home-repair', 'Plumbing and home repair'], ['landscaping', 'Landscaping and gardens'], ['clinics', 'Clinics and wellness'], ['law-and-accounting', 'Law, tax and finance'], ['it-services', 'IT and security'], ['travel-and-events', 'Travel and events']].map(([p, n]) => [`/video-ads/${p}`, n!]);
/** The last day the words on these pages changed. Set it when they do: a date that moves with every build teaches search engines to ignore it. */
export const UPDATED = '2026-12-27';
/** The bottom of every page: all the pages, in groups someone can scan. */
export const FOOT: [heading: string, links: Link[]][] = [...GROUPS, ['For your business', TRADE_LINKS], ['GetFilmdesk', [['/studio', 'Open the studio'], ['/about', 'About'], ['/#prices', 'Prices'], ['/#questions', 'Questions'], ['/desk', 'Research (paid)'], ['/privacy', 'Privacy'], ['/terms', 'Terms']]]];
