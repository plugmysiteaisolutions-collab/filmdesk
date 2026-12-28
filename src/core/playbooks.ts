import { z } from 'zod';
import type { Post } from './schema.ts';

/** Who does a step: the studio makes it, you do it, or the film team takes it off your hands. */
export type Who = 'studio' | 'you' | 'team';
export type Step = { id: string; day: number; who: Who; title: string; how: string; /** The page in the studio that does it. */ to?: string; post?: { channel: Post['channel']; title: string } };
export type Playbook = { id: string; name: string; level: 'Start here' | 'Regular' | 'Advanced'; time: string; use: string; steps: Step[]; why: string; sources: string[]; tools?: string[] };

const S = { xrules: 'https://help.x.com/en/rules-and-policies/x-automation', reddit: 'https://prowlo.com/blog/reddit-self-promotion-rules', launches: 'https://forkoff.xyz/blog/viral-launch/what-makes-a-launch-video-go-viral-2026', runbook: 'https://forkoff.xyz/blog/founder-growth/how-to-go-viral-on-x-1m-views-2026', audit: 'https://forkoff.xyz/blog/founder-growth/are-twitter-launches-a-scam-2026', bench: 'https://ugcscout.com/blog/startup-launch-video-benchmarks-x', posts: 'https://ligosocial.com/research/x-build-in-public-outliers', ads: 'https://runneth.com/blog/how-to-build-a-high-volume-ad-production-system-for-meta-and-tiktok-in-2026', memes: 'https://adcreate.com/blog/meme-marketing-strategy-guide-2026', weights: 'https://ppc.land/x-gives-copy-link-shares-a-feed-weight-of-20-against-0-5-for-likes/', n8n: 'https://n8n.io/workflows/8428-create-viral-ads-with-ai-nanobanana-and-publish-on-socials-via-upload-post/' };
const st = (id: string, day: number, who: Who, title: string, how: string, more: Pick<Step, 'to' | 'post'> = {}): Step => ({ id, day, who, title, how, ...more });

