import { z } from 'zod';
import { values } from './draft.ts';
import { type Brand, Brief } from './schema.ts';

/** A picture post or a meme: a layout, the words in it, and the text that goes above it. Every layout is drawn here, so there is no borrowed picture to license. */
export const SIZES = { square: { name: 'Square', w: 1080, h: 1080 }, tall: { name: 'Tall 4:5', w: 1080, h: 1350 }, wide: { name: 'Wide 16:9', w: 1600, h: 900 } } as const;
export type CardSize = keyof typeof SIZES;
export const TONES = { light: 'Light', dark: 'Dark', bold: 'Bold color' } as const;

type Slot = { label: string; max: number; sample: string };
export type Template = { id: string; name: string; kind: 'meme' | 'post'; use: string; slots: Slot[]; caption: string; picture?: boolean; evidence?: string };
const s = (label: string, max: number, sample: string): Slot => ({ label, max, sample });
const t = (id: string, kind: Template['kind'], name: string, use: string, caption: string, slots: Slot[], more: Partial<Template> = {}): Template => ({ id, kind, name, use, caption, slots, ...more });

export const TEMPLATES: Template[] = [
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
];
export const template = (id: string) => TEMPLATES.find((x) => x.id === id) ?? TEMPLATES[0]!;

const line = (max: number) => z.string().trim().max(max);
export const Card = z.object({
  template: z.string().refine((id) => TEMPLATES.some((x) => x.id === id), 'Pick a layout from the list'), lines: z.array(line(160)).max(8), caption: line(2200).default(''),
  size: z.enum(Object.keys(SIZES) as [CardSize, ...CardSize[]]).default('square'), tone: z.enum(['light', 'dark', 'bold']).default('light'), asset: z.string().max(80).default(''), /** Shows the business name in the corner. */ signed: z.boolean().default(true),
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
    ...card.lines.flatMap((l, i) => (!l && x.slots[i] ? [`"${x.slots[i]!.label}" is empty.`] : [])),
    ...(words > 60 ? ['That is a lot to read on a phone. Try to cut it in half.'] : []),
    ...(card.template === 'number' && /^24$/.test(card.lines[0] ?? '') ? ['24 is only a sample. Put in your own number, and be ready to show where it comes from.'] : []),
    ...(card.caption.length > 280 ? [`The text is ${card.caption.length} characters. A free X account stops at 280.`] : []),
  ];
}
