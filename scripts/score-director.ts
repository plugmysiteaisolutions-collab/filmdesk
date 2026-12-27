import { generateText } from 'ai';
import { writeFileSync } from 'node:fs';
import { envChoice, languageModel } from '../src/ai/provider.ts';
import { captioned, sentenced, type Piece, type Word } from '../src/core/cuts.ts';
import { AUTO, check, direct, DirectAsk, type Score, score, weak } from '../src/core/direct.ts';
import { rolesOf, type Roles } from '../src/core/dna.ts';
import { asHeard, type Labelled, TALKS } from '../src/core/dna-talks.ts';
import { cuesFrom, sentencesOf, tokens } from '../src/core/talk.ts';

/**
 * `npm run score` lets the director work on ten made-up talks and scores each plan against the guide. Run it before and
 * after changing the prompt, the guide or the model. With LANGSMITH_API_KEY set, every run is also kept on LangSmith as
 * an experiment, so versions can be compared side by side. Only these made-up talks go there, never a customer's words.
 * `first` and `weak` count what is weak after the first round and after the last. DESIGN=auto lets it choose the design.
 * Without an AI key it scores the rules that work without AI.
 * `script` is how many sentences got the job a person wrote down for them, which decides how their captions look.
 */
const timed = (text: string, heard = false): Piece[] => { let t = 0; const words: Word[] = text.split(' ').map((w) => { const from = t; t += 0.18 + w.length * 0.035; const to = t; if (/[.!?]$/.test(w)) t += 0.35; return { text: w, from, to }; }); return captioned(heard ? sentenced(asHeard(words)) : words, t + 0.5); };
const choice = envChoice(), model = choice && languageModel(choice), name = choice ? choice.model : 'rules without AI';

async function run(t: Labelled) {
  const pieces = timed(t.text), started = Date.now(); if (!model) { const cues = cuesFrom(pieces); return { cards: cues as unknown[], rounds: 0, design: '', first: 0, weak: weak({ cues, faults: [] }, pieces).length, seconds: 0, score: score({ cues, faults: [] }, pieces), heard: heard(t), script: script(t, pieces) }; }
  let first = 0; const d = await direct(DirectAsk.parse({ template: process.env.DESIGN === AUTO ? AUTO : t.template, about: t.about, lines: sentencesOf(pieces) }), async (instructions, prompt) => (await generateText({ model, instructions, prompt, maxOutputTokens: 4000, abortSignal: AbortSignal.timeout(60_000) })).text, (n, r) => { if (n === 1) first = weak(check(r.cards, pieces), pieces).length; });
  const c = check(d.cards, pieces); return { ...d, design: d.template, first, weak: weak(c, pieces).length, heard: heard(t), cards: c.cues as unknown[], script: script(t, pieces, c.roles), seconds: (Date.now() - started) / 1000 };
}
function script(t: Labelled, pieces: Piece[], known?: Roles) { const got = rolesOf(sentencesOf(pieces).map((x) => x.text), known); return got.length === t.roles.length ? got.filter((r, i) => t.roles[i]!.split('/').includes(r)).length / got.length : 0; }
/** The same score when the marks are gone, as they often are after listening. A talk that falls into other sentences counts as what is left of it. */
function heard(t: Labelled) { const want = t.text.split(/(?<=[.!?]) /).map((s, i) => ({ key: tokens(s).join(' '), roles: t.roles[i]!.split('/') })), lines = sentencesOf(timed(t.text, true)).map((x) => x.text), got = rolesOf(lines); return want.filter((w) => { const i = lines.findIndex((l) => tokens(l).join(' ') === w.key); return i >= 0 && w.roles.includes(got[i]!); }).length / want.length; }
const KEYS: (keyof Score)[] = ['true', 'opens', 'pace', 'variety', 'alone'];

if (process.env.LANGSMITH_API_KEY) {
  const { Client } = await import('langsmith'), { evaluate } = await import('langsmith/evaluation'), client = new Client(), DATASET = 'filmdesk-script-talks';
  if (!(await client.hasDataset({ datasetName: DATASET }))) { const d = await client.createDataset(DATASET, { description: 'Made-up talks for the GetFilmdesk scene director.' }); await client.createExamples(TALKS.map((t) => ({ dataset_id: d.id, inputs: t }))); }
  await evaluate((t: Record<string, unknown>) => run(t as unknown as Labelled), { data: DATASET, client, experimentPrefix: `director ${name}`, maxConcurrency: 3, evaluators: [({ outputs }: { outputs: Record<string, unknown> }) => ({ key: 'script', score: Number(outputs.script ?? 0) }), ...['rounds', 'first', 'weak'].map((key) => ({ outputs }: { outputs: Record<string, unknown> }) => ({ key, score: Number(outputs[key] ?? 0) })), ({ outputs }: { outputs: Record<string, unknown> }) => ({ key: 'heard', score: Number(outputs.heard ?? 0) }), ...KEYS.map((key) => ({ outputs }: { outputs: Record<string, unknown> }) => ({ key, score: (outputs.score as Score | undefined)?.[key] ?? 0 }))] });
  await client.awaitPendingTraceBatches(); console.log(`Kept on LangSmith under ${DATASET}.`);
} else {
  const rows = await Promise.all(TALKS.map(async (t) => ({ id: t.id, ...(await run(t)) })));
  console.log(`Director: ${name}`); console.table(rows.map((r) => ({ talk: r.id, cards: r.cards.length, rounds: r.rounds, 'weak at first': r.first, 'weak now': r.weak, ...(r.design ? { design: r.design } : {}), script: Number(r.script.toFixed(2)), heard: Number(r.heard.toFixed(2)), ...Object.fromEntries(KEYS.map((k) => [k, Number(r.score[k].toFixed(2))])) })));
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
}
