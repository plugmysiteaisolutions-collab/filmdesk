/** What to point the phone at for each part of each workflow, and other first lines to try. */
const SHOTS: Record<string, Record<string, string>> = {
  price: { Hype: 'The broken or old thing, close up, before you touch it.', Price: 'You or your van at the job, so the figure has a face.', Items: 'The parts and tools laid out in one shot.', Split: 'The thing that makes a job harder: the tight space, the long run.', Limits: 'The surface or part you do not repair.', Outro: 'The finished job, clean, or your team by the van.' },
  'after-call': { Hype: 'A hand holding a ringing or dialling phone.', First: 'You reading or answering a message.', Then: 'The person they will meet, smiling at the camera.', 'At the door': 'Arriving at a door, shoes and bag visible.', Last: 'The finished job and a clean floor.', Outro: 'Your van, shop front or team.' },
  openings: { Hype: 'The empty chair or station, ready to go.', Dates: 'Your booking screen or a paper diary.', Details: 'Your work on a real client, with their OK.', Outro: 'You looking up and smiling at the camera.' },
  board: { Hype: 'The counter or the board, first thing in the day.', Items: 'Each dish from above, in window light.', Dates: 'The door with the open sign.', Outro: 'Someone handing food over the counter.' },
  'result-first': { Result: 'The finished result, filling the screen.', Demo: 'A screen recording of the simple case.', Harder: 'A screen recording of the hard case, uncut.', Name: 'Your logo or the app’s home screen.', Items: 'One screenshot that shows several uses.', Limits: 'The place where it stops, shown plainly.', Price: 'Your pricing screen.', Outro: 'Hands typing into it.' },
  shipped: { Hype: 'Your team or your desk.', First: 'A screen recording of the first new thing.', Second: 'A screen recording of the second.', Third: 'A screen recording of the third.', Next: 'A sketch or note of what is coming.', Outro: 'You, asking the question to camera.' },
  hiring: { Hype: 'The person doing the job right now, with their OK.', Hours: 'The clock, the rota or the door at opening time.', 'A shift': 'Three short clips from a real shift.', Limits: 'The hardest moment of the day, as it is.', Items: 'The crew on a break.', Must: 'Someone arriving and clocking in.', Outro: 'The team waving at the camera.' },
  reviews: { Hype: 'The thing the customer praised.', Review: 'The finished job for that customer, with their OK.', 'Second review': 'A second finished job.', 'Third review': 'A third finished job.', Number: 'Your review page on a phone.', Outro: 'Your team or shop front.' },
  'on-the-ticket': { Hype: 'A phone showing the message, with the name hidden.', Details: 'The unit or item as you found it.', Guess: 'A close look at the suspect part, before the answer.', Reveal: 'The cause itself, close up.', Items: 'Your hands doing the work.', Outro: 'It working again.' },
  'not-for': { Hype: 'You, straight to camera, no smile yet.', Limits: 'You shaking your head, or a rushed job.', Split: 'You leaning in.', Items: 'A happy customer or finished work, with their OK.', Price: 'A written quote or plan.', Outro: 'Your team at work.' },
  guess: { Hype: 'The thing the question is about.', Guess: 'The three choices side by side.', Reveal: 'The right one, close up.', Premise: 'Your hands showing the check.', Outro: 'You, to camera.' },
  dish: { Hype: 'The finished dish, steam and all.', Items: 'Each layer as it goes on, from the side.', Price: 'The plate on the table.', Dates: 'The sign or board with the day on it.', Outro: 'The first bite.' },
  listed: { Hype: 'The front of the property in good light.', Items: 'One shot for each of the three reasons.', Price: 'The best room, wide.', Dates: 'The front door opening.', Outro: 'You at the door with the keys.' },
  meet: { Hype: 'A front door from inside.', Name: 'Their face, at eye level, with their OK.', Details: 'Them at work, hands visible.', Then: 'Them doing the habit.', Outro: 'Them arriving with a wave.' },
  'last-call': { Hype: 'A calendar or clock.', Details: 'The thing that is ending.', Dates: 'The date written large.', Outro: 'Where to get it: the door, the screen, the till.' },
  milestone: { Hype: 'The team holding the number on a card.', Premise: 'An old photo from the start.', Items: 'Customers or work today.', Then: 'You thanking someone by name, to camera.', Outro: 'The team waving.' },
};
export const shotFor = (workflow: string, part: string) => SHOTS[workflow]?.[part] ?? '';

/** Other first lines to test. A line that names an unanswered question is left out. */
const OPENINGS: Record<string, string[]> = {
  price: ['Getting quotes for a *{job}*?', '{job}: the *real numbers*'],
  'after-call': ['Never called us? *Read this.*', 'What happens *after hello*'],
  openings: ['Got *a free hour?*', 'Need a *{service}* this week?'],
  board: ['Hungry? *Read the board.*', '{day} is *sorted*'],
  'result-first': ['Watch it make *{result}*', 'Start with *the result*'],
  shipped: ['You asked. We *built it.*', '*{month}*, in one short video'],
  hiring: ['Looking for work? *{role}*', '*{pay}*. Here is the job.'],
  reviews: ['We did not *write this*', 'Ask our *customers*'],
  'on-the-ticket': ['Heard this *one before?*', 'One call. *One cause.*'],
  'not-for': ['We might *say no*', 'Before you hire us, *stop*'],
  guess: ['Most people *guess wrong*', 'Can you *pick it?*'],
  dish: ['Watch it *get built*', 'Today it is *{dish}*'],
  listed: ['Would you *live here?*', 'Three reasons to see *{home}*'],
  meet: ['Before we knock, *meet {person}*', 'A face, *not a van*'],
  'last-call': ['Do not *miss this*', '*{thing}* ends soon'],
  milestone: ['We made it to *{mark}*', 'This one is *because of you*'],
};
export const otherOpenings = (workflow: string) => OPENINGS[workflow] ?? [];
