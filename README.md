# Plug Studio

A marketing video platform for small businesses. It turns what a business sells into finished films, plans where to post them, and shows which ones bring in customers.

It works with Claude, OpenAI, Gemini, OpenRouter, Mistral, DeepSeek, Grok, Groq, or any server that speaks the OpenAI format. It also works with no AI at all.

## What it does

| Area | What you get |
|---|---|
| **Films** | 16 story types and 12 formats. You get a full script, pictures, voice lines, captions and other opening lines to test. |
| **Editor** | A live preview that is drawn by the same code as the motion render. Change words, pictures, order and timing, or ask AI to rewrite one scene. |
| **Checks** | Flags text that is too long to read, claims that are not in your facts, invented reviews, and lengths that do not fit the format. |
| **Video** | A 3D look (Blender) and a motion look. Storyboard, 720p draft, 1080p and 4K, with original music and sound effects. |
| **Calendar** | A posting plan for 18 trades, with busy seasons. Each post can have a short link that counts clicks. |
| **Results** | Record numbers or import a CSV. It compares you with your own past posts, and says so when there is too little data. |
| **Brand** | Reads a website to suggest your details, and checks 11 marketing basics on it. |
| **Connect** | An MCP server with 18 tools, so Claude or another assistant can run the studio. |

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

3D is slow without a graphics card. On a 4-core server, one animated 1080p scene took about seven minutes, and a 12-second draft took just over one minute. The motion look needs no Blender and is much faster.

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
