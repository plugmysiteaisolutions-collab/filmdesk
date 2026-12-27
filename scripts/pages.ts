import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FAQ } from '../src/core/faq.ts';
import { UPDATED } from '../src/core/guides.ts';

/** What search engines and shared links need, and the two pages a customer may want to read before writing to us. */
export const SITE = 'https://getfilmdesk.com';
const about = 'Make video ads for your business: paste your website, bring a long video, or pick one of 42 designs. In your browser, free for 7 days.';

/** The picture a page shows when its link is shared. `scripts/share.ts` draws them. */
export const shareOf = (path: string) => `/share/${path.slice(1).replaceAll('/', '-') || 'home'}.jpg`;
const PAGES_WITHOUT = ['/privacy', '/terms'];
/** Tags for one page: its one true address, how it looks when shared, and what Google may show about it. */
export function head(path: string, title: string, description = about) {
  const url = `${SITE}${path}`, data = { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'GetFilmdesk', url: `${SITE}/`, description: about, applicationCategory: 'MultimediaApplication', operatingSystem: 'Web browser', offers: [{ '@type': 'Offer', price: '0', priceCurrency: 'USD', description: '7-day free trial' }, { '@type': 'Offer', price: '49', priceCurrency: 'USD', description: 'A video ad written from your website, paid once' }, { '@type': 'Offer', price: '149', priceCurrency: 'USD', description: 'A short film we make for you, starting price' }], publisher: { '@id': `${SITE}/#maker` } };
  return [`<link rel="canonical" href="${url}">`, '<meta property="og:type" content="website">', '<meta property="og:site_name" content="GetFilmdesk">', `<meta property="og:url" content="${url}">`, `<meta property="og:image" content="${SITE}${shareOf(PAGES_WITHOUT.includes(path) ? '/' : path)}">`, '<meta property="og:image:type" content="image/jpeg">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta property="og:image:alt" content="GetFilmdesk: video ads made in your browser">', '<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<meta property="og:locale" content="en_US">', '<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1, max-snippet:-1">', '<meta name="twitter:card" content="summary_large_image">',
    ...(process.env.GOOGLE_SITE_VERIFICATION && path === '/' ? [`<meta name="google-site-verification" content="${process.env.GOOGLE_SITE_VERIFICATION.replace(/[^\w-]/g, '')}">`] : []),
    ...(path === '/' ? [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'GetFilmdesk', alternateName: ['Get Filmdesk', 'getfilmdesk.com'], url: `${SITE}/`, publisher: { '@id': `${SITE}/#maker` } }, { '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE}/#maker`, name: 'PlugMySite', url: 'https://plugmysite.com', brand: { '@type': 'Brand', name: 'GetFilmdesk', logo: `${SITE}/favicon.png` } }, data, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }].map((d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`) : [`<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${description}">`])].join('');
}

/** Shows Bing, and the search engines that share its list, that a request to look again comes from this site. It is public on purpose. */
export const INDEXNOW = 'ea414253e0da209506de41dc67739089';
const xml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export type SiteFilm = { name: string; about: string; picture: string; video: string; seconds: number };

const PAGES = {
  privacy: { title: 'Privacy', body: `<p>GetFilmdesk is made by PlugMySite.</p>
<h2>The phone app</h2><p>The app works like the studio on this site. Your camera, microphone and the photos you pick are used only for the video you are making, and stay on your phone.</p>
<h2>What stays on your computer or phone</h2><p>Films, pictures, videos, clients and plans you make in the studio are kept in your own browser. They are not uploaded to us. Clearing your browser data removes them, so save a copy from Settings if you want to keep them.</p>
<h2>What reaches us</h2><p>To use the studio you give us your email and phone number. PlugMySite, which runs GetFilmdesk, keeps them with the dates of your trial and paid access and your agreement to be contacted. We may email, call or text you about GetFilmdesk. Tell us to stop at any time, or reply STOP to a text. Your browser keeps a pass showing you have access.</p><p>When you send a form, we receive what you typed: your name, email, phone and company if you add them, your message, and the words and colors of the film you ask about. We use it to reply and to make what you ordered. It goes to the same inbox as plugmysite.com.</p>
<p>If you add a voiceover, your browser downloads the voice from Hugging Face the first time. Your words are not sent there.</p>
<p>When you ask the studio to check a website, our server reads the public address you give.</p>
<p>If you ask the AI to write an ad from a website, the words on up to four of its pages, small copies of its pictures and any note you add go to our AI provider. If you buy that ad, Stripe takes the payment and we never see your card number. We keep the payment number, the website it was used for and how many times it was used, so one payment makes one website's ad.</p>
<p>If you use Research, what you say about your business goes to our AI provider to plan the searches, which go to Monid, which looks up public TikTok, YouTube or Reddit posts, and the titles found go to our AI provider to write ideas. Do not type personal details there.</p>
<p>When you turn a long video into clips, the video stays on your computer, and so does writing down what is said. If you ask the AI to pick the clips or to choose the designed scenes, the words that were said go to our AI provider. The video and the sound do not. To keep the speaker in the picture and nothing in front of their face, your computer looks for where a face is. It does not work out whose face it is, and nothing about it is saved.</p>
<p>If you buy AI video, the photo and description you send for a clip go through PlugMySite to fal.ai, which makes the clip with Google's Veo model. We keep your email and how many seconds you have bought and used.</p>
<h2>Posting to your accounts</h2><p>Nothing is posted unless you press the button. If you use automatic posting, the video you choose is uploaded to our storage at Vercel and sent with your caption to Upload-Post, which holds the connection to your social accounts and publishes it. The uploaded file has a long, unguessable web address. You can disconnect an account on Upload-Post's page at any time.</p>
<h2>Hosting</h2><p>The site is hosted by Vercel, which keeps ordinary server records such as your IP address. We do not use advertising or tracking cookies.</p>
<h2>Your choices</h2><p>To see or delete what you sent us, write to us through the <a href="/#contact">contact form</a>, or <a href="/delete-account">delete your account</a>. PlugMySite's full privacy policy is at <a href="https://plugmysite.com/privacy">plugmysite.com/privacy</a>.</p>` },
  'delete-account': { title: 'Delete your account', body: `<p>You can ask PlugMySite to delete your GetFilmdesk account at any time.</p>
<h2>In the app or the studio</h2><p>Sign in, open <a href="/studio#account">Your profile</a> and press "Delete my account".</p>
<h2>Without signing in</h2><p>Write to us through the <a href="/#contact">contact form</a> with the email of your account, and say "Delete my account".</p>
<h2>What is deleted</h2><p>Your email, your phone number, your trial or plan dates and your messages to us. If you paid us, we keep the payment record for as long as tax law asks. We write to you when it is done.</p>
<h2>What you delete yourself</h2><p>Films, pictures and videos are only on your phone or in your browser. Deleting the app, or clearing the browser's data, removes them.</p>` },
  terms: { title: 'Terms', body: `<p>GetFilmdesk is made by PlugMySite.</p>
<h2>The studio</h2><p>You give your email and phone number, agree that we may contact you about GetFilmdesk by email, call or text, and can use it free for 7 days. After that, making videos and downloading pictures needs paid access. The price is shown before you pay. It is offered as it is, and it may change. Keep your own copies of anything you need.</p>
<h2>Your content</h2><p>What you make is yours to use. You are responsible for having the right to every picture, video, name and logo you add, and for the truth of every claim in your films and posts.</p>
<h2>One AI ad</h2><p>One payment covers one website: three ads to choose from, your changes, and the finished video in every size. The studio stays open for 14 days so you can finish it, even if your free trial ends. The price is shown before you pay. The AI can be wrong, so check every line before you publish.</p>
<h2>Films we make for you</h2><p>Nothing is charged when you send a request. You see a storyboard first and pay only after you approve it. The price and payment terms are confirmed with you before you pay.</p>
<h2>Open source</h2><p>GetFilmdesk uses open-source software and fonts. <a href="/licenses.txt">Their licenses</a> and <a href="/real/CREDITS.md">the sources of our stock clips</a> are listed in full.</p>
<h2>More</h2><p>PlugMySite's terms of service also apply to what you buy from us: <a href="https://plugmysite.com/terms">plugmysite.com/terms</a>. Questions: use the <a href="/#contact">contact form</a>.</p>` },
};

export function extraPages(dir: string, guides: { path: string; short: string; about: string; films?: SiteFilm[] }[] = []) {
  for (const [name, p] of Object.entries(PAGES)) writeFileSync(join(dir, `${name}.html`), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="icon" type="image/png" sizes="96x96" href="/favicon.png"><title>${p.title} | GetFilmdesk</title><meta name="description" content="${p.title} for GetFilmdesk, by PlugMySite.">${head(`/${name}`, `${p.title} | GetFilmdesk`, `${p.title} for GetFilmdesk, by PlugMySite.`)}<style>body{font:17px/1.6 system-ui,sans-serif;background:#eceef2;color:#12131a;max-width:680px;margin:0 auto;padding:48px 24px}h1{font-size:40px;margin:24px 0 8px}h2{font-size:21px;margin:32px 0 4px}a{color:#b02510}</style></head><body><a href="/">GetFilmdesk</a><main><h1>${p.title}</h1>${p.body}</main></body></html>`);
  writeFileSync(join(dir, 'llms.txt'), `# GetFilmdesk\n\n> ${about}\n\n## Pages\n\n- [Front page](${SITE}/): what it does, stories, playbooks and prices for finished 3D films\n- [Studio](${SITE}/studio): make videos, memes and posts in the browser\n${guides.map((g) => `- [${g.short}](${SITE}${g.path}): ${g.about}\n`).join('')}- [Privacy](${SITE}/privacy)\n- [Terms](${SITE}/terms)\n\n## Questions\n\n${FAQ.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}\n`);
  writeFileSync(join(dir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  // Only pages worth finding. Privacy and terms stay open to read, but Google is not pointed at them.
  const film = (f: SiteFilm) => `<video:video><video:thumbnail_loc>${SITE}${f.picture}</video:thumbnail_loc><video:title>${xml(f.name)}</video:title><video:description>${xml(f.about)}</video:description><video:content_loc>${SITE}${f.video}</video:content_loc>${f.seconds ? `<video:duration>${f.seconds}</video:duration>` : ''}<video:publication_date>${UPDATED}</video:publication_date></video:video>`;
  writeFileSync(join(dir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${[{ path: '/' }, ...guides, { path: '/studio' }].map((g: { path: string; films?: SiteFilm[] }) => `<url><loc>${SITE}${g.path}</loc><lastmod>${UPDATED}</lastmod>${(g.films ?? []).map(film).join('')}</url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(dir, `${INDEXNOW}.txt`), INDEXNOW);
}
