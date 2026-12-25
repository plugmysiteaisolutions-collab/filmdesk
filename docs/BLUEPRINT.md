# The launch film blueprint

How to make the film that was approved on 25 December 2026, again, for any business. It holds the script order, the look, the sound, the checks, the settings and the mistakes already made. A person or an AI model can follow it without knowing anything else about this project.

The same blueprint exists as code. `src/core/blueprint.ts` holds the approved film word for word, and Autopilot runs every step below.

## 1. What the owner asked for

These came from real feedback. Each one replaced an earlier version that was turned down.

| Say no to | Do this instead |
|---|---|
| Text on flat color | Every scene has a real 3D object, screen or picture |
| One small product | Show the whole company: business solutions and business development, from a first sale to enterprise |
| "445 clips" and other inside numbers | Say what happens to everyone, in words they would use |
| Flat camera and still objects | Move on every axis, and let objects leave the frame |
| 1080p | 4K, 2160 x 3840 for vertical |
| Text near the edges | Keep words inside the safe area of the app it is shown in |

## 2. The script

Eight parts, always in this order. Demo and Objections can take more than one scene.

| Part | Job | Seconds | Picture that works |
|---|---|---|---|
| Hype | Stop the right person. A moment they know. | 4 | payment, chat, search, growth |
| Credibility | One fact you can prove | 4.5 | tiles |
| Bold claim | The promise in one line | 4 | logo |
| Premise | How it works, in three steps | 5 | cards |
| Problem | Their day without you | 4 | clutter |
| Demo | The real thing at work, one scene for each area | 3.5 to 5 | website, chat, dashboard, payment, phones, growth |
| Objections | The doubt they will not say out loud | 4.5 | hub, network, cards |
| Outro | Name and one action | 4.5 | logo, on the bright brand color |

**The approved script**

1. Every big company started with *one sale.*
2. 18 industry dashboards. *One partner.*
3. Business solutions for *every size.* / From first sale to enterprise
4. We plan it, build it and *run it with you.*
5. Today it takes *a vendor for everything.*
6. Get *found.* / Websites, search and social
7. Win *the customer.* / AI answers, booking and quotes
8. Run *the business.* / Real product, shown with sample data
9. Then grow *what works.*
10. Already have systems? *We connect to them.*
11. Many locations? *One way of working.* / You own your data and accounts
12. Plug in *your business.* / Book a call at plugmysite.com

**Rules for the words**

- One idea in each scene. Nine words or fewer in a headline, in everyday language.
- Highlight the last few words, where the meaning lands.
- Reading time is 0.6 seconds plus one second for every 3.2 words. A voice line needs one second for every 2.6 words.
- Only claim what is in the company's fact list. No invented numbers, reviews, awards or guarantees.
- When a screen shows sample data, say so on screen.
- Payments are subject to approval and fees. Never promise search rankings or income.
- Switch between dark and light scenes. Never two of the same in a row.
- Do not use the same picture in the opening and in a demo.

**Openings by area.** `HYPE` in `src/core/ad.ts` has two for each area. A repeat run moves to the next one, so two films on one topic do not start the same way.

## 3. The look

**Layout for vertical film.** The headline sits at the top. A framed window sits below it. The 3D scene lives in the window, and pieces come out of it toward the viewer.

**The immersive look ("5D/6D")**

| Element | Setting |
|---|---|
| Camera | Moves across, up, in and out, and pans, tilts and rolls, for the whole scene |
| Arrival | Swings in over 1.1 seconds from the side, up to 58 degrees |
| Exit | Rushes in and rolls during the last 0.4 seconds |
| Flying pieces | 2 to 4 in each scene, 1.35 seconds each, passing the viewer at 86% of the flight |
| Frame break | Main objects cross the window's edge. The frame has a lip so the depth is clear |
| Motion blur | Shutter 0.45, from real keyframes |
| Lens blur | f/5.6 |
| Frame rate | 24 |

