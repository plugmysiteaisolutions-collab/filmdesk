import type { Ad, Line, Script } from './realads.ts';
import type { StyleId } from './styles.ts';
import { type TrickId, trickNamed } from './tricks.ts';

/** One finished example for each camera or editing trick. They end on "Your Brand", like every example. */
type Beat = [clip: string, name: string, seconds: number, text: string, small?: string, trick?: TrickId | null];
const end: Line = { text: '{action}', small: '{name}' };
function way(id: TrickId, group: string, use: string, look: { style: StyleId; accent: string }, turn: number, beats: Beat[], mood: Ad['mood'] = 'pulse'): Ad {
  const script: Script = { id: 'ready', name: 'Ready to use', use, tale: 'problem-solution', lines: beats.map(([, , , text, small = '', trick]) => ({ text, small, ...(trick === null ? {} : { trick: trick ?? id }) })), end };
  return { id: `way-${id}`, name: trickNamed(id)!.name, use, mood, way: { ...look, group }, turn: `${id}-${beats[turn]![0]}-${turn}`, scripts: [script], shots: beats.map(([clip, name, seconds], i) => ({ id: `${id}-${clip}-${i}`, file: `${clip}.mp4`, name, seconds })) };
}
const bold = { style: 'captions-bold' as const, accent: '#ff7a4d' }, serif = { style: 'cinema' as const, accent: '#ff5136' }, clean = { style: 'captions-clean' as const, accent: '#ffb45c' };

