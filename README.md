# GetFilmdesk

Marketing films for businesses. Customers build and order their own launch film at `/make`. **Plug Studio**, the private side in the same app, is where you write, check, render and sell.

## Plug Studio

A growth platform for a company that sells business solutions, from a first website to enterprise systems. It checks what a client needs, writes the growth plan, runs the campaign, and makes the films.

It comes loaded with PlugMySite's own services, prices and brand. Run `npm run workspace -- add PlugMySite` to start with them.

It works with Claude, OpenAI, Gemini, OpenRouter, Mistral, DeepSeek, Grok, Groq, or any server that speaks the OpenAI format. It also works with no AI at all.

## What it does

| Area | What you get |
|---|---|
| **Clients** | Every client from first conversation to signed plan, with the next step, plan value and where they came from. |
| **Growth check** | A public page. A business picks its size, answers a few questions, sees where it stands, and lands in your clients. |
| **Growth plans** | A phased plan with prices, built from the client's answers. Share it as a link and they can accept it there. Nothing is charged. |
| **Solutions** | 37 services in six areas, matched to five sizes: starting out, small, growing, multi-location and enterprise. |
| **Autopilot** | One idea goes in. The message, script, checks, storyboard, video, captions and calendar come out. It stops at the storyboard for your OK, and it can start a new film by itself every week. |
| **Campaigns** | One goal becomes a landing page, emails, posts, ads, call notes and a film, then goes on the calendar. |
| **Films** | 18 story types and 12 formats. You get a full script, pictures, voice lines, captions and other opening lines to test. |
| **Editor** | A live preview that is drawn by the same code as the motion render. Change words, pictures, order and timing, or ask AI to rewrite one scene. |
| **Checks** | Flags text that is too long to read, claims that are not in your facts, invented reviews, and lengths that do not fit the format. |
| **Video** | An immersive 3D look where objects fly out of the frame, a standard 3D look (both Blender) and a motion look. Storyboard, 720p draft, 1080p and 4K, with original music and sound effects. |
| **Calendar** | A posting plan for 18 trades, with busy seasons. Each post can have a short link that counts clicks. |
| **Results** | Record numbers or import a CSV. It compares you with your own past posts, and says so when there is too little data. |
| **Company** | Reads a website to suggest your details, and checks 11 marketing basics on it. |
| **Website to ad** | Type a website. By default the ad has a moving camera: the pictures fly in on the beat, someone types the address and the page opens, words turn over inside a ring of pictures, and the sound lands on every cut. It reads up to four pages, and AI works out who buys and why, then writes three ads with a voiceover from what the site really says. Numbers, quotes and offers that are not on the site are thrown out. Without an AI key you get simpler drafts. A person checks every line before it is made. |
| **Long video into clips** | Bring a talk and get short videos. Pick captions only, or one of 42 designs for 7 kinds of business. What is said decides the cards: a number becomes a number card, a list becomes a list. Captions follow the script too: numbers get big, steps get counted, the wrong side of "not this, that" gets a line through it, and questions and the last ask get a box. It suggests designs that suit what you say. AI can choose the scenes, and a card with a word that was not said is thrown out. Key words can stand behind the person, where there is room above the head. |
| **Any video or photo** | On Your own video, all 14 caption looks and all 42 designs work on a talking video, a silent clip or up to 20 photos and clips. Suggested designs suit what is said, and the agent can choose one and improve its scenes. Wide pictures are shown whole, and cards keep off faces. Type the words for each picture and they are timed at reading pace, or a made voice reads them and the words follow it. Two looks follow the voice: each word lights up, or a box moves from word to word. |
| **Rhythm** | An agent for clips. Show it a video you like, or start from one of three rhythms. It measures cuts, captions and zooms in your browser and keeps only those numbers. Then it cuts your talk, measures its own cut the same way, and fixes it until it cannot get closer. It never hides the speaker for more than 4.5 seconds or puts more than three carded sentences in a row to score better. Tell it "Faster" or "Another design" on a finished clip, and the next one starts from there. It works without AI. |
| **Connect** | An MCP server with 46 tools, so Claude or another assistant can run the studio. |

## Start

