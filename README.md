# Plug Studio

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
| **Campaigns** | One goal becomes a landing page, emails, posts, ads, call notes and a film, then goes on the calendar. |
| **Films** | 18 story types and 12 formats. You get a full script, pictures, voice lines, captions and other opening lines to test. |
| **Editor** | A live preview that is drawn by the same code as the motion render. Change words, pictures, order and timing, or ask AI to rewrite one scene. |
| **Checks** | Flags text that is too long to read, claims that are not in your facts, invented reviews, and lengths that do not fit the format. |
| **Video** | An immersive 3D look where objects fly out of the frame, a standard 3D look (both Blender) and a motion look. Storyboard, 720p draft, 1080p and 4K, with original music and sound effects. |
| **Calendar** | A posting plan for 18 trades, with busy seasons. Each post can have a short link that counts clicks. |
| **Results** | Record numbers or import a CSV. It compares you with your own past posts, and says so when there is too little data. |
| **Company** | Reads a website to suggest your details, and checks 11 marketing basics on it. |
| **Connect** | An MCP server with 26 tools, so Claude or another assistant can run the studio. |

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

3D is slow without a graphics card. On a 4-core server, one animated 1080p scene took about seven minutes, and a 12-second draft took just over one minute. A 50-second immersive film at 1080p took about an hour. Set `STUDIO_KEEP_WORK=1` to keep finished frames, so a stopped render picks up where it left off. The motion look needs no Blender and is much faster.

## Use it from Claude or another assistant

**Claude on the web, desktop or phone.** Put the studio online with HTTPS and set `PUBLIC_URL`. Add `https://your-address/mcp` as a custom connector, then approve it with an access key.

**Claude Code**

```bash
claude mcp add --transport http plug-studio https://your-address/mcp --header "Authorization: Bearer ps_..."
```

**On one computer, without a server:** run `npm run mcp` as a stdio MCP server.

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

`npm run dev` starts both parts with live reload at http://localhost:5173. Run `npm run check` before you push.

## Security

- Shared plans and the growth check use long random links. Anyone with the link can open the page, so turn a link off when you are done with it.
- Access keys are stored as hashes, and AI keys are encrypted. Neither is shown again.
- Every query is limited to one workspace. Any key gives full access to its workspace.
- Website checks refuse private and local network addresses.
- Uploads are checked by content. Only pictures and videos are accepted.
- Business text is sent to your chosen AI provider when AI is on.

## Not built yet

- Customer sign-up, passwords, team roles and billing. Access is by key.
- Posting to Instagram, TikTok and others, and reading their numbers automatically. Each needs an approved developer app.
- Recorded voiceover. Scripts and subtitles are ready for one.
- Checking the look of customer photos or footage.