export const WAYS: Ad[] = [
  way('list', 'Lists', 'Count down reasons, mistakes or steps. Each cut adds a name.', { style: 'cinema-clean', accent: '#ff7a4d' }, 5, [
    ['doubt', 'A bad day', 1.6, 'Nine open tabs', '6 signs you need a better tool'], ['latenight', 'Working late', 1.3, 'Late nights'], ['papers', 'Paper everywhere', 1.3, 'Lost notes'],
    ['wait', 'Waiting', 1.3, 'Slow replies'], ['strain', 'Tired eyes', 1.6, 'Copy and paste'], ['cheer', 'A real laugh', 2, 'You read lists'],
  ]),
  way('fisheye', 'Camera', 'Quick cuts through a round lens. Loud, close and a little silly.', bold, 2, [
    ['solo', 'One person, one desk', 1.6, 'We built *this*'], ['stare', 'A long look', 1.4, 'Nobody *asked*'], ['team', 'The team', 1.6, 'Then *everybody* did'], ['cheer', 'A real laugh', 2, 'Come *see it*'],
  ]),
  way('circle', 'Camera', 'One picture in a warm glow, one line under it. For a story or a quote.', { style: 'cinema', accent: '#ff9b45' }, 2, [
    ['window', 'One light on', 2.6, 'It started with *one light*'], ['latenight', 'Working late', 2.4, 'and one *stubborn idea*'], ['sunrise', 'Morning', 2.8, 'Today it is *yours*'],
  ], 'warm'),
  way('mirror', 'Camera', 'Two worlds that meet in the middle, in black and white, with your words between.', serif, 1, [
    ['stare', 'A long look', 2.6, 'Before'], ['calm', 'At ease', 2.6, 'After'], ['go', 'Pressing go', 2.4, 'Your *turn*'],
  ], 'warm'),
  way('swing', 'Camera', 'The camera looks from one person to the other. Made for a talk between two.', clean, 1, [
    ['team', 'The team', 3.2, '“Did it *ship?*”'], ['board', 'Drawing the plan', 3.2, '“It *shipped.*”'], ['cheer', 'A real laugh', 2, 'On a *Tuesday*'],
  ]),
  way('flash', 'Editing', 'The light changes on the beat. For a launch or an event.', { style: 'captions-bold', accent: '#8ea2ff' }, 2, [
    ['go', 'Pressing go', 2.2, 'It *drops*'], ['signal', 'Good news', 2.2, '*Friday*'], ['cheer', 'A real laugh', 2.2, 'Be *there*'],
  ]),
  way('glitch', 'Editing', 'The picture breaks and jumps closer. For tech, games and security.', { style: 'captions-code', accent: '#5cf598' }, 2, [
    ['screens', 'Screens in the dark', 2.3, 'Something *is off*'], ['racks', 'Blinking lights', 2.3, 'We *saw it first*'], ['calm', 'Fixed', 2.3, 'Already *fixed*', '', null],
  ]),
  way('echo', 'Editing', 'The picture inside the picture, on and on. For anything that repeats.', bold, 2, [
    ['latenight', 'Working late', 2.6, 'Same task'], ['strain', 'Tired eyes', 2.4, 'Again *and again*'], ['rested', 'A normal day', 2.4, 'Not *anymore*', '', null],
  ]),
  way('pull', 'Editing', 'One photo after another, each one a print in the next. For a week, a job or a menu in pictures.', clean, 5, [
    ['stove', 'On the stove', 1.4, '*Monday*'], ['dinner', 'Dinner', 1.2, '*Tuesday*'], ['garden', 'A garden', 1.2, '*Wednesday*'], ['book', 'A book', 1.2, '*Thursday*'], ['home', 'At home', 1.2, '*Friday*'], ['sunrise', 'Morning', 2, 'See you *next week*'],
  ], 'warm'),
  way('screens', 'Frames', 'A camera, a phone and a game console on a table, all playing your clip.', clean, 1, [
    ['cheer', 'A real laugh', 3, 'Your story, on *every screen*'], ['team', 'The team', 2.8, 'One film. *All the places.*'],
  ], 'warm'),
  way('posts', 'Frames', 'One picture that runs across two posts, so people stop to look.', { style: 'captions-box', accent: '#e8622c' }, 1, [
    ['garden', 'A garden', 2.8, ''], ['home', 'At home', 2.8, ''],
  ], 'warm'),
  way('wide', 'Frames', 'Chapters of a film in a thin frame. For a case story or a look behind the scenes.', { style: 'cinema-clean', accent: '#ffb45c' }, 2, [
    ['board', 'Drawing the plan', 2.9, 'We drew it *forty times*', 'Chapter 1'], ['doubt', 'A bad day', 2.9, 'Most of them *were bad*', 'Chapter 2'], ['signal', 'Good news', 2.8, 'One of them *was yours*', 'Chapter 3'],
  ], 'warm'),
  way('sketch', 'Editing', 'Half finished film, half drawing. For a plan that became real.', { style: 'captions-bold', accent: '#ffd23f' }, 1, [
    ['skyline', 'The city', 1.8, 'Somebody *drew this*'], ['board', 'Drawing the plan', 2.1, 'Then somebody *built it*'], ['team', 'The team', 2.2, 'What are you *drawing?*'],
  ]),
  way('grow', 'Editing', 'An empty drawing fills up until the real place stands there. For an opening or a new project.', serif, 1, [
    ['skyline', 'The city', 3, 'It was a *drawing*'], ['dinner', 'Dinner', 3, 'Then a *place*'], ['cheer', 'A real laugh', 2.4, 'Tonight we are *open*', '', null],
  ], 'warm'),
  way('count', 'Lists', 'One full picture for each thing, counted in the corner, and a wall of all of them at the end.', { style: 'captions-bold', accent: '#ffd23f' }, 2, [
    ['sunrise', 'Morning', 1.7, 'Open *early*'], ['stove', 'On the stove', 1.7, 'Cook *slowly*'], ['garden', 'A garden', 1.7, 'Grow *your own*'], ['book', 'A book', 1.7, 'Read *anything*'], ['hammock', 'A nap', 1.7, 'Do *nothing*'], ['dinner', 'Dinner', 3.2, 'Five habits of *happy people*', '', 'wall'],
  ], 'warm'),
  way('wall', 'Frames', 'A few quick shots, then all of them at once on a curved wall. For a collection, a year or a team.', { style: 'captions-bold', accent: '#ffd23f' }, 5, [
    ['solo', 'One person, one desk', 1.3, 'One idea', '', null], ['board', 'Drawing the plan', 1.3, 'One plan', '', null], ['latenight', 'Working late', 1.6, 'One late night', '', null], ['team', 'The team', 1.3, 'One team', '', null], ['signal', 'Good news', 1.6, 'One good day', '', null], ['cheer', 'A real laugh', 3.6, '*One year*'],
  ]),
  way('app', 'Frames', 'Your clip inside an editing program, with a timeline that fills up. For anyone who makes things on a screen.', clean, 0, [
    ['garden', 'A garden', 3, 'Your clip goes *in*'], ['home', 'At home', 2.8, 'A *finished ad* comes out'],
  ]),
  way('nine', 'Editing', 'Nine windows that change on the beat and join into one picture. For a trip, a launch or a week.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['sunrise', 'Morning', 3.4, 'A year *outside*'], ['forest', 'In the woods', 1.3, 'More *trees*', '', null], ['garden', 'A garden', 1.3, 'More *green*', '', null], ['dogfield', 'Off the leash', 1.3, 'More *mud*', '', null], ['savanna', 'The plains', 1.3, 'More *sky*', '', null], ['hammock', 'A nap', 3, 'And one *good nap*'],
  ], 'warm'),
  way('strips', 'Editing', 'Upright strips slide in, one for each part of your story. For a menu, a team or a few places.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['dinner', 'Dinner', 3, 'Four *evenings*'], ['wine', 'A glass', 1.6, 'One *table*', '', null], ['stove', 'On the stove', 1.6, 'One *kitchen*', '', null], ['cheer', 'A real laugh', 1.8, 'Come *hungry*', '', null],
  ], 'warm'),
  way('wedges', 'Editing', 'Slanted panels cut in from both sides. Fast and loud, for sport, cars and launches.', { style: 'captions-bold', accent: '#ff7a4d' }, 1, [
    ['dogfield', 'Off the leash', 2.6, 'Ready'], ['go', 'Pressing go', 2.6, '*Set*'], ['cheer', 'A real laugh', 2.8, '*Go!*'], ['skyline', 'The city', 2.3, 'The whole city *heard it*', '', null],
  ]),
  way('washes', 'Editing', 'Pink, orange, brown, and then the real colors. For music, fashion and a night out.', { style: 'captions-bold', accent: '#ffd1e0' }, 0, [
    ['signal', 'Good news', 2.8, 'Friday *night*'], ['cheer', 'A real laugh', 2.8, 'Nobody *sits down*'],
  ]),
  way('dive', 'Editing', 'Each photo holds the next one, and the camera flies in. For a story told in photos.', clean, 1, [
    ['window', 'One light on', 2, 'You started *here*'], ['latenight', 'Working late', 2, 'Then *here*'], ['team', 'The team', 2, 'Then all of *this*'], ['cheer', 'A real laugh', 2.2, 'And now *you*'],
  ], 'warm'),
  way('year', 'Lists', 'Your best pictures pop up around the year, and it rolls over to the new one. Also for an age, a street number or a count.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['sunrise', 'Morning', 4.4, '2027'], ['garden', 'A garden', 1.3, 'More *green*', '', null], ['dinner', 'Dinner', 1.3, 'More *dinners*', '', null], ['hammock', 'A nap', 1.3, 'More *naps*', '', null], ['dogfield', 'Off the leash', 1.4, 'More *mud*', '', null],
  ], 'warm'),
  way('signal', 'Frames', 'The bars go down, shot by shot, until nobody can reach you. For travel, stays and days off.', { style: 'captions-clean', accent: '#ffb45c' }, 3, [
    ['skyline', 'The city', 1.9, 'Monday'], ['book', 'On the road', 1.9, 'Friday, *on the way*'], ['forest', 'In the woods', 1.9, 'Saturday'], ['hammock', 'A nap', 2.4, 'Sorry, *can’t hear you*'],
  ], 'nature'),
  way('cutout', 'Camera', 'Flat paper colors that open into the real shot. For a quote, a poster or an opening.', { style: 'cinema', accent: '#ffe0a8' }, 0, [
    ['solo', 'One person, one desk', 3, 'It began *with one person*'], ['sunrise', 'Morning', 3, 'and one *early morning*'],
  ], 'warm'),
  way('trail', 'Camera', 'A line of light is drawn over your picture. For evenings, parks and anything with a little magic.', { style: 'cinema', accent: '#ffc27a' }, 1, [
    ['window', 'One light on', 2.8, 'Somewhere *a light is on*'], ['skyline', 'The city', 2.8, 'and the city *is yours*'],
  ], 'warm'),
  way('block', 'Words', 'One block of words in mixed sizes, right over the picture. For a line you want people to remember.', { style: 'captions-bold', accent: '#c8ff4d' }, 1, [
    ['window', 'One light on', 3.3, 'The best *idea* came at two at *night*'], ['sunrise', 'Morning', 3.6, 'So go to bed and *leave* the window *open*'],
  ], 'warm'),
  way('split', 'Words', 'A wide picture on black with a word on each side. For chapters, places and a day in your life.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['dinner', 'Dinner', 2.4, 'Table *six*'], ['stove', 'On the stove', 2.4, 'Almost *ready*'], ['cheer', 'A real laugh', 2.4, 'Worth *it*'],
  ], 'jaunty'),
  way('news', 'Words', 'A headline bar slides in, as on the evening news. For good news that deserves a big entrance.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['dogfield', 'Off the leash', 3.4, 'Local dog finds stick, keeps it', 'Good news'], ['signal', 'Good news', 3.6, 'Woman answers phone on first ring', 'More good news'], ['cheer', 'A real laugh', 2.8, 'Now it is your turn', 'And finally'],
  ], 'jaunty'),
  way('tunnel', 'Editing', 'Pictures fly at the camera until one fills the frame. For a year, a trip or everything you made.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['sunrise', 'Morning', 3.4, 'Where did the *year* go?'], ['forest', 'In the woods', 1.4, 'Up *here*', '', null], ['garden', 'A garden', 1.4, 'Out *there*', '', null], ['cheer', 'A real laugh', 1.6, 'With *them*', '', null], ['hammock', 'A nap', 3, 'And mostly *here*'],
  ], 'warm'),
  way('plain', 'Words', 'A few plain cards, one line each, then the picture. For a small joke or a quiet thought.', { style: 'editorial', accent: '#ff7a55' }, 0, [
    ['hammock', 'A nap', 4, 'We had a plan, then saw the hammock', 'Good meeting'], ['sunrise', 'Morning', 3.8, 'Same time, next week, bring nothing', 'It’s in the calendar'],
  ], 'warm'),
  way('album', 'Lists', 'Your whole year on one page, one picture at a time. For a recap, a collection or a thank you.', { style: 'editorial', accent: '#ff7a55' }, 5, [
    ['dinner', 'Dinner', 1.3, 'Full *tables*', '', null], ['dogfield', 'Off the leash', 1.3, 'Muddy *walks*', '', null], ['garden', 'A garden', 1.3, 'Slow *Sundays*', '', null], ['team', 'The team', 1.3, 'New *people*', '', null], ['cheer', 'A real laugh', 1.3, 'Same *jokes*', '', null], ['sunrise', 'Morning', 5.4, 'Our year, on one page', 'Thank you for being in it.'],
  ], 'warm'),
  way('crossed', 'Lists', 'The things you are leaving behind, crossed out one by one, and the one you keep.', { style: 'captions-bold', accent: '#c8ff4d' }, 4, [
    ['latenight', 'Working late', 2.6, 'Answering at midnight', 'Staying in 2026'], ['papers', 'Paper everywhere', 1.8, 'Piles of paper', 'Staying in 2026'], ['wait', 'Waiting', 1.9, '“Your call is important”', 'Staying in 2026'], ['strain', 'Tired eyes', 1.8, 'Nine open tabs', 'Staying in 2026'], ['hammock', 'A nap', 2.4, '*Naps*', 'Coming with us'],
  ], 'jaunty'),
  way('versus', 'Lists', 'What you planned, and what really happened. The second picture is the joke.', { style: 'captions-bold', accent: '#ffd23f' }, 1, [
    ['hammock', 'A nap', 1.9, 'I will *rest more*', '', null], ['latenight', 'Working late', 2.8, 'The plan, The reality'], ['board', 'Drawing the plan', 1.9, 'I will plan *weekly*', '', null], ['doubt', 'A bad day', 2.8, 'The plan, The reality', 'Week two'], ['cheer', 'A real laugh', 1.8, 'Next year, *then*', '', null],
  ], 'jaunty'),
  way('texts', 'Words', 'A short chat that says it for you. The last message is the one people remember.', { style: 'captions-clean', accent: '#7fd3ff' }, 0, [
    ['wait', 'Waiting', 4.8, 'Is it done yet? It is done. Already? Look behind you.', 'Tuesday, 9:41'], ['garden', 'A garden', 3, 'Oh. Told you.'],
  ], 'warm'),
  way('scrap', 'Editing', 'Photos taped into a book, and the pages turn. For a trip, a season or a first year.', { style: 'editorial', accent: '#ff7a55' }, 4, [
    ['forest', 'In the woods', 1.3, 'Further *in*', '', null], ['savanna', 'The plains', 1.3, 'Further *out*', '', null], ['garden', 'A garden', 1.3, 'And *home*', '', null], ['dogfield', 'Off the leash', 1.3, 'And *again*', '', null], ['sunrise', 'Morning', 5, 'The year we went outside'],
  ], 'warm'),
  way('then', 'Lists', 'An old picture turns into a new one. For founders, teams, places and regulars.', { style: 'editorial', accent: '#ffc27a' }, 1, [
    ['solo', 'One person, one desk', 1.6, 'It started *here*', '', null], ['team', 'The team', 3.4, 'Day one, Day 1,000', 'Same table. More chairs.'], ['window', 'One light on', 1.4, 'Then *here*', '', null], ['skyline', 'The city', 3.2, 'One window, A whole city'],
  ], 'warm'),
  way('reveal', 'Camera', 'Close enough to worry people, then the picture says it is fine. For food, rooms, looks and finished jobs.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['stove', 'On the stove', 2.8, 'What is that? Dinner.'], ['dogfield', 'Off the leash', 2.8, 'Is everything all right? Never better.'], ['cheer', 'A real laugh', 2.8, 'Is she crying? She read our name.'],
  ], 'jaunty'),
  way('mic', 'Frames', 'Looks like a clip from a talk show, even when nobody owns a microphone. For advice and opinions.', { style: 'captions-bold', accent: '#ff7a4d' }, 0, [
    ['team', 'The team', 5.7, 'We stopped having *meetings* about meetings and got our *mornings* back', 'The one thing we changed'], ['calm', 'At ease', 3.4, 'Nobody has asked for them *back*', 'The one thing we changed'],
  ]),
  way('calendar', 'Lists', 'Your year, month by month, on a calendar that loses its pages. For a thank-you in December or a look back at a job.', { style: 'captions-bold', accent: '#ff7a4d' }, 5, [
    ['worry', 'A hard call', 2, 'Jan Nobody *knew us*'], ['papers', 'Paper everywhere', 2, 'Mar We nearly *quit*'], ['signal', 'Good news', 2, 'May Then *one call*'], ['team', 'The team', 2, 'Aug Then *ten*'], ['stove', 'On the stove', 2, 'Oct Then *every table*'], ['cheer', 'A real laugh', 2.4, 'Dec *Thank you*'],
  ], 'warm'),
  way('finger', 'Camera', 'It asks people to put a finger on the screen, so they stop scrolling. For a reveal.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['dogfield', 'Off the leash', 5.2, 'Hold the circle, do not let go', 'You just walked my dog'], ['cheer', 'A real laugh', 2.4, 'He says *thanks*', '', null],
  ], 'jaunty'),
  way('cube', 'Words', 'Short words on a cube that rolls on the beat, with a picture on every side. For a slogan or a list of what you do.', { style: 'captions-bold', accent: '#ff5a3c' }, 0, [
    ['stove', 'On the stove', 6.4, 'Fresh *bread*, hot *coffee*, warm *room*, slow *mornings*'], ['dinner', 'Dinner', 2, 'All of it *here*', '', null], ['wine', 'Pouring', 2, 'From *seven*', '', null],
  ]),
  way('floating', 'Words', 'One still view and one word at a time in the air, some near, some far. For a single big thought.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['forest', 'In the woods', 4.8, 'No calls no screens just *air*', 'Two hours from the city'], ['hammock', 'A nap', 3.8, 'Bring nothing but *time*'],
  ], 'warm'),
  way('burst', 'Editing', 'One clip bursts into everything else you filmed, and closes again. For a big number of jobs, guests or places.', { style: 'captions-bold', accent: '#ffd23f' }, 0, [
    ['board', 'Drawing the plan', 4.4, 'One *small* idea'], ['team', 'The team', 1.5, '*Good people*', '', null], ['dinner', 'Dinner', 1.5, '*Long nights*', '', null], ['garden', 'A garden', 1.5, '*Every season*', '', null], ['cheer', 'A real laugh', 3.6, 'Now *yours*'],
  ]),
  way('letters', 'Words', 'A name built from strips of pictures, one letter at a time. For a place, a dish or your own name.', { style: 'cinema', accent: '#ffb45c' }, 0, [
    ['sunrise', 'Morning', 4, '*Morning*', 'Open from six'], ['dinner', 'Dinner', 4, '*Evening*', 'Open until late'], ['wine', 'Pouring', 2.2, 'Come for *both*', '', null],
  ], 'warm'),
  way('typed', 'Words', 'A few honest lines typed on black, then one wide picture. For a story with a turn at the end.', { style: 'editorial', accent: '#ffd84a' }, 0, [
    ['sunrise', 'Morning', 7, 'I said one more year, I said that for six years, then I stopped saying it', 'Day one'], ['go', 'Pressing go', 2.2, 'Your *turn*', '', null],
  ], 'warm'),
  way('kaleido', 'Editing', 'Mirrors turn until the real picture opens. For a drop, a menu or a new color.', { style: 'captions-bold', accent: '#ff8ad1' }, 1, [
    ['wine', 'Pouring', 3, 'Something *new*'], ['forest', 'In the woods', 3, 'Something *wild*'], ['sunrise', 'Morning', 3, 'Something *for you*'],
  ]),
];