**Color for PlugMySite.** Green `#0b543b`, lime `#a3e635`, ink `#0f172a`, paper `#f6f7f3`. Headings in Outfit 800, small text in Inter. Lime is for highlights and the last scene only.

**Render settings.** Cycles, 2 samples for each frame with denoising. Two samples looked almost the same as four and took about half the time. Still pictures for storyboards use more samples.

## 4. The sound

All of it is generated in `src/render/score.ts`, so there is nothing to license.

- 112 beats a minute, four chords, with the drop on the first cut away from the problem or opening.
- Every cut has a whoosh before it, a low hit on it, and a short dip in the music.
- Each flying piece is heard rushing past on its own side, at the moment it passes.
- Pictures have their own sounds: a soft pop for each card or tile, a bell when a payment goes through.
- Finished at -14 LUFS with peaks under -1.5 dB, which suits social apps.

## 5. The pipeline

| Step | What happens | Stops when |
|---|---|---|
| Message | Page, three emails, posts, ads and call notes for one kind of customer | |
| Script | The eight parts, with a demo for each area | |
| Check | Fixes reading time, stars, missing content and length | A claim is not in the facts |
| Storyboard | One finished picture for each scene | |
| Your OK | The owner approves, edits, or asks for a change | Always, unless turned off |
| Video | Up to three shapes, each made separately | |
| Calendar | Posts with captions and tracked links | |

Never skip the storyboard for a film that takes hours to render. It costs minutes and catches almost everything.

## 6. Check before you send

- [ ] Look at 24 frames spread across the film, and at each scene's last frame
- [ ] Every headline can be read in full, and none sits under a moving object while it is being read
- [ ] No labels cut off by the edge of the screen
- [ ] The company's name, the action and the address are in the last scene
- [ ] Every number is in the fact list
- [ ] Size, length and loudness are right: `ffprobe film.mp4` and `ffmpeg -i film.mp4 -af ebur128 -f null -`

## 7. How long it takes

Measured on a 4-core server with no graphics card, one film of about 51 seconds.

| Job | Time |
|---|---|
| Storyboard, 12 pictures | 3 to 5 minutes |
| 1080p, immersive | About 1 hour |
| 4K, immersive | About 12 seconds for each frame, so 4 hours or more |

A graphics card should be much faster. That has not been measured.

## 8. What went wrong, and the fix

| Problem | Fix |
|---|---|
| A stopped render started again from zero | Finished frames stay, and a new start skips them |
| The floor covered the window's bottom lip | The floor is masked to the window, slightly smaller than the opening |
| Tiles and laptop cut off at the sides | Wider framing when the camera rolls |
| "Repair" showed an air icon, because it contains "air" | Icons match whole words only |
| A plan could not be accepted, because opening it counted as a change | Openings are left out of the revision number |
| The time left was wildly wrong | 3D frames now count for 40 times a normal frame |

## 9. Use it for another business

1. Add a workspace: `npm run workspace -- add "Name"`.
2. Under **Company**, fill in what they sell, their facts, their action and the last line of every ad. Upload a logo, a picture of their website and a real product screen.
3. If they sell something other than PlugMySite's services, change `src/core/solutions.ts`.
4. Import a blueprint file, or start a new run.
5. Approve the storyboard.

## 10. Give this to any AI model

> Write a launch film for the business below. Use eight parts in this order: hype, credibility, bold claim, premise, problem, demo, objections, outro. Give each area of the business its own demo scene. For each scene, return: part, headline (nine words or fewer, with stars around the last few words), optional small line, picture, items for the picture, tone (dark or light, alternating, with bold for the last), and seconds. Pictures: search, clutter, tiles, dashboard, hub, growth, network, website, phones, payment, chat, cards, booking, logo. Use only the facts given. If a fact is missing, write a line that does not need one. Show the whole company, not one product. End with one action and the address.

Connected assistants can skip this and call `list_blueprints`, then `start_run`.
