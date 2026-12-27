import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

type Pack = { name: string; version: string; license?: string; homepage?: string; repository?: string | { url?: string }; dependencies?: Record<string, string>; optionalDependencies?: Record<string, string> };
const modules = resolve(import.meta.dirname, '../node_modules'), read = (dir: string) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Pack;

/** Every open-source package the product uses, with everything those packages use, by name. */
export function packages(): { dir: string; pack: Pack }[] {
  const found = new Map<string, Pack>(), add = (name: string) => { const dir = join(modules, name); if (found.has(name) || !existsSync(join(dir, 'package.json'))) return; const pack = read(dir); found.set(name, pack); Object.keys({ ...pack.dependencies, ...pack.optionalDependencies }).forEach(add); };
  Object.keys(read(resolve(modules, '..')).dependencies ?? {}).forEach(add);
  return [...found].sort(([a], [b]) => a.localeCompare(b)).map(([name, pack]) => ({ dir: join(modules, name), pack }));
}

/** The licenses ask that their text travels with the work. This writes all of them into one file, linked from the terms. */
export function notices(to: string) {
  const parts = packages().map(({ dir, pack }) => {
    const files = readdirSync(dir).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f)), repo = typeof pack.repository === 'string' ? pack.repository : pack.repository?.url, source = (repo ?? pack.homepage ?? `https://www.npmjs.com/package/${pack.name}`).replace(/^git\+/, '');
    return [`${pack.name} ${pack.version}`, `License: ${pack.license ?? 'see its source'}`, `Source: ${source}`, ...files.map((f) => `\n${readFileSync(join(dir, f), 'utf8').trim()}`)].join('\n');
  });
  writeFileSync(to, `Open-source software and fonts in GetFilmdesk\n\nGetFilmdesk is made with the work below. Each part belongs to its authors and keeps its own license.\nThe voice is Kokoro (https://github.com/hexgrad/kokoro), Apache-2.0. The stock clips are listed at https://getfilmdesk.com/real/CREDITS.md.\n\n${parts.join(`\n\n${'-'.repeat(72)}\n\n`)}\n`);
}
