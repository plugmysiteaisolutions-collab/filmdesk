# Styles and blueprints

Pick a style in the film editor. To follow its blueprint, start a new film with that story, then choose the style.
These are our own designs; no code or artwork is copied from other videos or templates. Fonts are open source (SIL Open Font License, via Fontsource).

## Studio

Your brand colors and fonts, with 3D props.

- **For:** The full agency-style ad.
- **Length:** 30 to 45 s
- **Opening:** A line that makes the right person stop.
- **Story (Marketing ad):** Hype → Credibility → Bold claim → Premise → Problem → Demo → Objections → Outro

## Editorial

Serif headlines on warm paper. Calm and confident.

- **For:** Services, studios, consultancies, considered products.
- **Length:** 30 to 45 s
- **Opening:** Open on one honest sentence, like a magazine headline.
- **Story (Launch story):** Hook → Problem → Promise → How it works → Proof → Answer the doubt → Ending

## Terminal

Code type on black, typed out word by word.

- **For:** Developer tools, APIs, AI agents.
- **Length:** 20 to 40 s
- **Opening:** Type the problem as a command or an error.
- **Story (Developer tool):** Hook → Fix → Fits in → Action

## Big type

Huge capitals on solid color. Reads with the sound off.

- **For:** Teasers, waitlists, announcements.
- **Length:** 10 to 20 s
- **Opening:** Three words or fewer, moving in the first frame.
- **Story (Teaser):** Hook → Reveal → Action

## Clean grid

Thin grid lines, sharp type, one blue.

- **For:** Software features and product updates.
- **Length:** 20 to 30 s
- **Opening:** Name the new thing and show it at once.
- **Story (Feature drop):** New → Shown → Why it helps → Action

## Glow

Near black with soft violet light.

- **For:** AI products and big launches.
- **Length:** 30 to 45 s
- **Opening:** A bold claim, then the product.
- **Story (Launch story):** Hook → Problem → Promise → How it works → Proof → Answer the doubt → Ending

## Collage

Paper, marker highlights and handwritten notes.

- **For:** Consumer apps, shops, food, creators.
- **Length:** 20 to 30 s
- **Opening:** Say the annoyance the way a customer says it.
- **Story (Problem, worse, fixed):** Problem → Worse → Fixed → Action

## Retro window

Old desktop windows and blocky borders.

- **For:** Playful software and side projects.
- **Length:** 15 to 30 s
- **Opening:** Show the old way as a pop-up, then close it.
- **Story (Feature drop):** New → Shown → Why it helps → Action

## Founder captions

Your filmed footage with boxed captions low on screen.

- **For:** Founder videos and behind the scenes.
- **Length:** 30 to 60 s
- **Opening:** Look at the camera and say who it is for.
- **Story (Founder launch):** Hook → Problem → Product → Why me → Action

## Numbers

Ledger paper and monospace figures for proof.

- **For:** Traction updates, pricing, before and after.
- **Length:** 15 to 25 s
- **Opening:** Lead with one number you can prove.
- **Story (Traction update):** The number → How → Next

## Typed line

A sentence builds word by word, the key words get a red underline, then a bold title card.

- **For:** Product and tool launches on X.
- **Length:** 8 to 12 s
- **Opening:** One plain sentence, building from the first frame.
- **Story (Teaser):** Hook → Reveal → Action

## Assemble

Scattered words fly together into one clean line on white.

- **For:** Model and app announcements.
- **Length:** 20 to 40 s
- **Opening:** Say what is not the problem, then what is.
- **Story (Launch story):** Hook → Problem → Promise → How it works → Proof → Answer the doubt → Ending

## Film serif, Film clean, Film poster

Titles for real filmed footage. They sit low, inside the safe area, over a soft shadow, with an optional small line above, such as the time. Serif is tall and quiet, Clean leaves the picture alone, Poster is huge capitals. The page **Real footage ad** uses them on a ready-made cut.

- **For:** Ads cut from real clips.
- **Length:** 15 to 30 s
- **Opening:** A close-up of a small moment going wrong. A deadline helps.
- **Story:** Any of the X formats in `src/core/realads.ts`: against the clock, the old way is over, say what everyone hates, point of view, it is like this for that.
- **Sound:** A clock and a low note until the shot where the trouble ends (the first scene with a light background), then piano. It is made from the timing, with no samples.

The clips in `web/public/real` come from [Coverr](https://coverr.co/license), whose license lets video editors offer its footage to their users. They are cropped, graded and silent. Never add a clip whose license is for personal use, forbids use in a tool, or shows a logo, a brand, a famous building or a child. Never give a person in a clip the words of a customer. List each one in `web/public/real/CREDITS.md`.

## Seen on X (December 2026)

From frames of two launch posts. A new line lands about every second; words arrive one at a time or fly into place; one mark draws attention to the key words; a hard cut goes to a full-color title card whose pattern keeps moving. Nothing sits still.

- [Juice-1 launch](https://x.com/skirano/status/2128907172826288167)
- [Slop Sans launch](https://x.com/michael_chomsky/status/2135554079753711864)

## What the research says (December 2026)

Mostly vendor blogs and directories, so treat it as direction, not proof. The opening seconds matter most; short films hold better; many posts play muted, so words should carry it. Reports disagree on founder-on-camera against motion graphics, so test both.

- [3,154 launch videos](https://doomers.ai/research/launch-video-study-2026)
- [1,075 videos analysed](https://forkoff.xyz/blog/viral-launch/what-makes-a-launch-video-go-viral-2026)
- [Launch video playbook](https://www.flowjam.com/blog/product-launch-videos-2026-founders-playbook)
- [SaaS launch video trends](https://www.composition.agency/insights/saas-launch-video-trends-2026)

## An edit for each kind of business

`src/core/niches.ts` holds one finished edit per kind of business, each with its own clips, graphics, lettering, color and music. The graphics are in `src/core/graphics.ts` (names and words) and `src/render/graphics.ts` (drawing and motion). A graphic is one line in a footage scene's items, `card: kind | words | words`, so it works in the editor, the API and every renderer.

- Put a graphic where it does not cover a face. Without a caption it sits in the lower half.
- The color frame shows only the upper half of a clip, so the subject has to be up there.
- Every price in an example says it is a sample. The businesses are invented.
- After changing an edit, make its video in `web/public/films/niche` again.

## The talking-video designs on real footage

`src/core/designs.ts` puts any footage ad in any of the designs from `src/core/talk.ts`, and holds one finished edit for each design.

- The words stay on the scene as `card:` lines. A `lay:` line next to them says which design draws them (`cardOn` in `src/core/inserts.ts`), so words and design can change on their own.
- A new design needs an edit in `EDITS`, or the tests fail. Then make its video in `web/public/films/design`, 450 pixels wide.
- A new clip needs the height of its face in `FACES`, so a cropped picture keeps it.
- Businesses, prices and figures in the examples are invented. Do not add results, reviews or scarcity.
