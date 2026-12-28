# Working on Plug Studio

Read [README.md](README.md) for setup and [docs/BLUEPRINT.md](docs/BLUEPRINT.md) before you change scripts, scenes, camera or sound. The blueprint records what the owner approved and what they turned down.

## Rules

- `src/core` has no server, browser or file code. Keep it that way, because the web app imports it.
- The web app, the API and the assistant tools all call the same service methods. Add a feature there first, then expose it in all three.
- A new kind of 3D picture needs an entry in `VISUALS`, faces and a place in `src/render/stage.ts`, a scene in `render/blender/studio.py`, and a sound in `src/render/score.ts`.
- Never invent facts, reviews or numbers in templates. Prices live in `src/core/solutions.ts`.
- Nothing in here may publish or send to customers without a person's action.
- Judge a visual change by looking at frames. Tests do not see clipped text.

## Branches and releases

- Small pull requests go to `next`, never to `main`. One big pull request from `next` to `main` goes live once a day, when the owner says so.
- Vercel builds `main` only (`git.deploymentEnabled` in vercel.json). To look at a change, run `npm run site` and `npx tsx scripts/preview-site.ts` on your own computer.
- An urgent fix may go to `main` on its own pull request, on the owner's word. Bring `main` back into `next` right after.

## Checks

`npm run check` runs types, tests and the build. For a quick look at a scene, use Storyboard quality.
