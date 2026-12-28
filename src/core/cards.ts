import { z } from 'zod';
import { values } from './draft.ts';
import { Photo } from './picture.ts';
import { type Brand, Brief } from './schema.ts';

/** A picture post or a meme: a layout, the words in it, and the text that goes above it. Every layout is drawn here, so there is no borrowed picture to license. */
export const SIZES = { square: { name: 'Square', w: 1080, h: 1080 }, tall: { name: 'Tall 4:5', w: 1080, h: 1350 }, wide: { name: 'Wide 16:9', w: 1600, h: 900 }, story: { name: 'Story 9:16', w: 1080, h: 1920 } } as const;
export type CardSize = keyof typeof SIZES;
export const TONES = { light: 'Light', dark: 'Dark', bold: 'Bold color' } as const;

type Slot = { label: string; max: number; sample: string };
export type Template = { id: string; name: string; kind: 'ad' | 'meme' | 'post'; use: string; slots: Slot[]; caption: string; picture?: boolean; /** Has a place for a photo and looks finished without one. */ holds?: boolean; /** Takes two photos. */ pair?: boolean; evidence?: string };
const s = (label: string, max: number, sample: string): Slot => ({ label, max, sample });
const t = (id: string, kind: Template['kind'], name: string, use: string, caption: string, slots: Slot[], more: Partial<Template> = {}): Template => ({ id, kind, name, use, caption, slots, ...more });