export const PLAYBOOKS: Playbook[] = [
  { id: 'x-launch', name: 'Two-week launch on X', level: 'Advanced', time: '14 days, about 45 minutes a day', use: 'You have something new and want the first hour to count.', why: 'In 1,075 launch videos, openings that declared an old way finished did best, and videos of 60 to 120 seconds beat shorter ones. Seven in ten launches still reached fewer people than their own follower count, so the groundwork matters more than polish.', sources: [S.launches, S.runbook, S.bench], steps: [
    st('line', 1, 'you', 'Write the launch in one line', 'Say what is finished and what replaces it. If a friend cannot repeat it, write it again.'),
    st('film', 1, 'studio', 'Draft the launch film', 'Pick "The old way is over" or "Say what everyone hates". Aim for about 60 seconds.', { to: 'films/new' }),
    st('talk', 2, 'you', 'Reply to ten posts a day in your field', 'Real answers, no links. These are the people who will know your name on launch day. Keep going until day 13.'),
    st('people', 4, 'you', 'List 15 to 30 people who would care', 'Customers, partners, people you already talk with. Show it to them early and ask what is unclear.'),
    st('three', 6, 'studio', 'Make three openings', 'Same film, three first lines. Open the film and use "Test another opening".', { to: 'films' }),
    st('final', 7, 'team', 'Have the final film made in 3D', 'Send us the draft. It comes back in 4K with music.', { to: 'order' }),
    st('cards', 9, 'studio', 'Make the pictures for the replies', 'One "Old way, new way", one "Show the whole process" and one meme.', { to: 'cards' }),
    st('page', 11, 'you', 'Check where the link goes', 'One page, one button. Open it on your phone and complete it yourself.'),
    st('go', 14, 'you', 'Post it, then stay for an hour', 'Post between 8 and 10 AM where your customers are. Answer every reply in the first hour. Put the link in the first reply.', { post: { channel: 'x', title: 'Launch film' } }),
    st('second', 15, 'you', 'Quote your own post with a new angle', 'Lead with the best question or the first result.', { post: { channel: 'x', title: 'Launch: the best question we got' } }),
    st('recap', 17, 'you', 'Say what happened, with numbers', 'True numbers only, small ones included.', { post: { channel: 'x', title: 'Launch: what happened' } }),
    st('learn', 21, 'studio', 'Enter the results', 'Compare the openings. Count signups and calls before views.', { to: 'results' })] },
  { id: 'weekly-tests', name: 'Weekly opening tests', level: 'Regular', time: 'Every week, about three hours', use: 'You run ads or post often and want to know what works.', why: 'Agencies that ship over 200 ads a week work this way: a brief on Monday, filming, editing in the middle of the week, delivery on Friday. They test the first three seconds, keep a master list of openings, and reuse a winner across customers.', sources: [S.ads, S.launches], steps: [
    st('look', 1, 'studio', 'Read last week’s numbers', 'Look at how many people stayed three seconds, then how many clicked.', { to: 'results' }),
    st('pick', 1, 'you', 'Choose one idea and one kind of customer', 'One change at a time, or you will not know what helped.'),
    st('write', 2, 'studio', 'Write the film and three openings', 'A shared annoyance, a surprising number, and a plain demo.', { to: 'films/new' }),
    st('real', 3, 'you', 'Film one real thing on your phone', 'Hands, tools, the place, the finished job. Under a minute.'),
    st('cut', 4, 'studio', 'Make all three versions', 'Draft quality is enough for a test.', { to: 'films' }),
    st('post1', 5, 'you', 'Post version one', 'Same time of day for each version.', { post: { channel: 'instagram', title: 'Opening test, version 1' } }),
    st('post2', 6, 'you', 'Post version two', 'Same caption as version one.', { post: { channel: 'instagram', title: 'Opening test, version 2' } }),
    st('post3', 7, 'you', 'Post version three', 'Same caption again.', { post: { channel: 'instagram', title: 'Opening test, version 3' } }),
    st('keep', 8, 'you', 'Keep the winner, drop the rest', 'Next week, keep that opening and change the middle.')] },
  { id: 'same-day-meme', name: 'Same-day meme', level: 'Start here', time: 'One day, about 90 minutes', use: 'Something funny is going around and it fits your trade.', why: 'Teams that do this well give one person the final say and finish within two hours. A joke three days late looks out of touch.', sources: [S.memes, S.posts], steps: [
    st('scan', 1, 'you', 'Look for 15 minutes', 'What are your customers sharing today? Skip anything sad, political or about a private person.'),
    st('three', 1, 'you', 'Write three jokes about your trade', 'The joke is the customer’s day, not your product.'),
    st('make', 1, 'studio', 'Put the best one in a layout', 'Drawn layouts keep you clear of film stills and celebrity photos, which you may not use to sell.', { to: 'cards' }),
    st('ask', 1, 'you', 'Show one customer or colleague', 'If you have to explain it, use another.'),
    st('post', 1, 'you', 'Post it today', 'No link and no sales line.', { post: { channel: 'x', title: 'Meme of the day' } }),
    st('stay', 1, 'you', 'Answer the replies in the same tone', 'Replies count far more than likes on X.')] },
  { id: 'one-to-ten', name: 'One film, ten posts', level: 'Start here', time: 'Two weeks, about two hours in all', use: 'You made one good film and want two weeks out of it.', why: 'Teams that cut a launch film into several formats at once report far more watch time than those that post it once.', sources: [S.bench, S.posts], steps: [
    st('master', 1, 'studio', 'Pick your best film', 'Open it and choose every shape you need.', { to: 'films' }),
    st('p1', 1, 'you', 'Post the whole film', 'Put the result in the first line.', { post: { channel: 'instagram', title: 'The film' } }),
    st('p2', 3, 'studio', 'Turn the steps into a list to save', 'Use "Save this list".', { to: 'cards', post: { channel: 'x', title: 'Save this list' } }),
    st('p3', 5, 'studio', 'Turn the problem into a meme', 'Use "Expectation and reality".', { to: 'cards', post: { channel: 'instagram', title: 'Expectation and reality' } }),
    st('p4', 7, 'studio', 'Turn the doubt into a text thread', 'Use "The text thread".', { to: 'cards', post: { channel: 'facebook', title: 'The question we hear most' } }),
    st('p5', 9, 'studio', 'Show the whole process', 'Use "Show the whole process".', { to: 'cards', post: { channel: 'linkedin', title: 'How we do it, start to finish' } }),
    st('p6', 11, 'you', 'Post the film again with a new opening', 'Most people missed it the first time.', { post: { channel: 'tiktok', title: 'The film, new opening' } }),
    st('p7', 13, 'you', 'Add it to your Google profile and website', 'Thirty seconds or less for Google.', { post: { channel: 'google', title: 'The film, short version' } }),
    st('learn', 14, 'studio', 'See which one travelled', 'Make the next film about that part.', { to: 'results' })] },
  { id: 'customer-clips', name: 'Videos from customers and creators', level: 'Regular', time: 'Two weeks', use: 'You want real people on camera and do not have a crew.', why: 'Ad teams send creators a short brief with six parts: the focus, a few examples, a shot list, several openings, the script and a guide. The creator only films. Editing happens later.', sources: [S.ads, S.bench], steps: [
    st('who', 1, 'you', 'Ask five happy customers', 'Offer a thank-you, and say in the post that they got one.'),
    st('brief', 2, 'studio', 'Write a one-page brief', 'Make a "Customer story" film and send its script as the brief.', { to: 'films/new' }),
    st('ok', 3, 'you', 'Get permission in writing', 'Where you may use it, and for how long.'),
    st('film', 5, 'you', 'Collect the clips', 'Upright, by a window, one thought per clip. Ask for three different first lines.'),
    st('cut', 8, 'team', 'Have it edited', 'Send us the clips. We cut them, add captions and return every shape.', { to: 'order' }),
    st('post', 10, 'you', 'Post it, and tag them', 'If you paid or gave something free, mark it as an ad.', { post: { channel: 'instagram', title: 'A customer, in their own words' } })] },
  { id: 'clip-engine', name: 'Long video into shorts', level: 'Advanced', time: 'One afternoon to set up', use: 'You record podcasts, talks, webinars or job walkthroughs.', why: 'Open-source tools now find the good moments, follow the face and add captions. They run on your own computer.', sources: ['https://github.com/mutonby/openshorts', 'https://github.com/al-global-tech/la-video-ads'], tools: ['openshorts', 'whisperx', 'auto-editor', 'postiz'], steps: [
    st('rec', 1, 'you', 'Record 20 to 60 minutes', 'Answer the ten questions customers ask most.'),
    st('cut', 1, 'you', 'Run it through a clip maker', 'OpenShorts finds moments, crops to upright and adds captions. Auto-Editor removes the silence.'),
    st('choose', 2, 'you', 'Choose five clips by hand', 'Keep a clip only if the first sentence works alone.'),
    st('brand', 2, 'studio', 'Add your opening and ending', 'Upload each clip to a "Quick tip" film.', { to: 'films/new' }),
    ...[1, 2, 3, 4, 5].map((n) => st(`p${n}`, 1 + n * 2, 'you', `Post clip ${n}`, 'One question for each clip.', { post: { channel: (['instagram', 'tiktok', 'youtube', 'linkedin', 'x'] as const)[n - 1]!, title: `Clip ${n}` } }))] },
  { id: 'ad-factory', name: 'Automated ad line', level: 'Advanced', time: 'One day to set up', use: 'You want ideas to turn into ads while you do other work, and still approve each one.', why: 'The popular n8n templates go from an idea in a chat to a finished ad on five networks. Many publish without a person looking. This version stops before anything goes out.', sources: [S.n8n, 'https://github.com/n8n-io/n8n', 'https://github.com/gitroomhq/postiz-app'], tools: ['n8n', 'postiz', 'comfyui', 'remotion'], steps: [
    st('sheet', 1, 'you', 'Keep ideas in one list', 'A sheet with one row per idea: who it is for, the annoyance, the offer.'),
    st('run', 1, 'studio', 'Let Autopilot write and draw', 'It writes the script, checks it and stops at the storyboard.', { to: 'autopilot/new' }),
    st('stop', 2, 'you', 'Approve or change the storyboard', 'Nothing is made or posted before this step.'),
    st('check', 2, 'studio', 'Run the checks', 'Every number must be in your list of facts.', { to: 'films' }),
    st('wire', 3, 'team', 'Connect it to your posting tool', 'We connect n8n and Postiz to your accounts, with an approval step.', { to: 'order' }),
    st('watch', 7, 'you', 'Compare cost with results every week', 'Stop anything that costs more than it brings in.', { to: 'results' })] },
  { id: 'get-seen', name: 'Get seen in other people’s posts', level: 'Start here', time: 'Two weeks, 20 minutes a day', use: 'Few people see your own posts yet, and you want the first customers from X, Reddit, LinkedIn or local groups.', why: 'People asking for a name are the closest to buying. One useful answer a stranger can use beats ten dropped links, which X and most groups treat as spam.', sources: [S.xrules, S.reddit], steps: [
    st('look', 1, 'you', 'Say what you sell in the words people use', 'Not "HVAC solutions" but "AC repair". The searches are built from this.', { to: 'reach' }),
    st('page', 1, 'you', 'Tidy your profile first', 'Everyone who likes your answer looks at it. Say what you do, for whom, and pin your best film.'),
    st('three', 2, 'you', 'Answer three people who are asking', 'No link unless they asked for a name.', { to: 'reach' }),
    st('film', 3, 'studio', 'Make one film to pin', 'A short film that shows what you do gives visitors something to watch.', { to: 'films/real', post: { channel: 'x', title: 'The film pinned to our profile' } }),
    st('five', 4, 'you', 'Five answers a day this week', 'Two to people asking, three under popular posts, soon after they go up.', { to: 'reach' }),
    st('back', 8, 'you', 'Go back to everyone who answered', 'Ask one question about their situation. Offer a call only when it fits.', { to: 'reach' }),
    st('own', 10, 'studio', 'Turn your best answer into a post', 'The one people thanked you for is already tested.', { to: 'cards', post: { channel: 'x', title: 'Our most useful answer, as a post' } }),
    st('count', 14, 'you', 'Count talks and customers, not views', 'Keep the place that brought conversations and drop the rest.', { to: 'reach' })] },
  { id: 'local-30', name: 'First 30 days for a local business', level: 'Start here', time: 'About one hour a week', use: 'You are starting from nothing and want to be found nearby.', why: 'Four simple films cover what people check before they call: who you are, what you do, proof, and an answer to their main doubt.', sources: [S.audit, S.posts], steps: [
    st('co', 1, 'studio', 'Fill in your company', 'Your facts, colors and logo go into everything.', { to: 'brand' }),
    st('hello', 2, 'studio', 'Make "Meet your local business"', 'Put it on your Google profile first.', { to: 'films/new', post: { channel: 'google', title: 'Hello from us' } }),
    st('ba', 8, 'you', 'Photograph one job, before and after', 'Same spot, same light.', { post: { channel: 'instagram', title: 'Before and after' } }),
    st('faq', 15, 'studio', 'Answer the question you hear most', 'Use "Questions answered".', { to: 'films/new', post: { channel: 'facebook', title: 'The question we hear most' } }),
    st('meme', 19, 'studio', 'Post one joke about your trade', 'It shows there is a person behind the name.', { to: 'cards', post: { channel: 'instagram', title: 'A joke about our trade' } }),
    st('rev', 22, 'you', 'Share one real review', 'Word for word, with permission.', { post: { channel: 'facebook', title: 'What a customer said' } }),
    st('see', 30, 'studio', 'See what brought calls', 'Ignore offers to sell you views. Count calls and bookings.', { to: 'results' })] },
  { id: 'print-dive', name: 'Print dive edit', level: 'Advanced', time: 'One evening', use: 'You have one strong movement on video and want a short film that loops.', why: 'The reference holds one still face, then cuts about once a second through ink, negative and heat colors, and ends where it began so it plays again.', sources: ['https://www.instagram.com/reel/DSBUEzPjDKm/'], steps: [
    st('shoot', 1, 'you', 'Film one clear movement', 'A jump, a pour, a swing of a tool, against a plain bright wall or sky. 10 to 20 seconds, with the camera still.'),
    st('open', 1, 'you', 'Start on a face or a product, held still', 'Put that moment at the very start of your clip. It is held for almost three seconds and closes the loop.'),
    st('cut', 2, 'you', 'Run the print dive cut', 'On a computer with ffmpeg: node scripts/print-dive.mjs clip.mp4 out.mp4. It makes 13 seconds: paper, negative, double image and heat ink.'),
    st('sound', 2, 'you', 'Add one sound that drops', 'Quiet under the still opening, the hit on the first movement. Use music you have the right to use.'),
    st('post', 3, 'you', 'Post it with one plain line', 'Let the film carry it. Watch it loop twice before you post.', { post: { channel: 'instagram', title: 'Print dive' } })] }
];
export const playbook = (id: string) => PLAYBOOKS.find((p) => p.id === id);