You need [Node.js](https://nodejs.org) 22.13 or newer, Google Chrome or Chromium, and [ffmpeg](https://ffmpeg.org).

```bash
npm install
npm run build
npm start
```

The first start prints an access key. Save it, open http://localhost:4310 and sign in.

### Turn on AI

Add a key under **Connect** in the app, or set one for the whole server in `.env` (copy `.env.example`).

```bash
ANTHROPIC_API_KEY=...                      # uses claude-opus-5-6
OPENAI_API_KEY=...    AI_MODEL=openai/<model>
AI_BASE_URL=http://localhost:11434/v1   AI_MODEL=<model>   # Ollama, LM Studio and others
```

Claude Opus 5.6 needs 30-day data retention on your Anthropic account. If yours has zero retention, set `AI_MODEL=anthropic/claude-opus-5-5`.

### Turn on 3D

The 3D look needs Blender. Install it normally, or as a Python package:

```bash
uv venv --python 3.13 .venv-blender
uv pip install --python .venv-blender/bin/python bpy==5.3.1
```

A graphics card is used when Blender finds one (NVIDIA, AMD, Intel, or Apple). That part has not been tested yet. 3D is slow without one. On a 4-core server, one animated 1080p scene took about seven minutes, and a 12-second draft took just over one minute. A 50-second immersive film at 1080p took about an hour. Set `STUDIO_KEEP_WORK=1` to keep finished frames, if you render from a script of your own. The motion look needs no Blender and is much faster.

## Autopilot

Open **Autopilot** and choose **New run**. Pick who the film is for and what you offer them. Every other choice has a default: a 40 to 60 second ad, immersive 3D, 4K, with music.

1. **Message:** a landing page, emails, posts and ads for that customer.
2. **Script:** the launch ad order (hype, credibility, bold claim, premise, problem, demo, objections, outro), with a demo scene for each area you picked.
3. **Check:** fixes reading time and length, and stops for you if a claim is not in your facts.
4. **Storyboard:** one finished picture for each scene.
5. **Your OK:** approve it, edit the script, or say what to change if an AI model is connected.
6. **Video:** in up to three shapes.
7. **Calendar:** posts with captions and tracked links.

A run saves after every step. If the computer restarts, it carries on, and a half-made video continues from its last frame. Nothing is published by the studio.

**Blueprints.** Save a run you like and make it again word for word, or download it as a file and import it in another workspace. Files you uploaded are not included. The PlugMySite workspace starts with the approved company film. [docs/BLUEPRINT.md](docs/BLUEPRINT.md) explains the method behind it.

**Every week.** Set a day, a time and a list of topics. The studio has to be running at some point after that time.

**n8n, Zapier, Make or a script.** Save a webhook address on the Autopilot page. It gets `run.review`, `run.done` and `run.failed` messages with captions, dates and file links that work for a week. Check the `x-plug-signature` header, which is `sha256=` and the HMAC-SHA256 of the body with your secret. To start a run, send `POST /api/runs` with an access key. For cloud tools, the studio needs a public address, set as `PUBLIC_URL`.

## Sell films to customers

Turn on the customer site under **Film orders**. It is a separate site at `/make` with its own name and look.

1. The customer picks a story, writes their words and sees a live draft. A budget slider shows what fits.
2. They send it and get a private page with a finished storyboard. No AI is used, so this costs no tokens.
3. They approve the price by typing their name. You check that the payment arrived, then start the film. Members with a monthly plan pay with credits, so their films start on approval.
4. You check the finished film and hand it over on the same private page.

**Film orders** also shows what each film costs you. Packages, prices, plans, credits and your own costs are under **Site and prices**. AI writing for your own work stops at the monthly limit you set there.

**From your own computer.** Set `SHOP_PORT=4320` and `SHOP_URL` to the public address, then point a tunnel such as Cloudflare Tunnel at port 4320. That port serves only the customer site. Never point a tunnel at the studio's own port. Set `TRUST_PROXY=1`, so one visitor cannot use up the tries of everyone else. The site is offline while the computer sleeps, and waiting films continue when the studio runs again.

`npm run demos` redraws the 3D example films on the site, and `npm run examples` the examples for each kind of business and each design. All of them end on "Your Brand", never on an invented company.

## Use it from Claude or another assistant

**Claude on the web, desktop or phone.** Put the studio online with HTTPS and set `PUBLIC_URL`. Add `https://your-address/mcp` as a custom connector, then approve it with an access key.

**Claude Code**

```bash
claude mcp add --transport http plug-studio https://your-address/mcp --header "Authorization: Bearer ps_..."
```

**On one computer, without a server:** run `npm run mcp` as a stdio MCP server while the studio is open. It passes messages to the running studio, and reads the key from `STUDIO_KEY` or `data/owner-key.txt`. In the Claude desktop app this uses your normal plan. Your plan is for your own work only: anything that writes with AI for your customers needs an API key.

**Claude API:** pass the `/mcp` address in the MCP connector, with an access key as the authorization token.

**Anything else:** the web app's own JSON API is under `/api`. Send `Authorization: Bearer ps_...`.

Try: *"Look at my brand, plan two weeks of posts, and write the first three films."*

## More than one business

Each business gets its own workspace, with separate films, files, results and keys.

```bash
npm run workspace -- add "Customer name"
npm run workspace -- list
```

## Put it online

**The public site, on Vercel.** `npm run site` builds the front page and the whole studio, and `vercel.json` runs it on every push to `main`. The studio runs in the visitor's browser: films, posts, plans and videos are made and kept there, so it needs no accounts, database or AI key. The server does two things only: `/api/lead` passes a request to the inbox at `LEAD_URL` (PlugMySite's contact form unless you change it), and `/api/site` reads a website a visitor names. To try the packed site on your computer, run `npx tsx scripts/preview-site.ts` after the build. 3D films and AI writing need the real app below.

