import { z } from 'zod';
import { Brand, Brief, Film, Scene, type VisualType } from './schema.ts';
import { otherOpenings } from './filming.ts';

/**
 * Scene-by-scene workflows. Each has its own questions and its own order of parts, and each part sets up the next.
 * A part whose answer is missing is left out, never filled in: prices, reviews, numbers and dates come only from the owner.
 */
export type Ask = { id: string; label: string; example: string; list?: number; optional?: boolean };
/** `{id}` in words is replaced by that answer. A step that mentions an unanswered optional question is dropped. */
export type Step = { part: string; seconds: number; visual: VisualType; headline: string; sub?: string; items?: string[]; why: string };
export type Workflow = { id: string; name: string; for: string; goal: Film['brief']['goal']; asks: Ask[]; steps: Step[] };

export const WORKFLOWS: Workflow[] = [
  { id: 'price', name: 'Price, line by line', for: 'Trades, cleaners, detailers, salons, studios', goal: 'leads',
    asks: [{ id: 'job', label: 'One job you price often', example: 'water heater swap' }, { id: 'range', label: 'What it usually costs', example: '$900 to $1,400' }, { id: 'lines', label: 'What is in the price, one per line', example: 'Unit\nLabor\nPermit\nHaul-away', list: 6 }, { id: 'spread', label: 'What makes it cost more', example: 'Moving it to the garage', optional: true }, { id: 'out', label: 'What is not included', example: 'Drywall repair', optional: true }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: 'What does a *{job}* cost?', why: 'Names one job, so the right viewer stays for the figure.' },
      { part: 'Price', seconds: 5, visual: 'offer', headline: 'Usually *{range}*', items: ['{range}', '{job}'], why: 'Answering first earns the time to explain.' },
      { part: 'Items', seconds: 8, visual: 'cards', headline: 'What is *in it*', items: ['{lines}'], why: 'The total now has reasons.' },
      { part: 'Split', seconds: 5, visual: 'words', headline: 'Costs more: *{spread}*', why: 'Explaining the range raises what else is extra.' },
      { part: 'Limits', seconds: 4, visual: 'words', headline: 'Not included: *{out}*', why: 'Being open about what is left out makes the quote believable.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Get *your number.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'after-call', name: 'After you call', for: 'Contractors, clinics, repair, any booked service', goal: 'bookings',
    asks: [{ id: 'reply', label: 'How fast you answer or text back', example: 'within an hour' }, { id: 'who', label: 'Who comes, or who they meet', example: 'Sam, our lead technician' }, { id: 'fee', label: 'What the first visit costs', example: 'a $49 visit fee' }, { id: 'finish', label: 'How a job ends', example: 'We clean up, then you pay' }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'phones', headline: 'You press call. *Then what?*', why: 'Opens a gap only the steps can close.' },
      { part: 'First', seconds: 5, visual: 'words', headline: 'We answer *{reply}*', why: 'Shows there is an order to follow.' },
      { part: 'Then', seconds: 5, visual: 'booking', headline: 'We agree a *time*', sub: 'You will meet {who}', items: ['Your time'], why: 'A named person leads to the visit.' },
      { part: 'At the door', seconds: 5, visual: 'chat', headline: 'Look first, *price second.*', items: ['What if I say no?', 'Then you pay {fee}. That is it.'], why: 'Takes away the fear of pressure.' },
      { part: 'Last', seconds: 4, visual: 'words', headline: '*{finish}*', why: 'The path is complete, so starting it is easy.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Start at *step one.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'openings', name: 'Open slots this week', for: 'Salons, barbers, tutors, detailers, trainers', goal: 'bookings',
    asks: [{ id: 'slots', label: 'Times that are really open, one per line', example: 'Tue 2:00\nThu 9:30\nFri 4:15', list: 4 }, { id: 'service', label: 'What the time is for', example: 'Cut and color' }],
    steps: [
      { part: 'Hype', seconds: 2, visual: 'words', headline: '*Open times* this week', why: 'True scarcity makes people look for theirs.' },
      { part: 'Dates', seconds: 5, visual: 'cards', headline: 'Pick *one*', items: ['{slots}'], why: 'A time that fits raises the question of what for.' },
      { part: 'Details', seconds: 3, visual: 'words', headline: '*{service}*', why: 'Removes the last question.' },
      { part: 'Outro', seconds: 3, visual: 'logo', headline: 'Reply with *your time.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'board', name: "Today's board", for: 'Restaurants, cafés, food trucks, farm stands', goal: 'sales',
    asks: [{ id: 'day', label: 'Which day', example: 'Thursday' }, { id: 'menu', label: "Today's items with prices, one per line", example: 'Tomato soup $7\nShort rib sandwich $14', list: 4 }, { id: 'hours', label: 'Until when', example: 'Lunch until 3' }, { id: 'place', label: 'Where you are', example: 'Corner of Main and 4th', optional: true }],
    steps: [
      { part: 'Hype', seconds: 2, visual: 'words', headline: '*{day}* at the counter', why: 'A day says this is fresh.' },
      { part: 'Items', seconds: 5, visual: 'cards', headline: "Today's *board*", items: ['{menu}'], why: 'Reading the list leads to how long it lasts.' },
      { part: 'Dates', seconds: 3, visual: 'words', headline: '*{hours}*', sub: '{place}', why: 'A deadline makes it something to act on.' },
      { part: 'Outro', seconds: 3, visual: 'logo', headline: 'Come *hungry.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'result-first', name: 'Result first, then harder', for: 'Software, AI tools, anything with a visible result', goal: 'launch',
    asks: [{ id: 'result', label: 'What it makes, in a few words', example: 'A quote from one sentence' }, { id: 'easy', label: 'The simple case', example: 'Type the job and watch it fill in' }, { id: 'hard', label: 'A harder case it really handles', example: 'A blurry photo of a receipt' }, { id: 'uses', label: 'Other uses, one per line', example: 'Quotes\nInvoices\nJob notes', list: 4 }, { id: 'limit', label: 'Something it cannot do yet', example: 'No handwriting yet', optional: true }, { id: 'cost', label: 'Price', example: '$12 a month', optional: true }],
    steps: [
      { part: 'Result', seconds: 3, visual: 'words', headline: '*{result}*', why: 'Seeing the result raises the question of how.' },
      { part: 'Demo', seconds: 8, visual: 'website', headline: '{easy}', why: 'Once understood, they doubt it on real cases.' },
      { part: 'Harder', seconds: 8, visual: 'website', headline: 'Harder: *{hard}*', why: 'Handling a hard case earns the name.' },
      { part: 'Name', seconds: 4, visual: 'logo', headline: 'That is *{name}*', why: 'The name lands after the proof.' },
      { part: 'Items', seconds: 7, visual: 'cards', headline: 'And *more*', items: ['{uses}'], why: 'Breadth raises where it stops.' },
      { part: 'Limits', seconds: 4, visual: 'words', headline: '*{limit}*', why: 'Candor makes the price easier to accept.' },
      { part: 'Price', seconds: 3, visual: 'offer', headline: '*{cost}*', items: ['{cost}', '{name}'], why: 'The last fact needed.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Try your *hardest one.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'shipped', name: 'Shipped this month', for: 'Software and apps, or shops adding services', goal: 'retention',
    asks: [{ id: 'month', label: 'Month', example: 'December' }, { id: 'one', label: 'First new thing', example: 'Export any report to CSV' }, { id: 'two', label: 'Second', example: 'Repeat a job weekly', optional: true }, { id: 'three', label: 'Third', example: 'Dark mode', optional: true }, { id: 'next', label: 'What comes next', example: 'Offline notes', optional: true }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: 'New in *{month}*', why: 'Promises a short, useful watch.' },
      { part: 'First', seconds: 6, visual: 'website', headline: '{one}', why: 'Progress pulls to the next one.' },
      { part: 'Second', seconds: 6, visual: 'website', headline: '{two}', why: 'The same rhythm keeps them.' },
      { part: 'Third', seconds: 6, visual: 'website', headline: '{three}', why: 'With the list done, they look ahead.' },
      { part: 'Next', seconds: 4, visual: 'words', headline: 'Next: *{next}*', why: 'A reason to come back.' },
      { part: 'Outro', seconds: 3, visual: 'logo', headline: "Tell us *what's missing.*", sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'hiring', name: 'The job, honestly', for: 'Small employers, trades, restaurants, care', goal: 'hiring',
    asks: [{ id: 'role', label: 'The job', example: 'Line cook' }, { id: 'pay', label: 'Pay', example: '$20 to $23 an hour' }, { id: 'hours', label: 'Days and hours', example: 'Four days, closed Sundays' }, { id: 'shift', label: 'A shift, one moment per line', example: '2 p.m. prep\n6 p.m. rush\n10 p.m. close', list: 4 }, { id: 'hard', label: 'The hard part, honestly', example: 'Hot and loud on Fridays' }, { id: 'get', label: 'What they get, one per line', example: 'Paid breaks\nReal training', list: 4 }, { id: 'must', label: 'Must-haves', example: 'Show up on time' }, { id: 'apply', label: 'How to apply', example: 'Text COOK to 415 555 0100' }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: '{role}, *{pay}*', why: 'Pay first holds the people it suits.' },
      { part: 'Hours', seconds: 4, visual: 'words', headline: '*{hours}*', why: 'If it fits their life, they ask what the day is like.' },
      { part: 'A shift', seconds: 10, visual: 'cards', headline: 'A real *shift*', items: ['{shift}'], why: 'A real day brings up the hard part.' },
      { part: 'Limits', seconds: 5, visual: 'words', headline: '*{hard}*', sub: 'The honest part', why: 'Honesty makes the good parts believable.' },
      { part: 'Items', seconds: 6, visual: 'cards', headline: 'What you *get*', items: ['{get}'], why: 'With interest up, they ask what is needed.' },
      { part: 'Must', seconds: 4, visual: 'words', headline: '*{must}*', sub: 'What we need from you', why: 'They check themselves.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: '*{apply}*', why: 'One step to apply.' },
    ] },
  { id: 'reviews', name: 'Wall of real reviews', for: 'Any business with written reviews', goal: 'leads',
    asks: [{ id: 'phrase', label: 'A short phrase a customer really wrote', example: 'They texted a photo first' }, { id: 'r1', label: 'First review, word for word', example: 'Paste it exactly as written' }, { id: 'n1', label: 'Who wrote it', example: 'Dana R.' }, { id: 'r2', label: 'Second review', example: 'Word for word', optional: true }, { id: 'n2', label: 'Who wrote it', example: 'Luis M.', optional: true }, { id: 'r3', label: 'Third review', example: 'Word for word', optional: true }, { id: 'n3', label: 'Who wrote it', example: 'Priya S.', optional: true }, { id: 'rating', label: 'Rating, count and date', example: '4.8 from 132 reviews, December 2026', optional: true }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: '“*{phrase}*”', why: 'A specific phrase makes people want the source.' },
      { part: 'Review', seconds: 4, visual: 'review', headline: 'In their *words*', items: ['{r1}', '{n1}'], why: 'One could be luck, so show another.' },
      { part: 'Second review', seconds: 4, visual: 'review', headline: 'And *again*', items: ['{r2}', '{n2}'], why: 'A pattern forms.' },
      { part: 'Third review', seconds: 4, visual: 'review', headline: 'And *again*', items: ['{r3}', '{n3}'], why: 'The pattern asks for the total.' },
      { part: 'Number', seconds: 3, visual: 'words', headline: '*{rating}*', why: 'The total settles it.' },
      { part: 'Outro', seconds: 3, visual: 'logo', headline: 'Be the *next one.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'on-the-ticket', name: 'One job, on the ticket', for: 'Trades, auto repair, IT support, tailoring', goal: 'leads',
    asks: [{ id: 'said', label: 'What the customer said was wrong', example: 'It is making that noise again' }, { id: 'clues', label: 'What you knew before looking', example: 'Older unit, running nonstop' }, { id: 'cause', label: 'What it turned out to be', example: 'A clogged drain line' }, { id: 'work', label: 'What you did, one step per line', example: 'Cleared the line\nFlushed it\nTested it', list: 4 }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'chat', headline: 'The *message*', items: ['{said}'], why: 'A real symptom makes people want the diagnosis.' },
      { part: 'Details', seconds: 3, visual: 'words', headline: '*{clues}*', why: 'Sets the clues.' },
      { part: 'Guess', seconds: 3, visual: 'words', headline: 'What would *you* check?', why: 'A guess holds them to the reveal.' },
      { part: 'Reveal', seconds: 5, visual: 'words', headline: 'It was *{cause}*', why: 'Knowing the cause raises how much work it was.' },
      { part: 'Items', seconds: 6, visual: 'cards', headline: 'What we *did*', items: ['{work}'], why: 'A finished job invites their own.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Got a problem? *Describe it.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'not-for', name: 'Who this is not for', for: 'Consultants, agencies, gyms, premium services', goal: 'leads',
    asks: [{ id: 'what', label: 'What you sell', example: 'website builds' }, { id: 'no', label: 'When you are the wrong choice, one per line', example: 'You need it by Friday\nYou want the cheapest', list: 3 }, { id: 'yes', label: 'When you are the right one, one per line', example: 'You want one owner\nYou want a written plan', list: 3 }, { id: 'from', label: 'Starting price', example: 'From $2,000', optional: true }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: "Please *don't buy* {what} yet.", why: 'The reversal makes them ask why.' },
      { part: 'Limits', seconds: 7, visual: 'cards', headline: 'Not if this is *you*', items: ['{no}'], why: 'Ruling people out builds trust.' },
      { part: 'Split', seconds: 3, visual: 'words', headline: 'But if this *is* you', why: 'Sets up the fit list.' },
      { part: 'Items', seconds: 6, visual: 'cards', headline: 'We fit *when*', items: ['{yes}'], why: 'They have now chosen themselves.' },
      { part: 'Price', seconds: 3, visual: 'words', headline: '*{from}*', why: 'The last filter.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Sound like *you?*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'guess', name: 'Guess before we tell you', for: 'Experts, retail, education, food', goal: 'awareness',
    asks: [{ id: 'q', label: 'A question with one checkable answer', example: 'What wastes the most water?' }, { id: 'choices', label: 'Three choices, one per line', example: 'A dripping tap\nA running toilet\nA long shower', list: 3 }, { id: 'answer', label: 'The right answer', example: 'A running toilet' }, { id: 'tip', label: 'How to check it yourself', example: 'Put dye in the tank and wait ten minutes' }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: '*{q}*', why: 'A question invites a private answer.' },
      { part: 'Guess', seconds: 5, visual: 'cards', headline: 'Take a *guess*', items: ['{choices}'], why: 'A guess needs the result.' },
      { part: 'Reveal', seconds: 4, visual: 'words', headline: 'It is *{answer}*', why: 'The answer needs a reason.' },
      { part: 'Premise', seconds: 4, visual: 'words', headline: '*{tip}*', why: 'Something worth saving.' },
      { part: 'Outro', seconds: 3, visual: 'logo', headline: 'Found one? *Tell us.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'dish', name: 'Dish, built in layers', for: 'Restaurants, cafés, bakeries, bars', goal: 'sales',
    asks: [{ id: 'dish', label: 'The dish', example: 'Tuesday sandwich' }, { id: 'layers', label: 'What goes in, one per line', example: 'Sourdough\nShort rib\nPickled onion', list: 4 }, { id: 'cost', label: 'Price', example: '$14' }, { id: 'when', label: 'When it is served', example: 'Tuesdays until we run out' }],
    steps: [
      { part: 'Hype', seconds: 2, visual: 'words', headline: 'Meet the *{dish}*', why: 'A name asks to be filled in.' },
      { part: 'Items', seconds: 8, visual: 'cards', headline: 'Built *like this*', items: ['{layers}'], why: 'Each layer raises appetite.' },
      { part: 'Price', seconds: 3, visual: 'offer', headline: '*{cost}*', items: ['{cost}', '{dish}'], why: 'Price known, only timing left.' },
      { part: 'Dates', seconds: 3, visual: 'words', headline: '*{when}*', why: 'Says when to come.' },
      { part: 'Outro', seconds: 3, visual: 'logo', headline: 'Come and *get it.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'listed', name: 'Just listed, three reasons', for: 'Agents and lettings', goal: 'leads',
    asks: [{ id: 'home', label: 'The property', example: 'Two bed on Elm Street' }, { id: 'reasons', label: 'Three true reasons to see it, one per line', example: 'South facing garden\nNew boiler\nFive minutes to the station', list: 3 }, { id: 'cost', label: 'Price', example: '$620,000' }, { id: 'viewing', label: 'When to view', example: 'Saturday 11 to 1' }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: 'Just listed: *{home}*', why: 'Names the place for the right buyer.' },
      { part: 'Items', seconds: 9, visual: 'cards', headline: 'Three *reasons*', items: ['{reasons}'], why: 'Reasons raise the question of price.' },
      { part: 'Price', seconds: 3, visual: 'offer', headline: '*{cost}*', items: ['{cost}', '{home}'], why: 'Answered, so they ask when.' },
      { part: 'Dates', seconds: 3, visual: 'words', headline: 'View *{viewing}*', why: 'A time to act on.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Come and *see it.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'meet', name: 'Meet who is coming to your door', for: 'Home services, care, cleaning', goal: 'bookings',
    asks: [{ id: 'person', label: 'Their first name (with their OK)', example: 'Sam' }, { id: 'job', label: 'What they do', example: 'lead technician' }, { id: 'since', label: 'How long they have done it', example: 'Nine years on the tools' }, { id: 'habit', label: 'Something they always do', example: 'Takes shoes off at the door' }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: 'Who is at *your door?*', why: 'A fair worry, named.' },
      { part: 'Name', seconds: 4, visual: 'words', headline: 'Meet *{person}*', sub: '{job}', why: 'A name makes it a person.' },
      { part: 'Details', seconds: 4, visual: 'words', headline: '*{since}*', why: 'Experience settles doubt.' },
      { part: 'Then', seconds: 5, visual: 'words', headline: '*{habit}*', why: 'A small habit is easy to believe.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Ask for *{person}.*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'last-call', name: 'Last call', for: 'Events, offers, seasonal sales', goal: 'sales',
    asks: [{ id: 'thing', label: 'What is ending', example: 'Early tickets' }, { id: 'left', label: 'How long is left', example: 'One day' }, { id: 'ends', label: 'Exactly when it ends', example: 'Friday at midnight' }, { id: 'how', label: 'How to get it', example: 'Book online' }],
    steps: [
      { part: 'Hype', seconds: 2, visual: 'words', headline: '*{left}* left', why: 'The count stops the scroll.' },
      { part: 'Details', seconds: 3, visual: 'words', headline: '*{thing}*', why: 'Says what is at stake.' },
      { part: 'Dates', seconds: 3, visual: 'words', headline: 'Ends *{ends}*', why: 'An exact time to act by.' },
      { part: 'Outro', seconds: 2, visual: 'logo', headline: '*{how}*', sub: '{action}', why: 'One clear next step.' },
    ] },
  { id: 'milestone', name: 'Milestone, and what it buys you', for: 'Startups and growing businesses', goal: 'awareness',
    asks: [{ id: 'mark', label: 'The milestone, true and specific', example: '500 jobs finished' }, { id: 'began', label: 'How it started', example: 'One van and a borrowed ladder' }, { id: 'gains', label: 'What customers get from it, one per line', example: 'Faster visits\nWeekend slots', list: 3 }, { id: 'thanks', label: 'Who you thank', example: 'Every neighbor who told a friend' }],
    steps: [
      { part: 'Hype', seconds: 3, visual: 'words', headline: '*{mark}*', why: 'The news first.' },
      { part: 'Premise', seconds: 5, visual: 'words', headline: '*{began}*', why: 'A start makes the number mean something.' },
      { part: 'Items', seconds: 8, visual: 'cards', headline: 'What it *means for you*', items: ['{gains}'], why: 'Turns your news into their gain.' },
      { part: 'Then', seconds: 4, visual: 'words', headline: 'Thank you, *{thanks}*', why: 'Credit where due.' },
      { part: 'Outro', seconds: 4, visual: 'logo', headline: 'Be part of *the next one.*', sub: '{action}', why: 'One clear next step.' },
    ] },
];
export const workflow = (id: string) => WORKFLOWS.find((w) => w.id === id);
/** Why each part is there, for a film made from a workflow. */
export const whyIn = (id: string, part: string) => workflow(id)?.steps.find((s) => s.part === part)?.why;

const lines = (v: string, max: number) => v.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, max);
/** What is still missing before a film can be made. */
export const unanswered = (w: Workflow, answers: Record<string, string>) => w.asks.filter((a) => !a.optional && !answers[a.id]?.trim()).map((a) => a.label);

/** The film, one scene for every part that has something true to say. */
export function workflowFilm(id: string, brand: Brand, answers: Record<string, string>, formats: string[] = ['reel']): Film {
  const w = workflow(id); if (!w) throw new Error('That workflow does not exist.');
  const left = unanswered(w, answers); if (left.length) throw new Error(`Still needed: ${left.join(', ')}.`);
  const own: Record<string, string> = { name: brand.name, action: z.string().catch('').parse(brand.action) || 'Get in touch' };
  const asked = new Map(w.asks.map((a) => [a.id, a])), value = (k: string) => (asked.has(k) ? (answers[k] ?? '').trim() : own[k] ?? '');
  const fill = (x: string) => x.replace(/\{(\w+)\}/g, (_, k: string) => value(k).replace(/\s+/g, ' '));
  const needs = (x: string) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
  const scenes: Scene[] = [];
  for (const s of w.steps) {
    // The small line is extra: it goes when its answer is missing, and the scene stays.
    if ([s.headline, ...(s.items ?? [])].flatMap(needs).some((k) => !value(k))) continue;
    const items = (s.items ?? []).flatMap((i) => { const a = asked.get(/^\{(\w+)\}$/.exec(i)?.[1] ?? ''); return a?.list ? lines(answers[a.id] ?? '', a.list) : [fill(i)]; }).map((x) => x.slice(0, 160));
    let visual = s.visual;
    if (visual === 'cards' && items.length < 2) visual = 'words';
    if (visual === 'cards' && items.length > 4) visual = 'tiles';
    const headline = fill(s.headline).slice(0, 140), small = s.sub && needs(s.sub).every(value) ? fill(s.sub).slice(0, 160) : '';
    // The line to say out loud: the words on screen, then the list they sit over. Nothing new is added.
    const said = [headline, ...(s.items && visual !== 'offer' ? items : [])].map((x) => x.replaceAll('*', '').replaceAll('|', ':').replace(/[.:,;]+$/, '').trim()).filter(Boolean);
    const voice = said.map((x) => (/[?!”"]$/.test(x) ? x : `${x}.`)).join(' ').slice(0, 400);
    // A scene lasts at least as long as its words take to read and to say.
    const count = (x: string) => x.replaceAll('*', '').split(/\s+/).filter(Boolean).length;
    const seconds = Math.min(20, Math.max(s.seconds, Math.ceil((0.6 + (count(headline) + count(small)) / 3.2) * 2) / 2, Math.ceil((count(voice) / 2.6) * 2) / 2));
    scenes.push(Scene.parse({ id: `w${scenes.length + 1}`, role: s.part, visual, headline, sub: small, items: visual === 'words' && s.visual === 'cards' ? [] : items, seconds, tone: scenes.at(-1)?.tone === 'dark' ? 'light' : 'dark', voice }));
  }
  scenes.at(-1)!.tone = 'bold';
  // What the owner typed counts as fact when the film is checked.
  const notes = w.asks.map((a) => (answers[a.id] ?? '').trim()).filter(Boolean).join('. ').slice(0, 1000);
  // The text to post with it: what the film says, in the owner's own words.
  const caption = [...new Set(scenes.map((x) => x.voice))].slice(0, -1).concat(`${own.action}.`.replace(/([.!?])\.$/, '$1')).join('\n').slice(0, 2200);
  return Film.parse({ title: `${w.name}: ${brand.name}`.slice(0, 120), workflow: w.id, scenes, caption, hooks: otherOpenings(w.id).filter((x) => needs(x).every(value)).map((x) => fill(x).slice(0, 140)), brief: Brief.parse({ structure: 'problem-solution', goal: w.goal, seconds: Math.max(6, Math.round(scenes.reduce((n, x) => n + x.seconds, 0))), formats, topic: w.name, notes, action: own.action!.slice(0, 120) }) });
}
