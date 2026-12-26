/** Each story told as a loop: stakes, a big question, a head fake, the turn, and a re-hook. Our own lines; the situations are made up. */
export type Lines = [stakes: string, question: string, fake: string, turn: string, rehook: string];
export const LOOPS: Record<string, Lines> = {
  local: ['The pipe burst. *Guests at seven.*', 'Who *picks up* at five?', 'The cheapest one? *No.*', 'The one you can *book now.*', 'Fixed. *But what did it cost?*'],
  food: ['Six friends. *No table.*', 'Where do *six people* fit tonight?', 'The famous place? *Full.*', 'The one that *answers first.*', 'Table booked. *Now who is ordering?*'],
  shop: ['The gift is due Friday. *Still nothing.*', 'What can *arrive in time?*', 'Another tab? *No.*', 'The shop with a *clear answer.*', 'Ordered. *Will they love it?*'],
  app: ['Payroll is tonight. *Two sheets disagree.*', 'Which one is *right?*', 'The newest file? *Not quite.*', 'The one *everyone shares.*', 'Payroll sent. *What about next week?*'],
  care: ['It started aching. *The trip is Monday.*', 'Wait it out, *or get seen?*', 'Wait it out? *Bad bet.*', 'Book the *first open time.*', 'Seen. *So what comes next?*'],
  company: ['Four sites. One deadline. *Nobody owns it.*', 'Who do you *call first?*', 'A fourth supplier? *No.*', 'One partner for *the whole job.*', 'Signed. *Now can you see it?*'],
  property: ['The lease ends soon. *No place yet.*', 'Which listing is *still real?*', 'The prettiest photos? *Gone.*', 'The office that *replies today.*', 'Seen it. *Who else wants it?*'],
  auto: ['Warning light on. *Long drive tomorrow.*', 'Drive it, *or stop?*', 'Ignore it? *Costly guess.*', 'Get it *checked today.*', 'Checked. *When is it due again?*'],
  event: ['Saturday is coming. *No plan.*', 'What still *has space?*', 'Just turn up? *Sold out.*', 'Hold your *place first.*', 'You are in. *Who are you bringing?*'],
  advice: ['A tax letter. *Date circled.*', 'What happens *if you miss it?*', 'Leave it in the drawer? *No.*', 'Show it to *someone who knows.*', 'Sorted. *What about next year?*'],
  build: ['Family arrives in June. *No kitchen.*', 'Can it be *done in time?*', 'Do it yourself? *Risky.*', 'Start with a *site visit.*', 'Dates agreed. *What could slip?*'],
  cleaning: ['Guests Friday. *House not ready.*', 'When would *you* even clean it?', 'Stay up late? *No.*', 'Hand it to *a crew.*', 'Spotless. *But next week?*'],
  garden: ['Party on Sunday. *Grass at the knee.*', 'One weekend. *Is it enough?*', 'Borrow a mower? *Not this one.*', 'Book the *crew instead.*', 'Cut. *Who keeps it that way?*'],
  fitness: ['Third Monday *you said you would start.*', 'Why does it *never stick?*', 'More willpower? *No.*', 'A time slot *with your name.*', 'First class done. *Will you go back?*'],
  salon: ['Wedding Saturday. *Hair not booked.*', 'Who has a *chair free?*', 'Walk in and hope? *No.*', 'Pick the time *right now.*', 'Booked. *Which look, though?*'],
  tutor: ['Test on Friday. *Homework fight tonight.*', 'Who can *explain it calmly?*', 'Explain it louder? *No.*', 'One hour with *a tutor.*', 'Test done. *What about the next one?*'],
  hiring: ['Rent is due. *No reply yet.*', 'Who is *actually hiring?*', 'Send fifty forms? *No.*', 'Apply where *they answer.*', 'Interview set. *Are you ready?*'],
  cause: ['The food run is Saturday. *Two people short.*', 'Who will *show up?*', 'Someone else will? *Maybe not.*', 'You. *Two hours.*', 'Signed up. *Who can you bring?*'],
  stay: ['Two days off. *Nowhere booked.*', 'Where still *has a room?*', 'Scroll all night? *No.*', 'Ask the *place itself.*', 'Room held. *What is nearby?*'],
  moving: ['Keys due Friday. *Boxes everywhere.*', 'Who can *move it in time?*', 'Three friends and a van? *No.*', 'A crew with *a set date.*', 'Booked. *Did anyone label the boxes?*'],
};
/** The looks for a story loop. A story keeps the same one unless someone picks another. */
export const LOOP_STYLES = ['loop', 'loop-steps', 'loop-chapters'] as const;
export const LOOP_WHY: Record<string, string> = { Stakes: 'Someone, something to lose, and a clock.', 'Big question': 'What the viewer now wants answered.', 'Head fake': 'The expected answer, then the real one.', 'Re-hook': 'Close one question and open the next.' };