**The real app.**

`docker build -t plug-studio .` then run it with a volume on `/data`, `PUBLIC_URL` set, and an HTTPS proxy in front. Use a normal server or container with a disk. It does not fit serverless hosting, because it renders video and keeps a database file. Run one copy at a time, and back up the data folder.

## How it is built

```
src/core      Stories, formats, trades, checks, analysis, website check. No server or browser code.
src/ai        Model providers and the writing prompts.
src/server    SQLite storage, the service every client uses, the HTTP API, sign-in and OAuth.
src/mcp       The same service as MCP tools.
src/render    stage.ts draws scenes for the preview and the video. film.ts puts a film together. score.ts makes the music.
render/blender  The 3D scenes.
web           The React app.
test          npm test
```

To add a story, add an entry to `src/core/structures.ts`. To add a trade, use `src/core/industries.ts`. A new picture type needs a face and a place in `src/render/stage.ts`, and a scene in `render/blender/studio.py`.

`npm run dev` starts both parts with live reload at http://localhost:5173. Run `npm run check` before you push. `npm run score` lets the scene director and the script reader work on ten made-up talks and scores the plans. With `LANGSMITH_API_KEY` set, the runs are kept on LangSmith so two versions can be compared. Customers' words are never sent there.

## Security

- Shared plans and the growth check use long random links. Anyone with the link can open the page, so turn a link off when you are done with it.
- Access keys are stored as hashes, and AI keys are encrypted. Neither is shown again.
- Every query is limited to one workspace. Any key gives full access to its workspace.
- Website checks refuse private and local network addresses.
- Uploads are checked by content. Only pictures and videos are accepted.
- Business text is sent to your chosen AI provider when AI is on.

## Not built yet

- Customer sign-up, passwords, team roles and billing. Access is by key.
- Posting to Instagram, TikTok and others, and reading their numbers automatically. Each needs an approved developer app. Until then, a webhook can hand finished films to a tool that posts.
- Recorded voiceover. Scripts and subtitles are ready for one.
- Checking the look of customer photos or footage.

## My videos (personal automation)

On your own computer you can run your own video scripts as steps, with a stop for your OK. Set `PERSONAL=1` in `.env`, describe the steps in `data/personal/pipelines.json`, restart, and open **My videos**.

```json
[{ "id": "clips", "name": "Edit clips", "cwd": "/path/to/kit", "steps": [
  { "name": "Edit", "run": "OUTPUT_DIR=\"$RUN_DIR\" ./edit.sh" },
  { "name": "Watch", "approve": "Watch the files in the run folder." }
] }]
```

It answers only on `localhost`, only to the first workspace, and the web can start, approve and stop a run but never write a command. It is not offered to assistants over MCP. `data/` is not committed.

## Voiceover

Cutting a person out of a picture is done by [MediaPipe](https://github.com/google-ai-edge/mediapipe) (code and model, Apache 2.0) in the visitor's own browser. Its version is pinned to 0.10.21, because the 1.x package reports usage to Google.

### The scene agent

With an AI key and a paid pass, an agent directs the scenes (`src/core/direct.ts`). It works from a written guide of the formats and what was said, picks one of the 42 designs, and then goes round: measure the plan against the guide, have the model read it again as a stranger, rewrite what is weak. A rewrite only replaces the plan when it is not worse. It stops when nothing weak is left, when a round brings nothing, or after four rounds, so one clip costs at most seven short AI calls. A word that was not said never reaches a card. `npm run score` shows how much the rounds help, and `DESIGN=auto npm run score` lets it choose the design.

The voice is [Kokoro](https://github.com/hexgrad/kokoro) (model and voices, Apache 2.0), run with Transformers.js (Apache 2.0). Pronunciation comes from the CMU Pronouncing Dictionary (BSD). eSpeak (GPL) is deliberately not used. The model, about 90 MB, is downloaded from Hugging Face the first time.

## AI website ads and research

**Selling the AI website ad.** One payment makes one website's ad ($49 unless `STUDIO_AD_PRICE` says otherwise). Set `STUDIO_AD_PAY_URL` to a Stripe payment link that returns to `/studio?ad={CHECKOUT_SESSION_ID}`, `STRIPE_AD_LINK` to that link's id, `STRIPE_KEY` to a restricted key that can only read checkout sessions, and connect Vercel Blob. `npm run code -- ad` makes a one-time code for someone who paid another way.

The research page (`/desk`) was taken off the site on 2026-12-27. Its server half is still in `src/site/research.ts`, for paid passes only, so it can return inside the studio. Set on the site's server:

- `MONID_API_KEY`: from app.monid.ai. Only the `/free/` endpoints are called (50 an hour, 200 a day for the account).
- `FILMDESK_ADMINS`: emails, comma separated, that see the team lab after signing in.
- An AI key (`ANTHROPIC_API_KEY`, or another from above) writes the ideas.

Monid does not document what these endpoints return, so check the first live search by hand.