export const TEMPLATES: Template[] = [
  t('billboard', 'ad', 'Billboard', 'Your line on a billboard over the road. Short words win.', 'You cannot miss it.', [s('Big line', 60, 'You were going to call anyway.'), s('Small line', 50, '{name}')], { holds: true }),
  t('missing', 'ad', 'Missing poster', 'A poster for the thing your customer has lost, such as a free evening.', 'If found, please call us.', [s('Top word', 12, 'Missing'), s('What is missing', 40, 'My free evenings'), s('Last seen', 110, 'Last seen before the paperwork. Answers to “just five more minutes”. Reward offered.')], { holds: true }),
  t('machine', 'ad', 'Vending machine', 'Every choice looks the same, except yours.', 'B3. Every time.', [s('Yours', 24, '{name}'), s('All the others', 24, 'Same as last time'), s('Sign on top', 40, 'Pick the *good* one')]),
  t('news', 'ad', 'Front page', 'Your news as the front page of a paper.', 'Read all about it.', [s('Headline', 70, 'Local business answers the phone'), s('Under it', 110, 'Customers did not know what to say. Some said thank you.'), s('Small line at the top', 50, 'Good news edition')], { holds: true }),
  t('searched', 'ad', 'What they search', 'The search your customer types at midnight. The last one is you.', 'We know what you typed.', [s('What is typed', 50, 'how do i stop'), s('Suggestion', 60, 'how do i stop doing invoices at night'), s('Suggestion', 60, 'how do i stop losing receipts'), s('Suggestion', 60, 'how do i stop saying yes to everything'), s('The last one', 60, 'how do i just call *{name}*')]),
  t('facts', 'ad', 'What is inside', 'A food label for a service. Write each line as Name | amount.', 'Read the label.', [s('Title', 24, 'Service facts'), s('Under it', 50, 'One visit. Serves one household.'), s('Line and amount', 44, 'Surprise fees | 0'), s('Line and amount', 44, 'Hold music | 0 min'), s('Line and amount', 44, 'Real people | 100%'), s('Line and amount', 44, 'Excuses | 0'), s('Small print', 80, 'May contain a sense of relief.')]),
  t('pass', 'ad', 'Boarding pass', 'Take someone from the problem to the good part.', 'Now boarding.', [s('From', 28, 'Late nights'), s('To', 28, 'Home by six'), s('Leaves', 20, 'Today'), s('Seat', 20, 'Yours')]),
  t('framed', 'ad', 'In a museum', 'Your work, or the old way of doing things, framed on a wall.', 'Please do not touch.', [s('Name of the piece', 60, 'The last spreadsheet'), s('About it', 120, 'Ink on paper. Found under a coffee cup. No longer in use.'), s('Handwriting, when there is no photo', 50, 'final_final_v9')], { holds: true }),
  t('notes', 'ad', 'Sticky notes', 'Five jobs crossed off, and the one note that did it.', 'One note left.', [s('Note', 30, 'Call them back'), s('Note', 30, 'Find that invoice'), s('Note', 30, 'Fix the website'), s('Note', 30, 'Post something'), s('Note', 30, 'Sleep?'), s('The last note', 30, 'Ask {name}')]),
  t('month', 'ad', 'The day it changed', 'A month of crossed-out days, then one with a circle.', 'We remember the date.', [s('Top', 40, 'Days without help'), s('Next to the circle', 40, 'Found {name}')]),
  t('signs', 'ad', 'Which way', 'Road signs with the wrong turns, and the right one last.', 'Turn here.', [s('Sign', 26, 'Do it yourself'), s('Sign', 26, 'Ask a cousin'), s('Sign', 26, 'Wait and hope'), s('The right way', 26, '{name}')]),
  t('cardboard', 'ad', 'Cardboard sign', 'A marker on cardboard, saying one honest thing.', 'It had to be said.', [s('Big words', 60, 'Your website has *one* job'), s('Small words', 50, 'Ask us which one')]),
  t('bus-stop', 'ad', 'Bus stop at night', 'A lit poster at a bus stop. One line is enough.', 'While you wait.', [s('Big line', 60, 'Still waiting for a call back?'), s('Small line', 50, '{name} answers.')], { holds: true }),
  t('jotted', 'ad', 'Stopped and started', 'A phone note with what someone gave up and what they do now.', 'Small changes.', [s('First title', 24, 'Stopped'), s('Stopped', 40, 'Doing invoices in bed'), s('Stopped', 40, 'Saying “I will check”'), s('Stopped', 40, 'Five different apps'), s('Second title', 24, 'Started'), s('Started', 40, 'Calling *{name}*'), s('Started', 40, 'Closing at six'), s('Started', 40, 'Having a Saturday')]),
  t('most-ours', 'ad', 'Most and ours', 'Two lines: how most do it, and how you do it.', 'Spot the difference.', [s('First label', 40, 'Most companies'), s('What they do', 60, 'Call you back next week'), s('Second label', 40, '{name}'), s('What you do', 60, 'Pick up the phone')], { holds: true }),
  t('not-a', 'ad', 'This is not a', 'Cross out what people think you are, then say it properly.', 'Now you know.', [s('Start', 30, 'This is not a'), s('Crossed out', 20, 'chatbot'), s('What it is', 60, 'It is a person who picks up.'), s('Small line', 50, '{name}')], { holds: true }),
  t('claim', 'ad', 'One claim, one price', 'A big line on plain color, with your price on a sticker.', '{action}', [s('The claim', 60, 'Fixed *today.* Not Thursday.'), s('Price', 10, '$00'), s('Under the price', 24, 'to start'), s('Small line', 50, '{name}')], { holds: true }),
  t('labels', 'ad', 'Point at the details', 'Labels that point at parts of your photo.', 'It is all in there.', [s('Top line', 50, 'What you are paying for'), s('Label', 30, 'Checked twice'), s('Label', 30, 'Parts included'), s('Label', 30, 'Cleaned up after'), s('Label', 30, 'One fixed price')], { holds: true }),
  t('marked', 'ad', 'The highlighted part', 'An article with the one sentence that matters marked.', 'Read the yellow part.', [s('Small line at the top', 50, 'From our notes'), s('Title', 70, 'What we learned from saying no'), s('The marked sentence', 130, 'We only take the work we can finish this week.'), s('Who says so', 40, '{name}')]),
  t('hands-off', 'ad', 'Note on the fridge', 'A handwritten note on a fridge, or stuck on your own photo.', 'You have been warned.', [s('The note', 50, 'Do *not* touch. I am saving this.'), s('Signed', 24, 'Me')], { holds: true }),
  t('year', 'ad', 'Your year in a poster', 'Three things about your year. Write each line as What | how much, and only what is true.', 'What a year.', [s('Small line on top', 30, 'Our year'), s('Big words', 40, 'We picked up *the phone*'), s('What and how much', 44, 'Calls we ignored | None'), s('What and how much', 44, 'Excuses made | 0'), s('What and how much', 44, 'Coffee | Too much')]),
  t('spec', 'ad', 'Spec sheet', 'Your product or service with its facts typed under it. Write each line as Name | fact.', 'The facts.', [s('Name', 30, 'One *good* visit'), s('Under it', 60, '{name}. Everything you need to know.'), s('Fact', 44, 'Arrives | When we said'), s('Fact', 44, 'Speaks | Plain English'), s('Fact', 44, 'Hidden costs | None'), s('Fact', 44, 'Leaves | No mess')], { holds: true }),
  t('drawer', 'ad', 'The secret drawer', 'A drawer full of nothing but you. For the thing people hide from the family.', 'We will not tell.', [s('Line on the drawer', 50, 'Do not open *this drawer*'), s('On every pack', 18, '{name}')]),
  t('packed', 'ad', 'Packed first', 'An open suitcase from above. The last thing in it is yours.', 'Bags are packed.', [s('Top line', 40, 'Packed *first*'), s('Item', 24, 'Charger'), s('Item', 24, 'One good shirt'), s('Item', 24, 'Sunscreen'), s('Yours', 24, '{name}')]),
  t('stack', 'ad', 'The stack', 'Boxes on top of each other. Yours holds the top spot.', 'Top of the pile.', [s('Top line', 40, 'What holds up *a good week*'), s('Yours, on top', 24, '{name}'), s('Box', 24, 'Sleep'), s('Box', 24, 'Coffee'), s('Box', 24, 'A list')]),
  t('halves', 'ad', 'Split screen', 'Two halves and one button between them.', 'One tap apart.', [s('Before', 36, 'Doing it all yourself'), s('After', 36, 'Doing the part you like'), s('Button', 26, 'Call {name}')], { holds: true }),
  t('sent', 'ad', 'Photo in the chat', 'A short chat with your photo sent in the middle. No words needed from you.', 'Sent. Delivered.', [s('They ask', 60, 'Did it get done?'), s('You answer', 60, 'See for yourself.'), s('They reply', 40, 'Oh. *Wow.*'), s('On the picture, when there is no photo', 24, 'All done')], { holds: true }),
  t('rings', 'ad', 'Daily goals', 'Three rings, almost closed. Write each line as Goal | how it went.', 'Rings closed.', [s('Top line', 30, 'Today, so far'), s('Goal', 44, 'Work you love | Done'), s('Goal', 44, 'Paperwork | Not yours'), s('Goal', 44, 'Home on time | Nearly')]),
  t('choices', 'ad', 'Pick one', 'An old computer window with four choices. The last one is clicked.', 'Choose wisely.', [s('Question', 40, 'How do you want to do this?'), s('Choice', 24, 'Alone, at night'), s('Choice', 24, 'Next month'), s('Choice', 24, 'Never'), s('The one clicked', 24, 'With {name}')]),
  t('hello', 'ad', 'Hello, my name is', 'A name tag for you, your product or the problem you fix.', 'Nice to meet you.', [s('Top word', 12, 'Hello'), s('Under it', 24, 'my name is'), s('Written by hand', 40, 'The one who calls back')], { holds: true }),
  t('drip', 'ad', 'Straight to the vein', 'Your thing on a drip, for people who need it right now.', 'Slow drip. Fast help.', [s('Top line', 50, 'For *Monday* mornings'), s('On the bag', 24, '{name}'), s('Small print', 50, 'Take one. Feel looked after.')]),
  t('drive', 'ad', 'In 200 meters', 'A road, a dashboard and a screen that knows where to go.', 'You have arrived.', [s('Top line', 50, 'You know *the way*'), s('On the screen', 40, 'Turn left to {name}'), s('Under it', 40, 'You are nearly there')]),
  t('expect', 'meme', 'Expectation and reality', 'Two panels. The second one is the joke.', 'Every single week.', [s('Expectation', 60, 'Five minutes of admin'), s('Reality', 60, 'It is dark outside and you are still typing')]),
  t('buttons', 'meme', 'Two buttons', 'An impossible choice everyone in your trade makes daily.', 'The hardest decision of the day.', [s('First button', 40, 'Answer the phone'), s('Second button', 40, 'Finish the job'), s('Who is sweating', 40, 'Every owner at 10 AM')]),
  t('curve', 'meme', 'Beginner, expert, master', 'The beginner and the master agree. The one in the middle overthinks it.', 'It took ten years to get back to the start.', [s('Beginner and master say', 40, 'Just call them back'), s('The middle says', 110, 'We need a new tool, a new process and a meeting about the process')]),
  t('iceberg', 'meme', 'The iceberg', 'What customers see, and everything under it.', 'The part nobody sees.', [s('Above the water', 40, 'A finished job'), s('Just below', 50, 'Four quotes and two reschedules'), s('Deeper', 50, 'Chasing an invoice from March'), s('The bottom', 50, 'A spreadsheet called final v9')]),
  t('levels', 'meme', 'Levels of genius', 'Four ways to do one thing, from sensible to absurd.', 'Level four is not a joke. We have seen it.', [s('Level one', 50, 'Writing it in a notebook'), s('Level two', 50, 'A photo of the notebook'), s('Level three', 50, 'Texting the photo to yourself'), s('Level four', 50, 'Remembering it')]),
  t('starter', 'meme', 'Starter pack', 'Four things that give someone away.', 'Tag someone who owns all four.', [s('Whose pack', 40, 'The new business owner'), s('One', 34, 'Six unread voicemails'), s('Two', 34, 'A pen that does not work'), s('Three', 34, 'Cold coffee, twice'), s('Four', 34, 'A logo made at midnight')]),
  t('pie', 'meme', 'Where the day goes', 'A chart that is honest about time.', 'Checked the numbers. They hold up.', [s('Title', 50, 'My working day'), s('Big slice', 34, 'Looking for that one email'), s('Small slice', 34, 'The actual job')]),
  t('receipt', 'meme', 'The receipt', 'What doing it yourself really costs.', 'Keep this for your records.', [s('Title', 34, 'Doing it yourself'), s('Item and price', 44, 'Videos watched | 6 hours'), s('Item and price', 44, 'Trips to the store | 4'), s('Item and price', 44, 'Arguments | 1'), s('Total', 40, 'Call us anyway')]),
  t('nobody', 'meme', 'Nobody asked', 'Someone does something nobody asked for.', 'We feel seen.', [s('Who does it', 40, 'Business owners at 11 PM'), s('What they do', 70, 'Redesigning the logo one more time')], { picture: true }),
  t('alerts', 'meme', 'The phone lights up', 'Three messages that arrive at the worst moment.', 'Day off, they said.', [s('Time', 8, '5:58'), s('Message', 60, 'Quick question'), s('Message', 60, 'Are you still open?'), s('Message', 60, 'I am outside')]),
  t('save', 'post', 'Save this list', 'Something useful in five lines. The best all-round post in the data.', 'Save this for later. What would you add?', [s('Title', 60, '{topic}'), s('Line', 60, 'Write the first thing here'), s('Line', 60, 'Then the second'), s('Line', 60, 'And the third'), s('Line', 60, 'One people forget'), s('Line', 60, 'The one that matters most')], { evidence: 'Lists people save had the best bookmark rate of any common post type in a study of 1,209 posts on X (ligosocial.com, 2026).' }),
  t('map', 'post', 'Show the whole process', 'Your process as a folder tree. People copy it.', 'How we do it, start to finish.', [s('Title', 40, 'How we run a job'), s('Step', 44, 'Day 1: answer within the hour'), s('Step', 44, 'Day 2: send a fixed price'), s('Step', 44, 'Day 5: do the work'), s('Step', 44, 'Day 6: send photos'), s('Step', 44, 'Day 30: check it still works')], { evidence: 'Posts like this did 4.87 times the author’s usual likes in that study, though only 7 posts used it.' }),
  t('old-new', 'post', 'Old way, new way', 'Two columns. Say what is finished, then what replaces it.', 'Pick a side.', [s('Old way, title', 24, 'The old way'), s('Old', 44, 'Five tools that do not talk'), s('Old', 44, 'Answers after a week'), s('New way, title', 24, '{name}'), s('New', 44, 'One place for everything'), s('New', 44, 'Answers the same day')]),
  t('number', 'post', 'One big number', 'A true number and what it means.', 'Read that again.', [s('Number', 10, '24'), s('What it is', 90, 'Say what this number counts, and where it comes from')], { evidence: 'Surprising data was the second strongest opening among 1,075 launch videos on X (forkoff.xyz, 2026).' }),
  t('take', 'post', 'One strong opinion', 'A single sentence people will argue with.', 'Change our mind.', [s('Your opinion', 130, 'The best marketing is *answering the phone.*'), s('Who says so', 40, '{name}')]),
  t('texts', 'post', 'The text thread', 'A short conversation that sells without selling.', 'A normal Tuesday.', [s('Customer', 80, '{doubt}'), s('You', 80, '{answer}'), s('Customer', 80, 'That is it?'), s('You', 80, 'That is it.')]),
  t('photo', 'post', 'Photo and one line', 'Your own picture with a headline over it.', '{action}', [s('Headline', 70, 'Made *this week*'), s('Small line', 60, '{name}')], { picture: true }),
  t('launch', 'post', 'We made a thing', 'A launch post with the result first.', '{action}', [s('What is new', 60, '{benefit}'), s('One line about it', 90, '{what}'), s('What to do', 40, '{action}')], { evidence: 'Launch posts did 2.62 times the author’s usual likes in the same study of posts on X.' }),
  t('top-bottom', 'meme', 'Your photo, top and bottom', 'The classic: a line above and a line below your own picture.', 'Tell me this is not you.', [s('Top', 60, 'When the customer says'), s('Bottom', 60, 'It should only take a minute')], { picture: true }),
  t('caption-bar', 'meme', 'Caption over your photo', 'A white bar with the joke, your picture under it.', 'Every time.', [s('Caption', 110, 'Me explaining that we are fully booked, for the third time today')], { picture: true }),
  t('two-up', 'post', 'Before and after', 'Two of your photos side by side. The most shared proof there is.', 'Same place, same day.', [s('First label', 24, 'Before'), s('Second label', 24, 'After')], { picture: true, pair: true }),
  t('review', 'post', 'A real review', 'A customer’s exact words, large. No photo needed.', 'In their words.', [s('The review, exactly as written', 150, 'Paste a real review here'), s('Who wrote it', 60, 'Customer name')]),
  t('quote-photo', 'post', 'Review on your photo', 'A real review, word for word, over your work.', 'In their words.', [s('The review, exactly as written', 140, 'Paste a real review here'), s('Who wrote it', 30, 'Customer name')], { picture: true }),
  t('price-photo', 'post', 'Photo with a price', 'Your product with its price on it.', '{action}', [s('What it is', 50, 'This week'), s('Price', 10, '$00'), s('Small line', 60, '{action}')], { picture: true }),
  t('announce', 'post', 'Announcement', 'Your photo on top, the news underneath.', '{action}', [s('The news', 50, 'Now open Saturdays'), s('Details', 90, '9 to 2, starting this week'), s('What to do', 30, '{action}')], { picture: true }),
  t('polaroid', 'post', 'Snapshot', 'Your photo in a white frame with a handwritten line.', 'A good day.', [s('Handwritten line', 40, 'Friday, 4pm. Done!')], { picture: true }),
  t('big-words', 'post', 'Big words on a photo', 'A sale, an opening or a date, large across your picture.', '{action}', [s('Big words', 30, 'This weekend'), s('Small line', 60, '{name}')], { picture: true }),
];
export const template = (id: string) => TEMPLATES.find((x) => x.id === id) ?? TEMPLATES[0]!;

