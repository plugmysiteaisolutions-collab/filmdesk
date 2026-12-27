import type { Ad, Line, Script } from './realads.ts';

/**
 * Ads that borrow a format people already know and play it straight: a nature film, a medicine commercial, a trailer.
 * A narrator with one idea is what lets clips of different people belong together. The joke is always the problem, never the customer.
 */
type Beat = [clip: string, name: string, caption: string, small?: string, more?: { say?: string; sound?: string; music?: string; seconds?: number }];
const said = (t: string) => t.replaceAll('*', '').replace(/[“”]/g, '').trim();
/** Long enough to read, or to hear at a calm pace. */
const length = (t: string) => Math.max(1.5, Math.ceil((said(t).replace('{name}', 'a longer name').split(/\s+/).filter(Boolean).length / 2.7 + 0.5) * 2) / 2);

function concept(id: string, name: string, use: string, narrator: string, mood: Ad['mood'], turn: number, script: Pick<Script, 'name' | 'use' | 'tale'>, beats: Beat[], end: Line, last: string): Ad {
  const shots = beats.map(([clip, called, caption, small, more], i) => ({ id: `${id}-${i + 1}`, file: `${clip}.mp4`, name: called, seconds: Math.max(more?.seconds ?? 0, length(`${more?.say ?? caption} ${small ?? ''}`)), ...(more?.sound ? { sound: more.sound } : {}), ...(more?.music ? { music: more.music } : {}) }));
  return { id, name, use, narrator, mood, turn: shots[turn]!.id, shots, scripts: [
    { id: 'told', ...script, lines: beats.map(([, , text, small]) => ({ text, small: small ?? '' })), end, say: [...beats.map(([, , text, , more]) => more?.say ?? said(text)), last] },
    { id: 'own', name: 'Your own words', use: 'The film with nothing on it. Write every line yourself.', tale: 'problem-solution', lines: beats.map(() => ({ text: '', small: '' })), end: { text: '{action}', small: '{name}' } },
  ] };
}

