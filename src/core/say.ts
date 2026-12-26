/** Turns English into the sound symbols the voice reads, using the CMU Pronouncing Dictionary. No eSpeak, so no GPL code. */
const SOUNDS: Record<string, string> = { AA: 'ɑː', AE: 'æ', AH: 'ʌ', AO: 'ɔː', AW: 'aʊ', AY: 'aɪ', B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', EH: 'ɛ', ER: 'ɜː', EY: 'eɪ', F: 'f', G: 'ɡ', HH: 'h', IH: 'ɪ', IY: 'iː', JH: 'dʒ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', OW: 'oʊ', OY: 'ɔɪ', P: 'p', R: 'ɹ', S: 's', SH: 'ʃ', T: 't', TH: 'θ', UH: 'ʊ', UW: 'uː', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ' };
const WEAK: Record<string, string> = { AH0: 'ə', ER0: 'ɚ', IY0: 'i' };
export type Words = Record<string, string>;

const sounds = (entry: string) => entry.split(' ').map((p) => { const stress = p.at(-1), base = p.replace(/\d$/, ''); return (stress === '1' ? 'ˈ' : stress === '2' ? 'ˌ' : '') + (WEAK[p] ?? SOUNDS[base] ?? ''); }).join('');

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/** A whole number as a person would say it. */
export function number(n: number): string {
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10) - 2]! + (n % 10 ? ` ${ONES[n % 10]}` : '');
  for (const [size, name] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']] as const) if (n >= size) return `${number(Math.floor(n / size))} ${name}${n % size ? ` ${number(n % size)}` : ''}`;
  return '';
}
/** Writes out prices, percentages, times and other figures. */
export function spell(text: string): string {
  const num = (x: string) => { const [whole = '', part] = x.replaceAll(',', '').split('.'); return whole.length > 12 ? [...whole].map((d) => ONES[Number(d)]).join(' ') : number(Number(whole)) + (part ? ` point ${[...part].map((d) => ONES[Number(d)]).join(' ')}` : ''); };
  return text.replaceAll('*', '').replace(/&/g, ' and ').replace(/[’‘]/g, "'")
    .replace(/\$(\d[\d,]*)(?:\.(\d\d))?/g, (_, d: string, c?: string) => `${num(d)} ${d === '1' ? 'dollar' : 'dollars'}${c && c !== '00' ? ` and ${number(Number(c))} cents` : ''}`)
    .replace(/(\d[\d,]*(?:\.\d+)?)%/g, (_, d: string) => `${num(d)} percent`)
    .replace(/\b(\d{1,2}):(\d\d)\b/g, (_, h: string, m: string) => `${number(Number(h))} ${m === '00' ? "o'clock" : Number(m) < 10 ? `oh ${number(Number(m))}` : number(Number(m))}`)
    .replace(/\d[\d,]*(?:\.\d+)?/g, (d) => ` ${num(d)} `);
}

const LETTERS = 'A:ˈeɪ B:bˈiː C:sˈiː D:dˈiː E:ˈiː F:ˈɛf G:dʒˈiː H:ˈeɪtʃ I:ˈaɪ J:dʒˈeɪ K:kˈeɪ L:ˈɛl M:ˈɛm N:ˈɛn O:ˈoʊ P:pˈiː Q:kjˈuː R:ˈɑːɹ S:ˈɛs T:tˈiː U:jˈuː V:vˈiː W:dˈʌbəljuː X:ˈɛks Y:wˈaɪ Z:zˈiː'.split(' ').reduce<Record<string, string>>((o, x) => ({ ...o, [x[0]!]: x.slice(2) }), {});
const PAIRS: [string, string][] = [['tion', 'ʃən'], ['igh', 'aɪ'], ['ch', 'tʃ'], ['sh', 'ʃ'], ['th', 'θ'], ['ph', 'f'], ['ck', 'k'], ['ng', 'ŋ'], ['qu', 'kw'], ['ee', 'iː'], ['ea', 'iː'], ['oo', 'uː'], ['ou', 'aʊ'], ['ow', 'oʊ'], ['ai', 'eɪ'], ['ay', 'eɪ'], ['oa', 'oʊ'], ['oy', 'ɔɪ'], ['oi', 'ɔɪ'], ['er', 'ɚ'], ['ar', 'ɑːɹ'], ['or', 'ɔːɹ']];
const SINGLE: Record<string, string> = { a: 'æ', b: 'b', c: 'k', d: 'd', e: 'ɛ', f: 'f', g: 'ɡ', h: 'h', i: 'ɪ', j: 'dʒ', k: 'k', l: 'l', m: 'm', n: 'n', o: 'ɑː', p: 'p', q: 'k', r: 'ɹ', s: 's', t: 't', u: 'ʌ', v: 'v', w: 'w', x: 'ks', y: 'i', z: 'z' };
/** A careful guess for a name the dictionary does not have. */
function guess(word: string) {
  let w = word.toLowerCase().replace(/[^a-z]/g, ''), out = ''; if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1);
  for (let i = 0; i < w.length;) { const pair = PAIRS.find(([p]) => w.startsWith(p, i)); if (pair) { out += pair[1]; i += pair[0].length; } else { if (w[i] !== w[i - 1] || 'aeiou'.includes(w[i]!)) out += SINGLE[w[i]!] ?? ''; i++; } }
  return out && `ˈ${out}`;
}
function word(raw: string, words: Words): string {
  const low = raw.toLowerCase(), found = words[low]; if (found) return sounds(found);
  if (low.endsWith("'s")) { const base = word(raw.slice(0, -2), words); return base && `${base}z`; }
  if (/^[A-Z]{1,5}$/.test(raw)) return [...raw].map((c) => LETTERS[c]).join(' ');
  // PlugMySite is read as Plug My Site.
  const parts = raw.split(/(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|-/).filter(Boolean);
  return parts.length > 1 ? parts.map((p) => word(p, words)).join(' ') : guess(raw);
}
export function phonemes(text: string, words: Words): string {
  return (spell(text).match(/[A-Za-z]+(?:['-][A-Za-z]+)*|[.,!?;:]/g) ?? []).reduce((out, t) => (/^[.,!?;:]$/.test(t) ? out + t : `${out}${out ? ' ' : ''}${word(t, words)}`), '');
}