const line = (max: number) => z.string().trim().max(max);
export const Card = z.object({
  template: z.string().refine((id) => TEMPLATES.some((x) => x.id === id), 'Pick a layout from the list'), lines: z.array(line(160)).max(8), caption: line(2200).default(''),
  size: z.enum(Object.keys(SIZES) as [CardSize, ...CardSize[]]).default('square'), tone: z.enum(['light', 'dark', 'bold']).default('light'), asset: z.string().max(80).default(''), asset2: z.string().max(80).default(''), photo: Photo.default(() => Photo.parse({})),
  /** How the layout's own words look. */
  type: z.object({ scale: z.number().min(0.6).max(1.6).default(1), align: z.enum(['', 'left', 'center', 'right']).default(''), color: z.union([z.literal(''), z.string().regex(/^#[0-9a-fA-F]{6}$/)]).default('') }).default({ scale: 1, align: '', color: '' }),
  /** Words added on top and dragged into place. x and y are percentages. */
  extras: z.array(z.object({ text: line(120), x: z.number().min(0).max(100), y: z.number().min(0).max(100), size: z.number().min(20).max(260).default(80), color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#ffffff') })).max(6).default([]),
  /** Shows the business name in the corner. */ signed: z.boolean().default(true),
});
export type Card = z.infer<typeof Card>;

/** A finished first draft in the business's own words where we have them. */
export function draftCard(id: string, brand: Brand): Card {
  const x = template(id), { map } = values(brand, Brief.parse({})), fill = (text: string, max: number) => { const v = text.replace(/\{(\w+)\}/g, (_, k: string) => map[k] ?? '').trim(); return v.length <= max ? v : v.slice(0, max).replace(/\s+\S*$/, ''); };
  return Card.parse({ template: x.id, lines: x.slots.map((k) => fill(k.sample, k.max)), caption: fill(x.caption, 2200), tone: ['take', 'number', 'launch', 'iceberg'].includes(id) ? 'bold' : ['alerts', 'nobody', 'curve'].includes(id) ? 'dark' : 'light' });
}
/** Common ways a picture post goes wrong, checked before it is posted. */
export function cardNotes(card: Card): string[] {
  const x = template(card.template), words = card.lines.join(' ').split(/\s+/).filter(Boolean).length;
  return [
    ...(x.picture && !card.asset ? ['Add your own photo. This layout needs one.'] : []),
    ...(x.pair && card.asset && !card.asset2 ? ['Add the second photo.'] : []),
    ...((card.template === 'claim' || (card.template === 'price-photo' && card.asset)) && card.lines[1] === '$00' ? ['Put in your real price.'] : []),
    ...((card.template === 'review' || (card.template === 'quote-photo' && card.asset)) && card.lines[0] === 'Paste a real review here' ? ['Paste a real review, word for word.'] : []),
    ...card.lines.flatMap((l, i) => (!l && x.slots[i] ? [`"${x.slots[i]!.label}" is empty.`] : [])),
    ...(words > 60 ? ['That is a lot to read on a phone. Try to cut it in half.'] : []),
    ...(card.template === 'number' && /^24$/.test(card.lines[0] ?? '') ? ['24 is only a sample. Put in your own number, and be ready to show where it comes from.'] : []),
    ...(card.caption.length > 280 ? [`The text is ${card.caption.length} characters. A free X account stops at 280.`] : []),
  ];
}