export const Play = z.object({ playbook: z.string().refine((id) => PLAYBOOKS.some((p) => p.id === id), 'Pick a playbook from the list'), start: z.iso.date(), done: z.array(z.string()).max(60).default([]), planned: z.boolean().default(false) });
export type Play = z.infer<typeof Play>;
export const dayOf = (start: string, n: number) => { const d = new Date(`${start}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n - 1); return d.toISOString().slice(0, 10); };
export const playPosts = (p: Play, website: string): Array<Pick<Post, 'title' | 'channel' | 'date' | 'caption' | 'destination' | 'status' | 'filmId'>> => (playbook(p.playbook)?.steps ?? []).flatMap((s) => (s.post ? [{ ...s.post, date: dayOf(p.start, s.day), caption: '', destination: website, status: 'planned' as const, filmId: '' }] : []));

/** Open-source tools that teams use around a studio like this one. Star counts and licenses were read on December 25, 2026 and will change. */
export type Tool = { id: string; name: string; url: string; license: string; stars: string; job: string; does: string; note?: string };
const gh = 'https://github.com/';
export const TOOLBOX: Tool[] = [
  { id: 'n8n', name: 'n8n', url: `${gh}n8n-io/n8n`, license: 'Sustainable Use License', stars: '208K', job: 'Connect', does: 'Moves work between your tools. The studio on your own computer can send it a message when a film is ready.', note: 'Not a standard open-source license. Read it before you sell access to it.' },
  { id: 'postiz', name: 'Postiz', url: `${gh}gitroomhq/postiz-app`, license: 'AGPL-3.0', stars: '44K', job: 'Post', does: 'Schedules to X, Instagram, TikTok, YouTube, LinkedIn and more. Has an n8n step.' },
  { id: 'comfyui', name: 'ComfyUI', url: `${gh}Comfy-Org/ComfyUI`, license: 'GPL-3.0', stars: '138K', job: 'Make', does: 'Runs open picture and video models on a computer with a strong graphics card.' },
  { id: 'openmontage', name: 'OpenMontage', url: `${gh}calesthio/OpenMontage`, license: 'AGPL-3.0', stars: '68K', job: 'Make', does: 'Lets a coding assistant take a script to a finished cut.' },
  { id: 'remotion', name: 'Remotion', url: `${gh}remotion-dev/remotion`, license: 'Its own license', stars: '64K', job: 'Make', does: 'Builds videos from code. The base of many AI motion tools.', note: 'Free for teams of up to three people. Larger companies pay.' },
  { id: 'hyperframes', name: 'HyperFrames', url: `${gh}heygen-com/hyperframes`, license: 'Apache-2.0', stars: '64K', job: 'Make', does: 'Turns web pages into video, made for AI assistants.' },
  { id: 'moneyprinter', name: 'MoneyPrinterTurbo', url: `${gh}harry0703/MoneyPrinterTurbo`, license: 'MIT', stars: '131K', job: 'Make', does: 'Topic in, short stock-footage video out. Fast, and it looks like it.' },
  { id: 'openshorts', name: 'OpenShorts', url: `${gh}mutonby/openshorts`, license: 'MIT', stars: '7K', job: 'Cut', does: 'Cuts long videos into upright clips with captions and face tracking.' },
  { id: 'auto-editor', name: 'Auto-Editor', url: `${gh}WyattBlue/auto-editor`, license: 'Unlicense', stars: '6K', job: 'Cut', does: 'Removes the silence from a recording.' },
  { id: 'whisperx', name: 'WhisperX', url: `${gh}m-bain/whisperX`, license: 'BSD-2-Clause', stars: '25K', job: 'Caption', does: 'Writes captions timed to each word.' },
  { id: 'chatterbox', name: 'Chatterbox', url: `${gh}resemble-ai/chatterbox`, license: 'MIT', stars: '27K', job: 'Voice', does: 'Reads a script aloud with control over the emotion.', note: 'Only copy a voice when that person agreed.' },
  { id: 'kokoro', name: 'Kokoro', url: `${gh}hexgrad/kokoro`, license: 'Apache-2.0', stars: '9K', job: 'Voice', does: 'A small voice model that runs on a laptop.' },
  { id: 'abcds', name: 'ABCDs Detector', url: `${gh}google-marketing-solutions/abcds-detector`, license: 'Apache-2.0', stars: '74', job: 'Check', does: 'Scores a video against YouTube’s advice for ads.', note: 'Needs a Google AI key.' },
];