export const CONCEPTS: Ad[] = [
  concept('nature', 'Natural habitat', 'A nature documentary about the small business owner. For anyone who sells to busy people.', 'bm_george', 'nature', 9, { name: 'The small business owner', use: 'A calm narrator watches someone do everything alone, until something remarkable turns up.', tale: 'problem-solution' }, [
    ['forest', 'Dawn', 'Dawn.', 'A nature film', { seconds: 2.5 }],
    ['savanna', 'The sun is up', 'The small business owner *begins to stir.*', 'A nature film'],
    ['latenight', 'Nodding off', 'It fell asleep *answering an email.*', 'Small business owner'],
    ['desk', 'At the desk', 'It survives on *cold coffee,*', '', { sound: 'typing' }],
    ['again', 'Hands typing', 'and four words. *“I’ll do it myself.”*', '', { say: "and four words. I'll do it myself." }],
    ['worry', 'A customer calls', 'Listen. The call of *a customer.*', '', { sound: 'ringing' }],
    ['strain', 'Too busy', 'But the owner *is busy.*'],
    ['lion', 'A lion walks away', 'The customer moves on. *Nature can be cruel.*'],
    ['signal', 'Something new', 'But look. Something *remarkable.*'],
    ['book', 'On a phone', '*{name}.*', '', { sound: 'booked', seconds: 2.5 }],
    ['close', 'The laptop closes', 'Scientists believed this was *impossible.*'],
    ['dogfield', 'Out with the dog', 'It goes home *at five.*'],
  ], { text: 'Return to your *natural habitat.*', small: '{name}' }, '{name}. Return to your natural habitat.'),
  concept('medicine', 'Side effects', 'A medicine commercial for a problem at work. The small print has its own jokes.', 'af_heart', 'jaunty', 3, { name: 'Doing everything yourself', use: 'Name the condition, show the cure, then read the side effects.', tale: 'pain-point' }, [
    ['tired', 'The condition', 'Do you suffer from *doing everything yourself?*'],
    ['strain', 'It gets worse', 'The emails. The invoices. *The other emails.*'],
    ['worry', 'And worse', 'The call *about the emails.*'],
    ['sunrise', 'The cure', 'Ask about *{name}.*', 'Not a medicine', { sound: 'booked', seconds: 2.5 }],
    ['dogfield', 'Walking the dog', 'Go back to walking outside *for no reason.*', 'Walking sold separately'],
    ['salad', 'Lunch, on time', 'Side effects may include *eating lunch,*', 'May contain food'],
    ['hammock', 'A free day', '*sudden weekends,*', 'Weekends last two days'],
    ['team', 'A real chat', 'and *finishing a sentence.*', 'Finish responsibly'],
    ['garden', 'Smiling outside', 'If you feel calm for more than *four hours,*'],
    ['wine', 'Still calm', 'do not call a doctor. *That is normal now.*', 'We are not doctors'],
  ], { text: 'Ask your business if it’s *right for you.*', small: '{name}' }, "{name}. Ask your business if it's right for you."),
  concept('stock', 'This is stock footage', 'An ad that admits its clips are stock, then says what is real. For anyone tired of ads.', 'bf_emma', 'jaunty', 11, { name: 'The honest ad', use: 'Make fun of every ad cliche, stop the music, then say the one true thing.', tale: 'old-way' }, [
    ['cheer', 'Laughing at a tablet', 'This is *stock footage.*', 'Search: happy woman'],
    ['cheer', 'Still laughing', 'We do not know *this woman.*', 'Search: happy woman'],
    ['salad', 'In love with a sandwich', 'Or *this one.*', 'Search: happy woman 2'],
    ['go', 'A hand', 'This is *a hand.*', 'Search: innovation'],
    ['racks', 'Lights', 'These lights mean *technology.*', 'Search: technology'],
    ['home', 'Walking with a laptop', 'She has a laptop. *That means success.*', 'Search: success'],
    ['sunrise', 'A sunrise', 'Every ad has a sunrise. *Nobody knows why.*', 'Search: inspiring'],
    ['team', 'Two people agree', 'These two agree. *About nothing.*', 'Search: teamwork'],
    ['savanna', 'A nicer sunrise', 'You do not need *a nicer sunrise.*', '', { music: 'stop' }],
    ['tired', 'A real day', 'You need *less of this.*', '', { music: 'stop' }],
    ['close', 'Done', 'And more *of this.*', '', { music: 'stop' }],
    ['calm', 'Going home', 'That is why we made *{name}.*'],
  ], { text: 'This part *is real.*', small: '{name}' }, '{name}. This part is real.'),
  concept('crime', 'Who killed the Tuesday job?', 'True crime about a missed call. For anyone whose customers call, book or wait for a reply.', 'am_onyx', 'crime', 8, { name: 'The missed call', use: 'A customer disappears. The clues point inside the business.', tale: 'problem-solution' }, [
    ['skyline', 'The city', 'On a Tuesday at 6:14,', 'Case 1'],
    ['doubt', 'Gone', 'a customer *disappeared.*', 'Case 1'],
    ['wait', 'The first call', 'She called *at 6:02.*', '6:02 PM', { sound: 'ringing' }],
    ['worry', 'The second call', 'And again *at 6:09.*', '6:09 PM', { sound: 'ringing' }],
    ['buzz', 'The phone', 'The voicemail was questioned. *It was full.*', 'Interview 1'],
    ['screens', 'The inbox', 'The inbox said it *saw nothing.*', 'Interview 2'],
    ['stare', 'The suspect', 'The killer was *inside the business.*'],
    ['strain', 'The motive', 'It was four words. *“We’ll call you back.”*', '', { say: "It was four words. We'll call you back." }],
    ['book', 'Somebody else', 'She booked *somebody else.*', '6:16 PM', { sound: 'booked' }],
  ], { text: 'Don’t lose *the next one.*', small: '{name}' }, "{name}. Don't lose the next one."),
  concept('breathe', 'Breathe', 'A guided meditation that work keeps interrupting. For anything that takes work off someone’s plate.', 'af_nicole', 'calm', 9, { name: 'A quiet place', use: 'A soft voice, a one star review and a phone that will not stop.', tale: 'pain-point' }, [
    ['forest', 'Mist', 'Close *your eyes.*'],
    ['rested', 'Wind', 'Breathe in. Someone left *a one star review.*'],
    ['home', 'A walk', 'Breathe out. They have the *wrong business.*'],
    ['buzz', 'The phone', 'Notice the phone. *Let it ring.*', '', { sound: 'ringing' }],
    ['worry', 'It was a customer', 'Actually, no. That was *a customer.*', '', { music: 'stop' }],
    ['again', 'Quickly', '*Get that.*', '', { music: 'stop', sound: 'typing' }],
    ['hammock', 'Quiet again', 'Imagine *a quiet place.*'],
    ['dinner', 'Dinner', 'Where the work *does itself.*'],
    ['calm', 'Lights off', 'This place *is real.*'],
    ['signal', 'It has a name', 'It is called *{name}.*'],
  ], { text: 'And *breathe out.*', small: '{name}' }, '{name}. And, breathe out.'),
  concept('trailer', 'Net Thirty', 'A movie trailer about an unpaid invoice. For anyone who takes payments, or waits for them.', 'am_onyx', 'trailer', 8, { name: 'The late invoice', use: 'Everything a thriller has, about an email. Made to be sent to someone who owes you money.', tale: 'problem-solution' }, [
    ['skyline', 'The city', 'In a world where the invoice'],
    ['doubt', 'Alone', 'was due *thirty days ago*'],
    ['papers', 'A note', 'one woman *sent a reminder.*'],
    ['tired', 'Another one', 'Then a *friendly* reminder.'],
    ['stare', 'An excuse', 'He said it was *in the mail.*'],
    ['strain', 'The truth', 'There was *no mail.*'],
    ['screens', 'Credits', 'From the people who brought you'],
    ['again', 'More credits', '*“Per my last email”*', '', { sound: 'typing', say: 'Per my last email.' }],
    ['book', 'One tap', 'Or they could *just pay online.*', 'Rated O for Overdue', { sound: 'booked' }],
  ], { text: 'Get paid. *The end.*', small: '{name}' }, '{name}. Get paid. The end.'),
];
